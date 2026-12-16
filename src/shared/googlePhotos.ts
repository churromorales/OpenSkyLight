export type PhotoSource = 'local' | 'googlePhotos'

export interface GooglePhotosStatus {
  configured: boolean
  clientId: string | null
  connected: boolean
  connecting: boolean
  busy: boolean
  displayName: string
  userCode: string | null
  verificationUrl: string | null
  authorizationExpiresAt: string | null
  settingsUrl: string | null
  mediaSourcesSet: boolean
  albums: string[]
  photoCount: number
  lastSyncedAt: string | null
  canRefresh: boolean
  error: string | null
}
