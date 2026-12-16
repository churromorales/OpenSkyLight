import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import QRCode from 'qrcode'
import type { GooglePhotosStatus } from '@shared/googlePhotos'
import { ipcInvoke } from '../../api/client'
import { BigButton } from '../../components/ui'
import { OskInput } from '../../components/Osk'

function ConnectionCode({ url, code, title }: { url: string; code?: string | null; title: string }) {
  const [qr, setQr] = useState<string | null>(null)
  useEffect(() => {
    let canceled = false
    setQr(null)
    void QRCode.toDataURL(url, { width: 208, margin: 2 }).then((value) => {
      if (!canceled) setQr(value)
    }).catch(() => {})
    return () => { canceled = true }
  }, [url])
  return (
    <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-line bg-card p-4">
      {qr && <img src={qr} width={176} height={176} alt={title} className="rounded-xl bg-white" />}
      <div className="min-w-0 flex-1">
        <h4 className="text-lg font-extrabold">{title}</h4>
        <p className="mt-1 text-sm font-semibold text-ink-soft">
          {code ? 'Scan with your phone, enter this code, and sign in to Google.' : 'Scan with your phone to choose or change the albums shown on this display.'}
        </p>
        {code && <p className="my-3 text-3xl font-extrabold tracking-widest" aria-label="Google Photos sign-in code">{code}</p>}
        <a href={url} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-12 items-center text-sm font-extrabold text-ember-deep underline">
          Open on this device
        </a>
      </div>
    </div>
  )
}

const ACTIONS = {
  connect: 'screensaver:googlePhotosConnect',
  cancel: 'screensaver:googlePhotosCancel',
  disconnect: 'screensaver:googlePhotosDisconnect',
  refresh: 'screensaver:googlePhotosRefresh'
} as const

export function useGooglePhotosStatus(enabled = true) {
  return useQuery({
    queryKey: ['googlePhotosStatus'],
    queryFn: () => ipcInvoke('screensaver:googlePhotosStatus', undefined),
    enabled,
    refetchInterval: enabled ? 2000 : false,
    retry: false
  })
}

export function GooglePhotosSettings({ status }: { status: GooglePhotosStatus | undefined }) {
  const queryClient = useQueryClient()
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [displayName, setDisplayName] = useState('OpenSkyLight')
  const [setupOpen, setSetupOpen] = useState(true)
  const [showAlbums, setShowAlbums] = useState(false)
  const [confirmDisconnect, setConfirmDisconnect] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (status?.clientId) setClientId(status.clientId)
    if (status?.displayName) setDisplayName(status.displayName)
  }, [status?.clientId, status?.displayName])
  useEffect(() => {
    if (status) setSetupOpen(!status.configured)
  }, [status?.configured])

  const updated = (value: GooglePhotosStatus): void => {
    queryClient.setQueryData(['googlePhotosStatus'], value)
    void queryClient.invalidateQueries({ queryKey: ['screensaverPhotos'] })
    setError(null)
  }
  const action = useMutation({
    mutationFn: (name: keyof typeof ACTIONS) => ipcInvoke(ACTIONS[name], undefined),
    onSuccess: (value, name) => {
      updated(value)
      if (name === 'disconnect') { setShowAlbums(false); setConfirmDisconnect(false) }
    },
    onError: (value: Error) => setError(value.message)
  })
  const save = useMutation({
    mutationFn: () => ipcInvoke('screensaver:googlePhotosCredentials', { clientId, clientSecret, displayName }),
    onSuccess: (value) => { updated(value); setClientSecret('') },
    onError: (value: Error) => setError(value.message)
  })
  const busy = action.isPending || save.isPending || status?.connecting || status?.busy
  const connected = status?.connected ?? false
  const message = error ?? status?.error

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h4 className="text-lg font-extrabold">Google Photos</h4>
        <p className="mt-1 text-sm font-semibold text-ink-soft">
          Choose albums on your phone and let this display keep them up to date. An internet connection is needed.
        </p>
      </div>
      <div className="rounded-2xl border border-line bg-card p-4">
        <button type="button" aria-expanded={setupOpen} onClick={() => setSetupOpen((open) => !open)}
          className="min-h-11 text-left text-base font-extrabold">
          {setupOpen ? 'Hide Google Photos setup' : status?.configured ? 'Google Photos setup' : 'Set up Google Photos'}
        </button>
        {setupOpen && <div className="mt-4 flex flex-col gap-3">
          <p className="text-sm font-semibold leading-relaxed text-ink-soft">
            In your Google Cloud project, enable the <strong>Google Photos Ambient API</strong> and create an OAuth client
            with type <strong>TVs and Limited Input devices</strong>. Add your account as a test user if the consent screen
            is in Testing. This is a separate client from Google Calendar.
          </p>
          <a href="https://developers.google.com/photos/ambient/guides/configure-your-app" target="_blank" rel="noreferrer"
            className="self-start text-sm font-extrabold text-ember-deep underline">Google setup instructions</a>
          {connected || status?.connecting ? (
            <p className="text-sm font-semibold text-ink-soft">Disconnect this display before changing its client credentials.</p>
          ) : (
            <>
              <OskInput label="Google Photos client ID" placeholder="OAuth client ID" value={clientId} onChange={setClientId} />
              <OskInput label="Google Photos client secret" placeholder={status?.configured ? 'Enter client secret to update setup' : 'OAuth client secret'}
                type="password" value={clientSecret} onChange={setClientSecret} />
              <OskInput label="Google Photos display name" placeholder="Display name, e.g. Kitchen display"
                value={displayName} onChange={(value) => setDisplayName(value.slice(0, 100))} />
              <BigButton variant="ghost" disabled={Boolean(busy) || clientId.trim().length < 10 || clientSecret.trim().length < 5 || !displayName.trim()}
                onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save Google Photos setup'}</BigButton>
            </>
          )}
        </div>}
      </div>
      {message && <p role="status" className="rounded-xl bg-ember-soft p-3 text-sm font-bold text-ember-deep">{message}</p>}
      {status?.verificationUrl && (
        <ConnectionCode url={status.verificationUrl} code={status.userCode} title="Connect this display" />
      )}
      {status?.connecting ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-bold text-ink-soft">Waiting for Google sign-in…</span>
          <BigButton variant="ghost" disabled={action.isPending} onClick={() => action.mutate('cancel')}>Cancel sign-in</BigButton>
        </div>
      ) : !status?.connected ? (
        <BigButton disabled={!status?.configured || Boolean(busy)} onClick={() => action.mutate('connect')}>
          {action.isPending ? 'Connecting…' : 'Connect Google Photos'}
        </BigButton>
      ) : (
        <>
          <div className="rounded-2xl bg-card p-4">
            <p className="text-base font-extrabold">{status.displayName} is connected</p>
            <p className="mt-1 text-sm font-semibold text-ink-soft">
              {status.mediaSourcesSet
                ? `${status.photoCount} photos ready${status.albums.length ? ` · ${status.albums.join(', ')}` : ''}`
                : 'Choose the albums you want to show to finish connecting.'}
            </p>
            {status.lastSyncedAt && <p className="mt-1 text-xs font-bold text-ink-faint">
              Updated {new Date(status.lastSyncedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · refreshes every 15 minutes
            </p>}
          </div>
          {status.settingsUrl && (!status.mediaSourcesSet || showAlbums) && (
            <ConnectionCode url={status.settingsUrl} title="Choose your photo albums" />
          )}
          <div className="flex flex-wrap gap-3">
            {status.settingsUrl && status.mediaSourcesSet && <BigButton variant="ghost" onClick={() => setShowAlbums((value) => !value)}>
              {showAlbums ? 'Hide album code' : 'Change albums'}
            </BigButton>}
            <BigButton variant="ghost" disabled={Boolean(busy) || !status.canRefresh} onClick={() => action.mutate('refresh')}>
              {status.busy ? 'Refreshing…' : status.canRefresh ? 'Refresh photos' : 'Photos refresh every 15 min'}
            </BigButton>
            <BigButton variant="ghost" disabled={Boolean(busy)} onClick={() => setConfirmDisconnect(true)}>Disconnect</BigButton>
          </div>
          {confirmDisconnect && <div className="rounded-xl border border-line bg-card p-4">
            <p className="mb-3 text-sm font-semibold">Disconnect this display from Google Photos? Your photos and albums stay in Google Photos.</p>
            <div className="flex flex-wrap gap-3">
              <BigButton variant="danger" disabled={action.isPending} onClick={() => action.mutate('disconnect')}>Disconnect display</BigButton>
              <BigButton variant="ghost" onClick={() => setConfirmDisconnect(false)}>Keep connected</BigButton>
            </div>
          </div>}
        </>
      )}
    </div>
  )
}
