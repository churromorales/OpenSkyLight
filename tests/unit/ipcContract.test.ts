import { describe, expect, it } from 'vitest'
import { ALLOWED_CHANNEL_PREFIXES } from '../../src/shared/ipc/contract'

describe('IPC channel allowlist', () => {
  it('allows all prefixes needed by the shared IPC contract', () => {
    expect(ALLOWED_CHANNEL_PREFIXES).toContain('whiteboard:')
    expect(ALLOWED_CHANNEL_PREFIXES).toContain('dailyBrief:')
  })
})
