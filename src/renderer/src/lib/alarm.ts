import type { TimerSoundId } from '@shared/timerSounds'
import { TIMER_SOUNDS } from '@shared/timerSounds'
import catRecording from '../assets/timer/cat.ogg?inline'
import dogRecording from '../assets/timer/dog.ogg?inline'
import duckRecording from '../assets/timer/duck.ogg?inline'
import fartRecording from '../assets/timer/fart.ogg?inline'

const RECORDINGS = { cat: catRecording, dog: dogRecording, duck: duckRecording, fart: fartRecording }
type RecordedSound = keyof typeof RECORDINGS
const decoded = new WeakMap<AudioContext, Map<RecordedSound, Promise<AudioBuffer>>>()

let context: AudioContext | null = null
let endPreview: (() => void) | undefined
let endAlarm: (() => void) | undefined

function audio(): AudioContext | null {
  try {
    if (!context || context.state === 'closed') context = new AudioContext()
    void context.resume().catch(() => {})
    return context
  } catch {
    return null
  }
}

function recorded(sound: TimerSoundId): sound is RecordedSound {
  return sound in RECORDINGS
}

function recordingBuffer(ctx: AudioContext, sound: RecordedSound): Promise<AudioBuffer> {
  let cache = decoded.get(ctx)
  if (!cache) { cache = new Map(); decoded.set(ctx, cache) }
  const existing = cache.get(sound)
  if (existing) return existing
  const pending = (async () => {
    // Inline assets avoid file:// fetch restrictions in packaged Electron apps
    // and require neither network access nor additional CSP permissions.
    const data = RECORDINGS[sound]
    const binary = atob(data.slice(data.indexOf(',') + 1))
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
    return ctx.decodeAudioData(bytes.buffer)
  })()
  cache.set(sound, pending)
  void pending.catch(() => cache.delete(sound))
  return pending
}

/** Unlock playback and prepare local recordings while the user sets the timer. */
export function unlockAudio(): void {
  const ctx = audio()
  if (!ctx) return
  for (const sound of Object.keys(RECORDINGS) as RecordedSound[]) {
    void recordingBuffer(ctx, sound).catch(() => {})
  }
}

function playRecording(ctx: AudioContext, sound: RecordedSound, volume: number): () => void {
  const output = ctx.createGain()
  output.gain.value = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.6)) * 0.75
  output.connect(ctx.destination)
  let source: AudioBufferSourceNode | undefined
  let stopped = false
  const stop = (): void => {
    if (stopped) return
    stopped = true
    if (source) {
      source.onended = null
      try { source.stop(ctx.currentTime) } catch { /* already ended */ }
      source.disconnect()
    }
    output.disconnect()
  }
  void recordingBuffer(ctx, sound).then((buffer) => {
    if (stopped) return
    source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(output)
    source.onended = stop
    source.start(ctx.currentTime + 0.01)
  }).catch(stop)
  return stop
}

/** Real recordings for animals/jokes, with original synthesized classic chimes. */
function playSound(ctx: AudioContext, sound: TimerSoundId, volume: number): () => void {
  if (recorded(sound)) return playRecording(ctx, sound, volume)
  const output = ctx.createGain()
  output.gain.value = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.6)) * 0.55
  output.connect(ctx.destination)
  const sources: AudioScheduledSourceNode[] = []
  const nodes: AudioNode[] = [output]
  let stopped = false
  let pending = 0
  const finish = (): void => {
    if (stopped) return
    stopped = true
    for (const node of nodes) node.disconnect()
  }
  const schedule = (source: AudioScheduledSourceNode, at: number, duration: number): void => {
    sources.push(source)
    nodes.push(source)
    pending++
    source.onended = () => { if (--pending === 0) finish() }
    source.start(at)
    source.stop(at + duration)
  }
  const envelope = (at: number, duration: number, level: number): GainNode => {
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level, at + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    gain.connect(output)
    nodes.push(gain)
    return gain
  }
  const tone = (
    freq: number, offset: number, duration: number, type: OscillatorType = 'sine',
    level = 0.45, endFreq = freq
  ): OscillatorNode => {
    const at = ctx.currentTime + 0.01 + offset
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq, at)
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), at + duration)
    osc.connect(envelope(at, duration, level))
    schedule(osc, at, duration + 0.02)
    return osc
  }
  switch (sound) {
    case 'gentle':
      tone(880, 0, 0.7)
      tone(1320, 0.23, 0.9, 'sine', 0.3)
      break
    case 'chimes':
      for (const [i, freq] of [1046.5, 1318.5, 1568, 2093, 1568].entries()) {
        tone(freq, i * 0.19, 0.9, 'sine', 0.24)
        tone(freq * 2.76, i * 0.19, 0.45, 'sine', 0.05)
      }
      break
    case 'bell':
      for (const offset of [0, 0.55]) {
        tone(740, offset, 0.7, 'sine', 0.4)
        tone(1480, offset, 0.45, 'sine', 0.2)
        tone(2090, offset, 0.35, 'sine', 0.1)
      }
      break
    case 'arcade':
      for (const [i, freq] of [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].entries()) {
        tone(freq, i * 0.13, i === 5 ? 0.4 : 0.12, 'square', 0.13)
      }
      break
  }
  return () => {
    if (stopped) return
    for (const source of sources) {
      source.onended = null
      try { source.stop(ctx.currentTime) } catch { /* already ended */ }
    }
    finish()
  }
}

export function stopPreview(): void {
  endPreview?.()
  endPreview = undefined
}

export function previewSound(sound: TimerSoundId, volume: number): void {
  stopPreview()
  const ctx = audio()
  if (ctx) endPreview = playSound(ctx, sound, volume)
}

export function startAlarm(sound: TimerSoundId = 'gentle', volume = 0.6): () => void {
  endAlarm?.()
  const ctx = audio()
  if (!ctx) return () => {}
  let stopVoice: (() => void) | undefined
  const play = (): void => {
    stopVoice?.()
    stopVoice = playSound(ctx, sound, volume)
  }
  play()
  const duration = TIMER_SOUNDS.find((item) => item.id === sound)?.durationMs ?? 1900
  const loop = window.setInterval(play, Math.max(2600, duration + 750))
  let stopped = false
  const stop = (): void => {
    if (stopped) return
    stopped = true
    window.clearInterval(loop)
    stopVoice?.()
    if (endAlarm === stop) endAlarm = undefined
  }
  endAlarm = stop
  return stop
}
