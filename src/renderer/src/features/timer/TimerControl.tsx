import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { isRinging, MAX_TIMER_SECONDS, remainingSeconds, type KitchenTimer } from '@shared/countdown'
import { formatDuration } from '@shared/timer'
import { TIMER_SOUNDS, TIMER_SOUND_CREDITS } from '@shared/timerSounds'
import { OskInput } from '../../components/Osk'
import { XIcon } from '../../components/icons'
import { useTimers } from '../../stores/timerStore'
import { previewSound, startAlarm, stopPreview, unlockAudio } from '../../lib/alarm'
import { useTimerClock } from './useTimerClock'

function TimerIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M9 2h6m-3 0v3m6.2 1.8 1.5-1.5M12 9v4l2.5 1.5" />
      <circle cx="12" cy="14" r="8" />
    </svg>
  )
}

function Dial({ remaining, duration, paused, ringing, small = false }: {
  remaining: number; duration: number; paused?: boolean; ringing?: boolean; small?: boolean
}) {
  const fraction = Math.max(0, Math.min(1, remaining / Math.max(1, duration)))
  const color = ringing
    ? 'var(--color-ember)'
    : paused
      ? 'var(--color-ink-faint)'
      : fraction > 0.5
        ? 'var(--color-accent)'
        : fraction > 0.2
          ? 'var(--color-sun)'
          : 'var(--color-ember)'
  return (
    <div
      className={`timer-dial ${small ? 'timer-dial-small' : ''} ${ringing ? 'timer-dial-ringing' : ''}`}
      style={{ '--timer-fraction': fraction, '--timer-accent': color } as CSSProperties}
      aria-hidden="true"
    >
      <svg viewBox="0 0 240 240">
        <circle className="timer-dial-track" cx="120" cy="120" r="103" />
        <circle className="timer-dial-progress" cx="120" cy="120" r="103" pathLength="100"
          strokeDasharray={`${fraction * 100} 100`} transform="rotate(-90 120 120)" />
        {!small && Array.from({ length: 60 }, (_, index) => (
          <line key={index} x1="120" y1={index % 5 === 0 ? '32' : '36'} x2="120" y2="41"
            transform={`rotate(${index * 6} 120 120)`} className={index % 5 === 0 ? 'timer-tick-major' : 'timer-tick'} />
        ))}
      </svg>
      <div className="timer-dial-center">
        {small ? <TimerIcon size={19} /> : (
          <>
            <span className="timer-dial-symbol">{ringing ? '✦' : paused ? 'Ⅱ' : '◷'}</span>
            <span className="timer-dial-digits">{ringing ? 'Done!' : formatDuration(remaining)}</span>
            <span className="timer-dial-caption">{ringing ? 'You did it.' : paused ? 'On a little pause' : 'One moment at a time'}</span>
          </>
        )}
      </div>
    </div>
  )
}

function TimerCard({ timer, now }: { timer: KitchenTimer; now: number }) {
  const { cancel, pause, resume, extend } = useTimers()
  const paused = timer.pausedRemainingMs !== undefined
  const ringing = isRinging(timer, now)
  const name = timer.label ?? 'Timer'
  const sound = TIMER_SOUNDS.find((item) => item.id === timer.soundId)!
  return (
    <div className={`timer-running-card ${ringing ? 'timer-running-card-done' : ''}`} data-countdown={timer.id}>
      <div className="timer-running-info">
        <span className="timer-running-name">{name}</span>
        <span className="timer-running-time" data-remaining>{ringing ? 'Done!' : formatDuration(remainingSeconds(timer, now))}</span>
        <span className="timer-running-sound">{paused ? 'Paused · ' : ''}{sound.icon} {sound.name}</span>
      </div>
      <div className="timer-running-actions">
        {!ringing && <button type="button" className="timer-action" aria-label={`${paused ? 'Resume' : 'Pause'} ${name}`}
          onClick={() => { unlockAudio(); paused ? resume(timer.id) : pause(timer.id) }}>{paused ? '▶' : 'Ⅱ'}</button>}
        <button type="button" className="timer-action" aria-label={`Add a minute to ${name}`}
          disabled={timer.durationSec + 60 > MAX_TIMER_SECONDS} onClick={() => { unlockAudio(); extend(timer.id) }}>+1m</button>
        <button type="button" className="timer-action" aria-label={`Cancel ${name}`} onClick={() => cancel(timer.id)}><XIcon size={19} /></button>
      </div>
    </div>
  )
}

function TimerPanel({ onClose }: { onClose: () => void }) {
  const { timers, add, defaultSound, setDefaultSound, volume, setVolume } = useTimers()
  const now = useTimerClock()
  const [name, setName] = useState('')
  const [hours, setHours] = useState('0')
  const [minutes, setMinutes] = useState('5')
  const [seconds, setSeconds] = useState('0')
  const [previewing, setPreviewing] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const previewTimer = useRef<number | undefined>(undefined)
  const total = Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)
  const valid = [hours, minutes, seconds].every((value) => /^\d{0,2}$/.test(value)) &&
    Number(minutes) < 60 && Number(seconds) < 60 && total > 0 && total <= MAX_TIMER_SECONDS
  const ordered = [...timers].sort((a, b) =>
    (a.pausedRemainingMs === undefined ? a.endsAt : Infinity) - (b.pausedRemainingMs === undefined ? b.endsAt : Infinity))
  const featured = ordered[0]

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent): void => {
      if (document.querySelector('.timer-finished-notice')) return
      if (event.key === 'Escape') { event.preventDefault(); onClose() }
      if (event.key !== 'Tab' || !panelRef.current) return
      const focusable = [...panelRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')]
      const first = focusable[0]
      const last = focusable.at(-1)
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(previewTimer.current)
      stopPreview()
      if (previous?.isConnected) previous.focus()
    }
  }, [onClose])

  const preset = (value: number): void => { setHours('0'); setMinutes(String(value)); setSeconds('0') }
  const start = (): void => {
    if (!valid) return
    unlockAudio()
    add(total, name)
    setName('')
  }

  return (
    <div className="timer-panel-layer">
      <div className="timer-panel-backdrop" onClick={onClose} />
      <div className="timer-panel" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={panelRef}>
        <div className="timer-panel-heading">
          <div><h2 id={titleId}>Timers</h2><p>A little help for homework, dinner, and everything in between.</p></div>
          <button type="button" ref={closeRef} className="timer-close" aria-label="Close timers" onClick={onClose}><XIcon /></button>
        </div>
        <div className="timer-panel-body">
          <div className="timer-countdown-column">
            <Dial remaining={featured ? remainingSeconds(featured, now) : valid ? total : 0}
              duration={featured?.durationSec ?? (total || 300)} paused={featured?.pausedRemainingMs !== undefined}
              ringing={featured ? isRinging(featured, now) : false} />
            <p className="timer-featured-label">{featured ? featured.label ?? 'Your countdown' : 'Ready when you are'}</p>
            {ordered.length ? (
              <div className="timer-running-list">{ordered.map((timer) => <TimerCard key={timer.id} timer={timer} now={now} />)}</div>
            ) : <p className="timer-empty-hint">Pick a time and a sound. We’ll take it from here.</p>}
          </div>
          <div className="timer-setup-column">
            <h3>{timers.length ? 'Start another timer' : 'Set a timer'}</h3>
            <div className="timer-presets" aria-label="Timer presets">
              {[1, 5, 10, 15, 30].map((value) => (
                <button type="button" key={value} aria-label={`Set timer to ${value} minutes`}
                  aria-pressed={hours === '0' && Number(minutes) === value && Number(seconds) === 0}
                  onClick={() => preset(value)}>{value}<span>min</span></button>
              ))}
            </div>
            <div className="timer-duration-fields">
              {([
                ['Hours', hours, setHours], ['Minutes', minutes, setMinutes], ['Seconds', seconds, setSeconds]
              ] as const).map(([label, value, setter]) => (
                <label key={label}><span>{label}</span>
                  <OskInput label={label} inputMode="numeric" value={value}
                    onChange={(next) => { if (/^\d{0,2}$/.test(next)) setter(next) }} className="text-center" />
                </label>
              ))}
            </div>
            {!valid && <p className="timer-validation" role="status">Choose a time from 1 second to 24 hours. Minutes and seconds go up to 59.</p>}
            <OskInput label="Timer name" placeholder="Name it, if you like" value={name} onChange={(value) => setName(value.slice(0, 60))} />
            <button type="button" className="timer-start" disabled={!valid} onClick={start}><span aria-hidden="true">▶</span> Start timer</button>
            <div className="timer-sound-heading"><h3>{timers.length ? 'Next timer’s sound' : 'When time’s up'}</h3><span>{previewing ? 'Playing preview…' : 'Tap ▶ to listen'}</span></div>
            <div className="timer-sounds" role="group" aria-label="Alarm sounds">
              {TIMER_SOUNDS.map((sound) => (
                <div key={sound.id} className={`timer-sound ${defaultSound === sound.id ? 'timer-sound-selected' : ''}`}>
                  <button type="button" className="timer-sound-choice" aria-label={`Choose ${sound.name}`}
                    aria-pressed={defaultSound === sound.id} onClick={() => setDefaultSound(sound.id)}>
                    <span className="timer-sound-icon" aria-hidden="true">{sound.icon}</span><span>{sound.name}</span>
                    {defaultSound === sound.id && <span className="timer-sound-check" aria-hidden="true">✓</span>}
                  </button>
                  <button type="button" className="timer-sound-preview" aria-label={`Preview ${sound.name}`} title={sound.description}
                    onClick={() => {
                      previewSound(sound.id, volume)
                      setPreviewing(sound.id)
                      window.clearTimeout(previewTimer.current)
                      previewTimer.current = window.setTimeout(() => setPreviewing(null), sound.durationMs + 150)
                    }}>▶</button>
                </div>
              ))}
            </div>
            <label className="timer-volume"><span>Volume</span><input type="range" aria-label="Alarm volume" min="0" max="100" step="5"
              value={Math.round(volume * 100)} onChange={(event) => setVolume(Number(event.target.value) / 100)} />
              <span>{volume === 0 ? 'Muted' : `${Math.round(volume * 100)}%`}</span></label>
            <details className="timer-sound-credits">
              <summary>Sound credits</summary>
              <p>Real recordings, trimmed and volume-balanced.</p>
              {TIMER_SOUND_CREDITS.map((credit) => (
                <p key={credit.name}><a href={credit.source} target="_blank" rel="noreferrer">{credit.name} by {credit.artist}</a>
                  {' · '}<a href={credit.licenseUrl} target="_blank" rel="noreferrer">{credit.license}</a></p>
              ))}
            </details>
          </div>
        </div>
      </div>
    </div>
  )
}

export function TimerControl() {
  const timers = useTimers((state) => state.timers)
  const now = useTimerClock()
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const next = [...timers].sort((a, b) =>
    (a.pausedRemainingMs === undefined ? a.endsAt : Infinity) - (b.pausedRemainingMs === undefined ? b.endsAt : Infinity))[0]
  const ringing = timers.some((timer) => isRinging(timer, now))
  return (
    <>
      <button type="button" aria-label="Open timers" aria-expanded={open} aria-haspopup="dialog"
        className={`timer-header-button ${next ? 'timer-header-active' : ''} ${ringing ? 'timer-header-ringing' : ''}`}
        onClick={() => { unlockAudio(); setOpen(true) }}>
        {next ? <Dial small remaining={remainingSeconds(next, now)} duration={next.durationSec}
          paused={next.pausedRemainingMs !== undefined} ringing={ringing} /> : <TimerIcon size={27} />}
        <span>{ringing ? 'Time’s up!' : next ? formatDuration(remainingSeconds(next, now)) : 'Timer'}</span>
        {next?.pausedRemainingMs !== undefined && <span className="timer-header-pause">Ⅱ</span>}
        {timers.length > 1 && <span className="timer-header-count">+{timers.length - 1}</span>}
      </button>
      {open && createPortal(<TimerPanel onClose={close} />, document.body)}
    </>
  )
}

/** One alarm owner for the whole app; never tied to a tab or optional tile. */
export function TimerRuntime() {
  const { timers, volume, cancel, add } = useTimers()
  const now = useTimerClock()
  const stopRef = useRef<HTMLButtonElement>(null)
  const ringing = timers.filter((timer) => isRinging(timer, now)).sort((a, b) => a.endsAt - b.endsAt)
  const active = ringing[0]
  useEffect(() => {
    const unlock = (): void => unlockAudio()
    document.addEventListener('pointerdown', unlock, { once: true })
    return () => document.removeEventListener('pointerdown', unlock)
  }, [])
  useEffect(() => {
    if (!active) return
    stopPreview()
    return startAlarm(active.soundId, volume)
  }, [active?.id, active?.soundId, volume])
  useEffect(() => {
    if (!active) return
    const previous = document.activeElement as HTMLElement | null
    stopRef.current?.focus()
    return () => { if (previous?.isConnected) previous.focus() }
  }, [active?.id])
  if (!active) return null
  const sound = TIMER_SOUNDS.find((item) => item.id === active.soundId)!
  return createPortal(
    <div className="timer-finished-layer">
      <div className="timer-finished-notice" role="alertdialog" aria-modal="true" aria-label="Time’s up!"
        onKeyDown={(event) => {
          event.stopPropagation()
          if (event.key === 'Escape') { event.preventDefault(); cancel(active.id) }
          if (event.key === 'Tab') {
            const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('button')
            const first = buttons[0]
            const last = buttons[buttons.length - 1]
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
          }
        }}>
        <div className="timer-finished-burst" aria-hidden="true">{sound.icon}</div>
        <h2>Time’s up!</h2>
        <p>{active.label ?? 'Your timer is finished'}</p>
        <span className="timer-finished-detail">{sound.name}{ringing.length > 1 ? ` · ${ringing.length - 1} more finished` : ''}</span>
        <div className="timer-finished-actions">
          <button type="button" className="timer-secondary" onClick={() => {
            unlockAudio(); cancel(active.id); add(active.durationSec, active.label, active.soundId)
          }}>Run again</button>
          <button type="button" className="timer-start" ref={stopRef} onClick={() => cancel(active.id)}>Stop</button>
        </div>
      </div>
    </div>, document.body
  )
}
