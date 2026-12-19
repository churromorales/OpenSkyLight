import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const electronMock = vi.hoisted(() => ({
  app: { isPackaged: false },
  dialog: {},
  net: {},
  powerMonitor: { getSystemIdleTime: vi.fn(() => 0) },
  powerSaveBlocker: { start: vi.fn(() => 1), stop: vi.fn(), isStarted: vi.fn(() => true) },
  protocol: { handle: vi.fn() }
}))
vi.mock('electron', () => electronMock)

import { createKiosk } from '../../src/main/kiosk/kiosk'
import { createActivityThrottle } from '../../src/shared/activityThrottle'

const realPlatform = process.platform
function setPlatform(p: string): void {
  Object.defineProperty(process, 'platform', { value: p, configurable: true })
}
let sleepSettings = { enabled: false, start: '22:00', end: '07:00' }
const settings = {
  getAll: () => ({ screensaver: { folder: '/photos', idleMinutes: 1 }, sleep: sleepSettings })
} as never

function makeKiosk() {
  const broadcast = vi.fn()
  const kiosk = createKiosk({ settings, broadcast })
  const states = () => broadcast.mock.calls.filter((c) => c[0] === 'push:kioskIdle').map((c) => c[1].state)
  const sleepStates = () => broadcast.mock.calls.filter((c) => c[0] === 'push:sleepState').map((c) => c[1].sleeping)
  return { kiosk, states, sleepStates }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  sleepSettings = { enabled: false, start: '22:00', end: '07:00' }
})
afterEach(() => {
  vi.useRealTimers()
  setPlatform(realPlatform)
})

describe('kiosk idle detection', () => {
  it('on Linux uses renderer-reported activity, not powerMonitor', () => {
    setPlatform('linux')
    const { kiosk, states } = makeKiosk()
    kiosk.start()
    vi.advanceTimersByTime(55_000)
    kiosk.reportActivity()
    vi.advanceTimersByTime(30_000)
    expect(states()).toEqual([])
    vi.advanceTimersByTime(35_000)
    expect(states()).toEqual(['screensaver'])
    kiosk.reportActivity()
    vi.advanceTimersByTime(5_000)
    expect(states()).toEqual(['screensaver', 'active'])
    expect(electronMock.powerMonitor.getSystemIdleTime).not.toHaveBeenCalled()
    kiosk.stop()
  })
  it('on Windows keeps using powerMonitor.getSystemIdleTime', () => {
    setPlatform('win32')
    electronMock.powerMonitor.getSystemIdleTime.mockReturnValue(120)
    const { kiosk, states } = makeKiosk()
    kiosk.start()
    vi.advanceTimersByTime(5_000)
    expect(states()).toEqual(['screensaver'])
    expect(electronMock.powerMonitor.getSystemIdleTime).toHaveBeenCalled()
    kiosk.stop()
  })
})

describe('manual kiosk sleep', () => {
  it('stays asleep until the user wakes it and does not change the schedule', () => {
    const { kiosk, sleepStates } = makeKiosk()
    kiosk.start()
    kiosk.sleepNow()
    vi.advanceTimersByTime(10_000)
    expect(sleepStates()).toEqual([true])

    kiosk.wake()
    expect(sleepStates()).toEqual([true, false])
    expect(sleepSettings.enabled).toBe(false)
    kiosk.stop()
  })
  it('keeps scheduled sleep active after waking from manual sleep during the sleep window', () => {
    sleepSettings = { enabled: true, start: '00:00', end: '23:59' }
    vi.setSystemTime(new Date('2026-12-18T12:00:00'))
    const { kiosk, sleepStates } = makeKiosk()
    kiosk.start()
    kiosk.sleepNow()
    kiosk.wake()
    expect(sleepStates()).toEqual([true])
    kiosk.stop()
  })
})

describe('createActivityThrottle', () => {
  it('sends the first event at once, then at most once per interval', () => {
    let t = 0
    const send = vi.fn()
    const report = createActivityThrottle(send, 3_000, () => t)
    report()
    report()
    t = 2_999
    report()
    expect(send).toHaveBeenCalledTimes(1)
    t = 3_000
    report()
    expect(send).toHaveBeenCalledTimes(2)
  })
})
