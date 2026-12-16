import { isTimerSoundId, type TimerSoundId } from './timerSounds'

export const MAX_TIMER_SECONDS = 24 * 60 * 60
const RING_GRACE_MS = 5 * 60 * 1000

export interface KitchenTimer {
  id: string
  label?: string
  endsAt: number
  durationSec: number
  soundId: TimerSoundId
  pausedRemainingMs?: number
}

export function createCountdown(
  id: string, seconds: number, label?: string, soundId: TimerSoundId = 'gentle', now = Date.now()
): KitchenTimer | null {
  if (!Number.isInteger(seconds) || seconds <= 0 || seconds > MAX_TIMER_SECONDS) return null
  const name = label?.trim().slice(0, 60)
  return { id, ...(name ? { label: name } : {}), endsAt: now + seconds * 1000, durationSec: seconds, soundId }
}

export function remainingSeconds(timer: KitchenTimer, now = Date.now()): number {
  return Math.max(0, Math.ceil((timer.pausedRemainingMs ?? (timer.endsAt - now)) / 1000))
}

export function isRinging(timer: KitchenTimer, now = Date.now()): boolean {
  return timer.pausedRemainingMs === undefined && timer.endsAt <= now
}

export function pauseCountdown(timer: KitchenTimer, now = Date.now()): KitchenTimer {
  if (timer.pausedRemainingMs !== undefined || isRinging(timer, now)) return timer
  return { ...timer, pausedRemainingMs: timer.endsAt - now }
}

export function resumeCountdown(timer: KitchenTimer, now = Date.now()): KitchenTimer {
  if (timer.pausedRemainingMs === undefined) return timer
  const { pausedRemainingMs, ...running } = timer
  return { ...running, endsAt: now + pausedRemainingMs }
}

export function extendCountdown(timer: KitchenTimer, now = Date.now()): KitchenTimer {
  if (timer.durationSec + 60 > MAX_TIMER_SECONDS) return timer
  return {
    ...timer,
    durationSec: timer.durationSec + 60,
    endsAt: Math.max(timer.endsAt, now) + 60_000,
    ...(timer.pausedRemainingMs === undefined ? {} : { pausedRemainingMs: timer.pausedRemainingMs + 60_000 })
  }
}

/** Validate persisted data, including state written before sound and pause support. */
export function restoreCountdowns(raw: unknown, now = Date.now()): KitchenTimer[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const timers: KitchenTimer[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const { id, durationSec, endsAt, pausedRemainingMs } = item
    if (typeof id !== 'string' || !id || seen.has(id) ||
        !Number.isInteger(durationSec) || durationSec <= 0 || durationSec > MAX_TIMER_SECONDS ||
        typeof endsAt !== 'number' || !Number.isFinite(endsAt)) continue
    if (pausedRemainingMs !== undefined &&
        (typeof pausedRemainingMs !== 'number' || !Number.isFinite(pausedRemainingMs) ||
          pausedRemainingMs <= 0 || pausedRemainingMs > durationSec * 1000)) continue
    if (pausedRemainingMs === undefined && endsAt <= now - RING_GRACE_MS) continue
    seen.add(id)
    timers.push({
      id, durationSec, endsAt,
      ...(typeof item.label === 'string' && item.label.trim() ? { label: item.label.trim().slice(0, 60) } : {}),
      soundId: isTimerSoundId(item.soundId) ? item.soundId : 'gentle',
      ...(pausedRemainingMs === undefined ? {} : { pausedRemainingMs })
    })
  }
  return timers.sort((a, b) => {
    const aEnd = a.pausedRemainingMs === undefined ? a.endsAt : Infinity
    const bEnd = b.pausedRemainingMs === undefined ? b.endsAt : Infinity
    return aEnd - bEnd
  })
}
