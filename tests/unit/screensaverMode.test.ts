import { afterEach, describe, expect, it } from 'vitest'
import { openDatabase, type DbHandle } from '../../src/main/db/client'
import { createSettingsService } from '../../src/main/services/settingsService'
import { settingsPatchSchema } from '../../src/shared/ipc/schemas'

describe('screensaver mode settings', () => {
  let handle: DbHandle | undefined
  afterEach(() => {
    handle?.sqlite.close()
    handle = undefined
  })

  it('defaults legacy photo settings to Photos', () => {
    handle = openDatabase(':memory:')
    const settings = createSettingsService(handle.db)
    settings.setRaw('screensaver', JSON.stringify({ folder: '/photos', idleMinutes: 10, source: 'local' }))

    expect(settings.getAll().screensaver).toEqual({
      folder: '/photos',
      idleMinutes: 10,
      source: 'local',
      mode: 'photos'
    })
  })

  it('accepts the new mode and rejects unknown screensaver modes', () => {
    const base = { folder: null, idleMinutes: 10 }
    expect(settingsPatchSchema.safeParse({ patch: { screensaver: { ...base, mode: 'dancingPoop' } } }).success).toBe(true)
    expect(settingsPatchSchema.safeParse({ patch: { screensaver: { ...base, mode: 'unknown' } } }).success).toBe(false)
  })
})
