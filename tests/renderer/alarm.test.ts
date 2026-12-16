import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

class Param {
  value = 0
  setValueAtTime = vi.fn()
  linearRampToValueAtTime = vi.fn()
  exponentialRampToValueAtTime = vi.fn()
  cancelScheduledValues = vi.fn()
}
class Node {
  gain = new Param()
  frequency = new Param()
  Q = new Param()
  type = 'sine'
  onended: (() => void) | null = null
  start = vi.fn()
  stop = vi.fn()
  disconnect = vi.fn()
  connect = vi.fn((destination: unknown) => destination)
}
class Context {
  currentTime = 12
  sampleRate = 8000
  state = 'running'
  destination = {}
  sources: Node[] = []
  gains: Node[] = []
  resume = vi.fn(async () => {})
  decodeAudioData = vi.fn(async () => ({ duration: 1.5 }))
  createOscillator() { const node = new Node(); this.sources.push(node); return node }
  createBufferSource() { const node = new Node(); this.sources.push(node); return node }
  createGain() { const node = new Node(); this.gains.push(node); return node }
  createBiquadFilter() { return new Node() }
  createBuffer(_channels: number, length: number) { return { getChannelData: () => new Float32Array(length) } }
}

describe('timer alarm lifecycle', () => {
  let context: Context
  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers()
    context = new Context()
    vi.stubGlobal('AudioContext', class { constructor() { return context } })
    vi.stubGlobal('window', { setInterval, clearInterval })
  })
  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('repeats a classic chime and cancels all scheduled audio when stopped', async () => {
    const { startAlarm } = await import('../../src/renderer/src/lib/alarm')
    const stop = startAlarm('bell', 0.5)
    const initial = context.sources.length
    expect(initial).toBeGreaterThan(0)
    vi.advanceTimersByTime(2700)
    expect(context.sources.length).toBeGreaterThan(initial)
    stop()
    for (const source of context.sources) {
      expect(source.stop).toHaveBeenCalledWith(context.currentTime)
      expect(source.disconnect).toHaveBeenCalled()
    }
    const stopped = context.sources.length
    vi.advanceTimersByTime(6000)
    expect(context.sources.length).toBe(stopped)
  })

  it('replaces previews without disconnecting the real alarm output', async () => {
    const { startAlarm, previewSound, stopPreview } = await import('../../src/renderer/src/lib/alarm')
    const stop = startAlarm('bell', 0.8)
    const alarmOutput = context.gains.find((gain) =>
      gain.connect.mock.calls.some(([destination]) => destination === context.destination))!
    previewSound('cat', 0.4)
    previewSound('fart', 0.4)
    stopPreview()
    expect(alarmOutput.disconnect).not.toHaveBeenCalled()
    stop()
    expect(alarmOutput.disconnect).toHaveBeenCalled()
  })

  it('bounds volume and safely handles unavailable audio', async () => {
    const { startAlarm, unlockAudio } = await import('../../src/renderer/src/lib/alarm')
    const stop = startAlarm('gentle', 100)
    const output = context.gains.find((gain) =>
      gain.connect.mock.calls.some(([destination]) => destination === context.destination))!
    expect(output.gain.value).toBeGreaterThan(0)
    expect(output.gain.value).toBeLessThanOrEqual(1)
    stop()
    vi.resetModules()
    vi.stubGlobal('AudioContext', class { constructor() { throw new Error('no audio device') } })
    const unavailable = await import('../../src/renderer/src/lib/alarm')
    expect(() => unavailable.unlockAudio()).not.toThrow()
    expect(() => unavailable.startAlarm('dog', 0.5)()).not.toThrow()
    expect(() => unlockAudio()).not.toThrow()
  })
})
