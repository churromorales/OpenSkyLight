import { createHash, randomUUID } from 'node:crypto'
import { safeStorage } from 'electron'
import type { GooglePhotosStatus } from '@shared/googlePhotos'
import type { SettingsService } from './settingsService'
import { AppError, invalid } from './errors'

const API = 'https://photosambient.googleapis.com/v1'
const PREFIX = 'googlePhotos.'
const SCOPE = 'https://www.googleapis.com/auth/photosambient.mediaitems'
const REFRESH_MS = 15 * 60_000
const URL_LIFETIME_MS = 50 * 60_000
const IMAGE_TTL_MS = 10 * 60_000
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_CACHE_BYTES = 48 * 1024 * 1024

interface AmbientDevice {
  id: string
  displayName?: string
  settingsUri?: string
  mediaSourcesSet?: boolean
  mediaSources?: { id: string; displayName?: string }[]
  pollingConfig?: { pollInterval?: string }
}
interface TokenResponse {
  access_token?: string
  refresh_token?: string
  expires_in?: number
  error?: string
}
interface PendingAuthorization {
  deviceCode: string
  userCode: string
  verificationUrl: string
  expiresAt: number
  intervalMs: number
  requestId: string
}
interface Photo { key: string; baseUrl: string }
interface CachedImage { bytes: Uint8Array; mimeType: string; expiresAt: number }

function googleUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && (url.hostname === 'google.com' || url.hostname.endsWith('.google.com'))
      && !url.username && !url.password ? url.toString() : null
  } catch { return null }
}

function imageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname.endsWith('.googleusercontent.com')
      && !url.username && !url.password ? url.toString() : null
  } catch { return null }
}

/** Main-process-only Google Photos authorization and short-lived photo access. */
export function createGooglePhotosService(settings: SettingsService, changed: () => void) {
  let pending: PendingAuthorization | null = null
  let authTimer: NodeJS.Timeout | undefined
  let tickTimer: NodeJS.Timeout | undefined
  let controller = new AbortController()
  let generation = 0
  let accessToken: { value: string; expiresAt: number } | null = null
  let tokenFlight: Promise<string> | null = null
  let refreshFlight: Promise<void> | null = null
  let connecting = false
  let disconnecting = false
  let lastError: string | null = null
  let lastSyncedAt: string | null = null
  let nextRefreshAt = 0
  let nextDevicePollAt = 0
  let nextManualRefreshAt = 0
  let catalogExpiresAt = 0
  let photos = new Map<string, Photo>()
  const cache = new Map<string, CachedImage>()
  const imageFlights = new Map<string, Promise<CachedImage>>()
  let cacheBytes = 0
  let activeImages = 0
  const imageQueue: (() => void)[] = []

  const raw = (key: string): string | null => settings.getRaw(PREFIX + key)
  const put = (key: string, value: string): void => settings.setRaw(PREFIX + key, value)
  const forget = (key: string): void => settings.deleteRaw(PREFIX + key)
  const assertCurrent = (epoch: number): void => {
    if (epoch !== generation) throw new AppError('CANCELLED', 'Google Photos operation canceled')
  }
  const signal = (): AbortSignal => AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)])
  const hasToken = (): boolean => Boolean(accessToken || raw('refreshToken'))

  function saveSecret(key: string, value: string): void {
    const bytes = safeStorage.isEncryptionAvailable()
      ? safeStorage.encryptString(value) : Buffer.from(`plain:${value}`, 'utf8')
    put(key, bytes.toString('base64'))
  }
  function readSecret(key: string): string | null {
    const stored = raw(key)
    if (!stored) return null
    try {
      const bytes = Buffer.from(stored, 'base64')
      const plain = bytes.toString('utf8')
      return plain.startsWith('plain:') ? plain.slice(6) : safeStorage.decryptString(bytes)
    } catch {
      forget(key)
      lastError = 'Saved Google Photos sign-in could not be read. Enter the credentials again or reconnect.'
      return null
    }
  }
  function credentials(): { clientId: string; clientSecret: string } {
    const clientId = raw('clientId')
    const clientSecret = readSecret('clientSecret')
    if (!clientId || !clientSecret) throw new AppError('NOT_CONFIGURED', 'Set up a Google Photos device-app client first')
    return { clientId, clientSecret }
  }
  function savedDevice(): AmbientDevice | null {
    try {
      const device = JSON.parse(raw('device') ?? 'null') as AmbientDevice | null
      return device && typeof device.id === 'string' && device.id ? device : null
    } catch { return null }
  }
  function clearImages(): void {
    photos.clear()
    cache.clear()
    cacheBytes = 0
    catalogExpiresAt = 0
    lastSyncedAt = null
  }
  function resetOperations(): void {
    generation++
    controller.abort()
    controller = new AbortController()
    if (authTimer) clearTimeout(authTimer)
    authTimer = undefined
    pending = null
    accessToken = null
    tokenFlight = null
    refreshFlight = null
    imageFlights.clear()
    connecting = false
    nextRefreshAt = 0
    nextDevicePollAt = 0
    nextManualRefreshAt = 0
  }
  function status(): GooglePhotosStatus {
    const device = savedDevice()
    return {
      configured: Boolean(raw('clientId') && raw('clientSecret')),
      clientId: raw('clientId'),
      connected: hasToken() && device !== null,
      connecting: connecting || pending !== null,
      busy: refreshFlight !== null || disconnecting,
      displayName: raw('displayName') ?? 'OpenSkyLight',
      userCode: pending?.userCode ?? null,
      verificationUrl: pending?.verificationUrl ?? null,
      authorizationExpiresAt: pending ? new Date(pending.expiresAt).toISOString() : null,
      settingsUrl: hasToken() ? googleUrl(device?.settingsUri) : null,
      mediaSourcesSet: hasToken() && Boolean(device?.mediaSourcesSet),
      albums: hasToken() ? (device?.mediaSources ?? []).map((source) => source.displayName || 'Selected album') : [],
      photoCount: Date.now() < catalogExpiresAt ? photos.size : 0,
      lastSyncedAt,
      canRefresh: hasToken() && refreshFlight === null && Date.now() >= nextManualRefreshAt,
      error: lastError
    }
  }
  function setCredentials(input: { clientId: string; clientSecret: string; displayName: string }): GooglePhotosStatus {
    if (hasToken() || disconnecting) throw invalid('Disconnect Google Photos before changing its credentials')
    resetOperations()
    forget('device')
    forget('requestId')
    clearImages()
    put('clientId', input.clientId.trim())
    put('displayName', input.displayName.trim())
    saveSecret('clientSecret', input.clientSecret.trim())
    lastError = null
    changed()
    return status()
  }

  async function tokenRequest(parameters: Record<string, string>): Promise<{ response: Response; data: TokenResponse }> {
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', body: new URLSearchParams(parameters), signal: signal()
    })
    const data = await response.json() as TokenResponse
    return { response, data }
  }
  async function token(): Promise<string> {
    if (accessToken && accessToken.expiresAt > Date.now() + 60_000) return accessToken.value
    if (tokenFlight) return tokenFlight
    const epoch = generation
    const operation = (async () => {
      const creds = credentials()
      const refreshToken = readSecret('refreshToken')
      if (!refreshToken) throw new AppError('REAUTH_REQUIRED', 'Reconnect Google Photos to continue')
      const { response, data } = await tokenRequest({
        client_id: creds.clientId, client_secret: creds.clientSecret,
        grant_type: 'refresh_token', refresh_token: refreshToken
      })
      assertCurrent(epoch)
      if (!response.ok || typeof data.access_token !== 'string') {
        if (data.error === 'invalid_grant') {
          forget('refreshToken')
          clearImages()
          changed()
        }
        throw new AppError(
          data.error === 'invalid_grant' ? 'REAUTH_REQUIRED' : 'GOOGLE_PHOTOS',
          data.error === 'invalid_grant'
            ? 'Google Photos sign-in expired or was revoked. Reconnect this display.'
            : 'Google Photos could not refresh the sign-in. Check the client setup and try again.'
        )
      }
      accessToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000 }
      if (data.refresh_token) saveSecret('refreshToken', data.refresh_token)
      return data.access_token
    })()
    tokenFlight = operation
    try { return await operation } finally { if (tokenFlight === operation) tokenFlight = null }
  }
  async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
    const epoch = generation
    const bearer = await token()
    assertCurrent(epoch)
    const response = await fetch(`${API}/${path}`, {
      ...init, headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' }, signal: signal()
    })
    assertCurrent(epoch)
    if (!response.ok) {
      if (response.status === 401) {
        accessToken = null
        clearImages()
      }
      const messages: Record<number, string> = {
        401: 'Google Photos needs to be reconnected.',
        403: 'Enable the Google Photos Ambient API and authorize this account in your Google Cloud project.',
        404: 'This display is no longer linked in Google Photos. Disconnect and reconnect it.',
        409: 'A Google Photos device already exists for this request.',
        429: 'Google Photos is temporarily limiting requests. The display will retry later.'
      }
      throw new AppError(`GOOGLE_PHOTOS_${response.status}`, messages[response.status] ?? 'Google Photos could not be reached. Please try again.')
    }
    return response.status === 204 ? {} as T : await response.json() as T
  }
  async function ensureDevice(epoch: number): Promise<AmbientDevice> {
    const previous = savedDevice()
    if (previous) return api<AmbientDevice>(`devices/${encodeURIComponent(previous.id)}`)
    const requestId = raw('requestId') ?? randomUUID()
    put('requestId', requestId)
    const create = (): Promise<AmbientDevice> => api(`devices?requestId=${encodeURIComponent(requestId)}`, {
      method: 'POST', body: JSON.stringify({ displayName: raw('displayName') ?? 'OpenSkyLight' })
    })
    let device: AmbientDevice
    try { device = await create() } catch (error) {
      if (!(error instanceof AppError) || error.code !== 'GOOGLE_PHOTOS_409') throw error
      // Recover a creation whose response was lost, using Google's documented request-ID cleanup.
      await api(`devices/${encodeURIComponent(requestId)}`, { method: 'DELETE' })
      device = await create()
    }
    if (epoch !== generation) {
      // If disconnection raced device creation, do not leave an orphaned frame.
      // A disconnect also deletes by request ID, covering a lost create response.
      throw new AppError('CANCELLED', 'Google Photos operation canceled')
    }
    if (typeof device.id !== 'string' || !device.id) throw new AppError('GOOGLE_PHOTOS', 'Google Photos did not return a display ID')
    put('device', JSON.stringify(device))
    return device
  }

  async function refresh(force = false): Promise<void> {
    if (refreshFlight) return refreshFlight
    if (!hasToken() || disconnecting) return
    const epoch = generation
    const operation = (async () => {
      try {
        const previousSources = (savedDevice()?.mediaSources ?? []).map((source) => source.id).sort().join('\n')
        const device = await ensureDevice(epoch)
        assertCurrent(epoch)
        const sources = (device.mediaSources ?? []).map((source) => source.id).sort().join('\n')
        if (sources !== previousSources) {
          clearImages()
          nextRefreshAt = 0
          nextManualRefreshAt = 0
        }
        put('device', JSON.stringify(device))
        const interval = Number.parseFloat(device.pollingConfig?.pollInterval ?? '10') * 1000
        nextDevicePollAt = Date.now() + Math.max(device.mediaSourcesSet ? 60_000 : 5000, Number.isFinite(interval) ? interval : 10_000)
        if (!device.mediaSourcesSet) {
          clearImages()
          lastError = null
          return
        }
        if (Date.now() < (force ? nextManualRefreshAt : nextRefreshAt)) return
        nextManualRefreshAt = Date.now() + REFRESH_MS
        const data = await api<{ mediaItems?: { id?: string; mediaFile?: { baseUrl?: string; mimeType?: string } }[] }>(
          `mediaItems?deviceId=${encodeURIComponent(device.id)}&pageSize=100`
        )
        assertCurrent(epoch)
        const next = new Map<string, Photo>()
        for (const item of Array.isArray(data.mediaItems) ? data.mediaItems : []) {
          const baseUrl = imageUrl(item.mediaFile?.baseUrl)
          if (typeof item.id !== 'string' || !baseUrl || !item.mediaFile?.mimeType?.startsWith('image/')) continue
          const key = createHash('sha256').update(item.id).digest('hex')
          next.set(key, { key, baseUrl })
        }
        photos = next
        catalogExpiresAt = Date.now() + URL_LIFETIME_MS
        lastSyncedAt = new Date().toISOString()
        nextRefreshAt = nextManualRefreshAt
        pruneCache()
        lastError = null
      } catch (error) {
        if (epoch !== generation) return
        lastError = error instanceof AppError ? error.message : 'Google Photos is unavailable. Check your internet connection.'
        const limited = error instanceof AppError && error.code === 'GOOGLE_PHOTOS_429'
        nextDevicePollAt = Date.now() + (limited ? 60 * 60_000 : 60_000)
        nextRefreshAt = nextDevicePollAt
      } finally {
        if (epoch === generation) changed()
      }
    })()
    refreshFlight = operation
    try { await operation } finally { if (refreshFlight === operation) refreshFlight = null }
  }
  async function pollAuthorization(epoch: number): Promise<void> {
    const current = pending
    if (!current || epoch !== generation) return
    if (current.expiresAt <= Date.now()) {
      pending = null
      lastError = 'The sign-in code expired. Tap Connect to get a new code.'
      changed()
      return
    }
    try {
      const creds = credentials()
      const { response, data } = await tokenRequest({
        client_id: creds.clientId, client_secret: creds.clientSecret,
        device_code: current.deviceCode, grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
      })
      assertCurrent(epoch)
      if (response.ok && typeof data.access_token === 'string') {
        if (typeof data.refresh_token !== 'string') throw new AppError('GOOGLE_PHOTOS', 'Google did not return a refresh token. Reconnect this display.')
        saveSecret('refreshToken', data.refresh_token)
        accessToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000 }
        put('requestId', current.requestId)
        pending = null
        lastError = null
        await refresh(true)
        changed()
        return
      }
      if (data.error === 'slow_down') current.intervalMs += 5000
      else if (data.error !== 'authorization_pending') {
        pending = null
        lastError = data.error === 'access_denied' ? 'Google Photos sign-in was declined. You can try again.' : 'Google Photos sign-in failed. Check the client setup and reconnect.'
      }
    } catch (error) {
      if (epoch !== generation) return
      lastError = error instanceof AppError ? error.message : 'Waiting for Google Photos. Check your internet connection.'
    }
    if (pending && epoch === generation) authTimer = setTimeout(() => void pollAuthorization(epoch), current.intervalMs)
    changed()
  }
  async function connect(): Promise<GooglePhotosStatus> {
    if (pending || connecting || disconnecting) return status()
    if (hasToken()) { await refresh(true); return status() }
    connecting = true
    const epoch = generation
    try {
      const creds = credentials()
      const requestId = randomUUID()
      const response = await fetch('https://oauth2.googleapis.com/device/code', {
        method: 'POST',
        signal: signal(),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: creds.clientId, scope: `profile ${SCOPE}`,
          state: JSON.stringify({ requestId, displayName: raw('displayName') ?? 'OpenSkyLight' })
        })
      })
      const data = await response.json() as {
        device_code?: string; user_code?: string; verification_url?: string; verification_uri?: string
        verification_uri_complete?: string; expires_in?: number; interval?: number
      }
      assertCurrent(epoch)
      const url = googleUrl(data.verification_uri_complete ?? data.verification_url ?? data.verification_uri)
      if (!response.ok || !url || !data.device_code || !data.user_code) {
        throw new AppError('GOOGLE_PHOTOS', 'Google Photos sign-in could not start. Check that the OAuth client is for TVs and Limited Input devices.')
      }
      pending = {
        deviceCode: data.device_code, userCode: data.user_code, verificationUrl: url,
        expiresAt: Date.now() + (Number.isFinite(data.expires_in) ? Math.max(60, data.expires_in!) : 900) * 1000,
        intervalMs: Number.isFinite(data.interval) ? Math.max(5000, data.interval! * 1000) : 5000, requestId
      }
      lastError = null
      authTimer = setTimeout(() => void pollAuthorization(epoch), pending.intervalMs)
      changed()
      return status()
    } finally { if (epoch === generation) connecting = false }
  }
  function cancel(): GooglePhotosStatus {
    if (!pending && !connecting) return status()
    resetOperations()
    lastError = null
    changed()
    return status()
  }
  async function disconnect(): Promise<GooglePhotosStatus> {
    if (disconnecting) return status()
    resetOperations()
    disconnecting = true
    clearImages()
    const deviceId = savedDevice()?.id ?? raw('requestId')
    lastError = null
    try {
      if (deviceId && raw('refreshToken')) await api(`devices/${encodeURIComponent(deviceId)}`, { method: 'DELETE' })
    } catch (error) {
      if (!(error instanceof AppError && error.code === 'GOOGLE_PHOTOS_404')) {
        lastError = 'Disconnected on this display. Google could not remove the device; you can remove it in Google Photos settings.'
      }
    } finally {
      forget('refreshToken')
      forget('device')
      forget('requestId')
      accessToken = null
      disconnecting = false
      changed()
    }
    return status()
  }
  function pruneCache(): void {
    for (const [key, item] of cache) {
      if (item.expiresAt <= Date.now() || !photos.has(key) || cacheBytes > MAX_CACHE_BYTES) {
        cacheBytes -= item.bytes.byteLength
        cache.delete(key)
      }
    }
  }
  function listPhotos(): string[] {
    if (!hasToken() || Date.now() >= catalogExpiresAt) return []
    return [...photos.keys()].map((key) => `osl-photo://google/${key}`)
  }
  async function getPhoto(key: string): Promise<CachedImage> {
    const photo = photos.get(key)
    if (!photo || Date.now() >= catalogExpiresAt || !hasToken()) throw new AppError('NOT_FOUND', 'Photo is no longer available')
    pruneCache()
    const cached = cache.get(key)
    if (cached) return cached
    const existing = imageFlights.get(key)
    if (existing) return existing
    const epoch = generation
    const operation = (async () => {
      await new Promise<void>((resolve) => {
        if (activeImages < 4) { activeImages++; resolve() } else imageQueue.push(resolve)
      })
      try {
      assertCurrent(epoch)
      // Base URLs are already authorized and expire in an hour. OAuth tokens
      // never leave the API host or enter image URLs/the renderer.
      const response = await fetch(`${photo.baseUrl}=w1920-h1080`, { signal: signal() })
      assertCurrent(epoch)
      if (!imageUrl(response.url)) throw new AppError('GOOGLE_PHOTOS', 'Google Photos returned an unexpected photo address')
      const mimeType = response.headers.get('content-type')?.split(';')[0] ?? ''
      if (!response.ok || !['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(mimeType)) {
        throw new AppError('GOOGLE_PHOTOS', 'Photo could not be loaded')
      }
      if (Number(response.headers.get('content-length')) > MAX_IMAGE_BYTES || !response.body) throw invalid('Photo is too large')
      const reader = response.body.getReader()
      const chunks: Uint8Array[] = []
      let size = 0
      try {
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          size += value.byteLength
          if (size > MAX_IMAGE_BYTES) { await reader.cancel(); throw invalid('Photo is too large') }
          chunks.push(value)
        }
      } finally { reader.releaseLock() }
      assertCurrent(epoch)
      const item = { bytes: new Uint8Array(Buffer.concat(chunks)), mimeType, expiresAt: Date.now() + IMAGE_TTL_MS }
      if (photos.get(key)?.baseUrl === photo.baseUrl && settings.getAll().screensaver.source === 'googlePhotos') {
        cache.set(key, item)
        cacheBytes += item.bytes.byteLength
        pruneCache()
      }
      return item
      } finally {
        const next = imageQueue.shift()
        if (next) next()
        else activeImages--
      }
    })()
    imageFlights.set(key, operation)
    try { return await operation } finally { if (imageFlights.get(key) === operation) imageFlights.delete(key) }
  }
  function start(): void {
    if (tickTimer) return
    const tick = (): void => {
      pruneCache()
      if (Date.now() >= catalogExpiresAt && photos.size) {
        clearImages()
        changed()
      }
      if (settings.getAll().screensaver.source !== 'googlePhotos') {
        if (photos.size || cache.size) clearImages()
        return
      }
      if (!hasToken() || disconnecting) return
      if (Date.now() >= nextDevicePollAt) void refresh()
    }
    tick()
    tickTimer = setInterval(tick, 5000)
  }
  function stop(): void {
    if (tickTimer) clearInterval(tickTimer)
    tickTimer = undefined
    resetOperations()
    clearImages()
  }
  return {
    status, setCredentials, connect, cancel, disconnect, listPhotos, getPhoto, start, stop,
    refresh: async (): Promise<GooglePhotosStatus> => { await refresh(true); return status() }
  }
}

export type GooglePhotosService = ReturnType<typeof createGooglePhotosService>
