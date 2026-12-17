import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('persisted timer preferences and actions', () => {
  const values = new Map<string, string>()
  beforeEach(() => {
    vi.resetModules()
    values.clear()
    vi.useFakeTimers()
    vi.setSystemTime(1_800_000_000_000)
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key)
    }
    vi.stubGlobal('window', { localStorage: storage })
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

  it('restores legacy timers and persists new timers with the chosen sound and volume', async () => {
    values.set('osl-timers', JSON.stringify({ state: {
      timers: [{ id: 'old', durationSec: 60, endsAt: Date.now() + 60_000 }]
    }, version: 0 }))
    const { useTimers } = await import('../../src/renderer/src/stores/timerStore')
    expect(useTimers.getState().timers[0].soundId).toBe('gentle')
    useTimers.getState().setDefaultSound('fart')
    useTimers.getState().setVolume(0.75)
    useTimers.getState().add(10, 'Break')
    const saved = JSON.parse(values.get('osl-timers')!).state
    expect(saved.defaultSound).toBe('fart')
    expect(saved.volume).toBe(0.75)
    expect(saved.timers[1]).toMatchObject({ label: 'Break', durationSec: 10, soundId: 'fart' })
    useTimers.setState({ timers: [], defaultSound: 'gentle', volume: 0.1 })
    values.set('osl-timers', JSON.stringify({ state: saved, version: 0 }))
    await useTimers.persist.rehydrate()
    expect(useTimers.getState().volume).toBe(0.75)
    expect(useTimers.getState().timers.find((timer) => timer.label === 'Break')?.soundId).toBe('fart')
  })

  it('persists a paused timer across a long reload and resumes it from the stored remainder', async () => {
    const { useTimers } = await import('../../src/renderer/src/stores/timerStore')
    useTimers.getState().add(60, 'Homework', 'cat')
    const id = useTimers.getState().timers[0].id
    vi.advanceTimersByTime(10_000)
    useTimers.getState().pause(id)
    vi.advanceTimersByTime(86_400_000)
    await useTimers.persist.rehydrate()
    expect(useTimers.getState().timers[0].pausedRemainingMs).toBe(50_000)
    useTimers.getState().resume(id)
    expect(useTimers.getState().timers[0].endsAt).toBe(Date.now() + 50_000)
    useTimers.getState().cancel(id)
    expect(useTimers.getState().timers).toEqual([])
  })
})
