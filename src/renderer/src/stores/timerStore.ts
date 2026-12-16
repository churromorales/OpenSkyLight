import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { uuidv7 } from '@shared/uuid'
import {
  createCountdown, extendCountdown, pauseCountdown, restoreCountdowns, resumeCountdown,
  type KitchenTimer
} from '@shared/countdown'
import { isTimerSoundId, type TimerSoundId } from '@shared/timerSounds'

interface TimerState {
  timers: KitchenTimer[]
  defaultSound: TimerSoundId
  volume: number
  add(seconds: number, label?: string, soundId?: TimerSoundId): void
  cancel(id: string): void
  pause(id: string): void
  resume(id: string): void
  extend(id: string): void
  setDefaultSound(soundId: TimerSoundId): void
  setVolume(volume: number): void
}

export const useTimers = create<TimerState>()(
  persist(
    (set) => ({
      timers: [],
      defaultSound: 'gentle',
      volume: 0.6,
      add: (seconds, label, soundId) => set((s) => {
        const timer = createCountdown(uuidv7(), seconds, label, soundId ?? s.defaultSound)
        return timer ? { timers: [...s.timers, timer] } : {}
      }),
      cancel: (id) => set((s) => ({ timers: s.timers.filter((t) => t.id !== id) })),
      pause: (id) => set((s) => ({ timers: s.timers.map((t) => t.id === id ? pauseCountdown(t) : t) })),
      resume: (id) => set((s) => ({ timers: s.timers.map((t) => t.id === id ? resumeCountdown(t) : t) })),
      extend: (id) => set((s) => ({ timers: s.timers.map((t) => t.id === id ? extendCountdown(t) : t) })),
      setDefaultSound: (defaultSound) => set({ defaultSound }),
      setVolume: (volume) => set({ volume: Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 0.6 })
    }),
    {
      name: 'osl-timers',
      merge: (persisted, current) => {
        const saved = persisted && typeof persisted === 'object' ? persisted as Record<string, unknown> : {}
        return {
          ...current,
          timers: restoreCountdowns(saved.timers),
          defaultSound: isTimerSoundId(saved.defaultSound) ? saved.defaultSound : 'gentle',
          volume: typeof saved.volume === 'number' && Number.isFinite(saved.volume)
            ? Math.max(0, Math.min(1, saved.volume)) : 0.6
        }
      }
    }
  )
)
