import { useEffect, useState } from 'react'
import { useTimers } from '../../stores/timerStore'

/** Absolute deadlines avoid drift, including after sleep or a hidden window. */
export function useTimerClock(): number {
  const running = useTimers((state) => state.timers.some((timer) => timer.pausedRemainingMs === undefined))
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = (): void => setNow(Date.now())
    tick()
    if (!running) return
    const interval = window.setInterval(tick, 250)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', tick)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [running])
  return now
}
