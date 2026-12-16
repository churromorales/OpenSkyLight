import { describe, expect, it } from 'vitest'
import {
  createCountdown, extendCountdown, isRinging, pauseCountdown,
  remainingSeconds, restoreCountdowns, resumeCountdown
} from '../../src/shared/countdown'

const now = 1_800_000_000_000

describe('visual countdowns', () => {
  it('uses absolute deadlines and rounds the visible countdown up', () => {
    const timer = createCountdown('tea', 60, ' Tea ', 'duck', now)!
    expect(timer.label).toBe('Tea')
    expect(timer.soundId).toBe('duck')
    expect(remainingSeconds(timer, now + 1500)).toBe(59)
    expect(remainingSeconds(timer, now + 61_000)).toBe(0)
    expect(isRinging(timer, now + 60_000)).toBe(true)
  })

  it('rejects zero, negative, nonfinite, fractional and over-one-day durations', () => {
    for (const seconds of [0, -1, NaN, Infinity, 1.5, 86401]) {
      expect(createCountdown('bad', seconds, undefined, 'gentle', now)).toBeNull()
    }
    expect(createCountdown('max', 86400, undefined, 'gentle', now)?.durationSec).toBe(86400)
  })

  it('pauses precisely, survives a long break, and resumes from the same time', () => {
    const timer = createCountdown('tea', 60, undefined, 'gentle', now)!
    const paused = pauseCountdown(timer, now + 1500)
    expect(remainingSeconds(paused, now + 900_000)).toBe(59)
    expect(isRinging(paused, now + 900_000)).toBe(false)
    const resumed = resumeCountdown(paused, now + 900_000)
    expect(resumed.endsAt).toBe(now + 958_500)
    expect(remainingSeconds(resumed, now + 901_000)).toBe(58)
    expect(pauseCountdown(timer, now + 61_000)).toEqual(timer)
  })

  it('extends running, paused and finished timers without exceeding a day', () => {
    const timer = createCountdown('tea', 60, undefined, 'bell', now)!
    expect(remainingSeconds(extendCountdown(timer, now + 30_000), now + 30_000)).toBe(90)
    expect(extendCountdown(timer, now).durationSec).toBe(120)
    const paused = pauseCountdown(timer, now + 30_000)
    expect(remainingSeconds(extendCountdown(paused, now + 600_000), now + 600_000)).toBe(90)
    expect(remainingSeconds(extendCountdown(timer, now + 120_000), now + 120_000)).toBe(60)
    const max = createCountdown('max', 86400, undefined, 'bell', now)!
    expect(extendCountdown(max, now)).toEqual(max)
  })

  it('restores older timers with gentle rings, drops stale alarms and preserves paused timers', () => {
    const legacy = { id: 'legacy', endsAt: now + 60_000, durationSec: 60 }
    const recent = { ...legacy, id: 'recent', endsAt: now - 1000 }
    const stale = { ...legacy, id: 'stale', endsAt: now - 301_000 }
    const paused = { ...stale, id: 'paused', pausedRemainingMs: 30_000, soundId: 'cat' }
    const restored = restoreCountdowns([legacy, recent, stale, paused], now)
    expect(restored.map((timer) => timer.id)).toEqual(['recent', 'legacy', 'paused'])
    expect(restored.find((timer) => timer.id === 'legacy')?.soundId).toBe('gentle')
    expect(remainingSeconds(restored.find((timer) => timer.id === 'paused')!, now)).toBe(30)
  })

  it('ignores corrupt persisted values and duplicate IDs without failing startup', () => {
    expect(restoreCountdowns(null, now)).toEqual([])
    expect(restoreCountdowns({ timers: [] }, now)).toEqual([])
    const timer = { id: 'valid', endsAt: now + 60_000, durationSec: 60, soundId: 'missing' }
    const raw = [null, {}, 'bad', timer, timer, { ...timer, id: 'bad', pausedRemainingMs: -1 }]
    expect(restoreCountdowns(raw, now)).toEqual([{ ...timer, soundId: 'gentle' }])
  })
})
