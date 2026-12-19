import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { DateTime } from 'luxon'
import { CALENDAR_HOUR_HEIGHT, layoutDayEvents } from '@shared/calendarLayout'
import { eachDay, type DateRange } from '@shared/dates'
import { useSettings } from '../../api/hooks'
import { useUi, ZONE } from '../../stores/uiStore'
import { occurrenceColor } from '../../lib/colors'
import { useCalendarData } from './useCalendarData'
import { TimelineEvent } from './TimelineEvent'

const HOURS = Array.from({ length: 25 }, (_, hour) => hour)
const TIME_GUTTER = 64

interface TouchScrollGesture {
  pointerId: number
  startX: number
  startY: number
  moved: boolean
  mouse: boolean
  scrollTop: number
  axis: 'x' | 'y' | null
}

export function TimeGrid({ range, singleDay = false }: { range: DateRange; singleDay?: boolean }) {
  const { byDay, peopleById, calendarsById, isLoading } = useCalendarData(range)
  const { data: settings } = useSettings()
  const focusedDate = useUi((state) => state.focusedDate)
  const openCreate = useUi((state) => state.openCreate)
  const openEdit = useUi((state) => state.openEdit)
  const setFocusedDate = useUi((state) => state.setFocusedDate)
  const setView = useUi((state) => state.setView)
  const step = useUi((state) => state.step)
  const [now, setNow] = useState(() => DateTime.now().setZone(ZONE))
  const [hourHeight, setHourHeight] = useState(() => window.innerWidth >= 1600 ? 120 : CALENDAR_HOUR_HEIGHT)
  const scrollRef = useRef<HTMLDivElement>(null)
  const touchGesture = useRef<TouchScrollGesture | null>(null)
  const suppressClickUntil = useRef(0)
  const scrolledRange = useRef('')
  const days = useMemo(() => eachDay(range, ZONE), [range])
  const timeFormat = settings?.timeFormat ?? '12h'
  const gridTemplateColumns = `${TIME_GUTTER}px repeat(${days.length}, minmax(${singleDay ? 260 : 154}px, 1fr))`
  const minWidth = TIME_GUTTER + days.length * (singleDay ? 260 : 154)
  const signature = `${range.start}:${range.end}:${focusedDate}:${hourHeight}`
  const dayLayouts = days.map((day) => {
    const date = day.toISODate()!
    const occurrences = byDay.get(date) ?? []
    return { day, date, allDay: occurrences.filter((occurrence) => occurrence.allDay), timed: layoutDayEvents(occurrences, date, ZONE) }
  })

  useEffect(() => {
    const timer = setInterval(() => setNow(DateTime.now().setZone(ZONE)), 60_000)
    const resize = (): void => setHourHeight(window.innerWidth >= 1600 ? 120 : CALENDAR_HOUR_HEIGHT)
    window.addEventListener('resize', resize)
    return () => { clearInterval(timer); window.removeEventListener('resize', resize) }
  }, [])

  useEffect(() => {
    if (isLoading || scrolledRange.current === signature || !scrollRef.current) return
    const focused = layoutDayEvents(byDay.get(focusedDate) ?? [], focusedDate, ZONE)
    const other = days.flatMap((day) => layoutDayEvents(byDay.get(day.toISODate()!) ?? [], day.toISODate()!, ZONE))
    const anchor = focused[0]?.startMinute ?? (other.length ? Math.min(...other.map((entry) => entry.startMinute)) : 9 * 60)
    scrollRef.current.scrollTop = Math.max(0, anchor - 60) / 60 * hourHeight
    scrolledRange.current = signature
  }, [signature, isLoading, byDay, focusedDate, days, hourHeight])

  const startTouchScroll = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    touchGesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      mouse: event.pointerType === 'mouse',
      scrollTop: event.currentTarget.scrollTop,
      axis: null
    }
  }

  const moveTouchScroll = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const gesture = touchGesture.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    const deltaX = event.clientX - gesture.startX
    const deltaY = event.clientY - gesture.startY
    if (!gesture.moved && Math.hypot(deltaX, deltaY) < 8) return
    if (!gesture.axis) gesture.axis = Math.abs(deltaX) > Math.abs(deltaY) * 1.25 ? 'x' : 'y'
    gesture.moved = true
    if (gesture.mouse) {
      event.preventDefault()
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId)
      if (gesture.axis === 'y') event.currentTarget.scrollTop = gesture.scrollTop - deltaY
    }
  }

  const finishTouchScroll = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const gesture = touchGesture.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    const deltaX = event.clientX - gesture.startX
    const deltaY = event.clientY - gesture.startY
    const moved = gesture.moved || Math.hypot(deltaX, deltaY) >= 8
    if (event.type === 'pointerup' && gesture.axis !== 'y' && Math.abs(deltaX) >= 80 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
      step(deltaX < 0 ? 1 : -1)
    }
    if (moved) suppressClickUntil.current = performance.now() + 400
    touchGesture.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  return (
    <div className="calendar-frame">
      <div
        ref={scrollRef}
        className="calendar-scroll"
        role="region"
        aria-label={singleDay ? 'Daily calendar' : 'Weekly calendar'}
        data-time-grid
        onPointerDown={startTouchScroll}
        onPointerMove={moveTouchScroll}
        onPointerUp={finishTouchScroll}
        onPointerCancel={finishTouchScroll}
        onClickCapture={(event) => {
          if (performance.now() >= suppressClickUntil.current) return
          suppressClickUntil.current = 0
          event.preventDefault()
          event.stopPropagation()
        }}
      >
        <div style={{ minWidth }}>
          <div className="calendar-sticky-heading">
            <div className="grid" style={{ gridTemplateColumns }}>
              <div className="calendar-day-heading flex items-center justify-center text-xs font-bold text-ink-soft">{timeFormat === '24h' ? '24h' : 'Time'}</div>
              {dayLayouts.map(({ day, date }) => (
                <button key={date} type="button" aria-label={`View ${day.toFormat('cccc, LLLL d')}`} onClick={() => { setFocusedDate(date); setView('day') }} className={`calendar-day-heading ${date === now.toISODate() ? 'calendar-today-heading' : ''}`}>
                  <span className="text-base font-bold">{day.toFormat(singleDay ? 'cccc' : 'ccc')}</span>
                  <span className={`calendar-day-number ${date === now.toISODate() ? 'calendar-today-number' : ''}`}>{day.day}</span>
                </button>
              ))}
            </div>
            <div className="calendar-all-day grid" style={{ gridTemplateColumns }}>
              <div className="flex items-center justify-center px-1 text-[11px] font-semibold text-ink-soft">All day</div>
              {dayLayouts.map(({ date, allDay }) => (
                <div key={date} className="calendar-all-day-cell">
                  {allDay.map((occurrence) => (
                    <TimelineEvent key={occurrence.key} occurrence={occurrence} color={occurrenceColor(occurrence, peopleById, calendarsById)} people={peopleById} timeFormat={timeFormat} allDay onClick={() => openEdit(occurrence)} />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="grid" style={{ gridTemplateColumns }}>
            <div className="calendar-hours" style={{ height: 24 * hourHeight + 80 }}>
              {HOURS.map((hour) => (
                <span key={hour} className="calendar-hour-label" style={{ top: hour * hourHeight }}>
                  {hour === 24 ? '' : timeFormat === '24h' ? `${String(hour).padStart(2, '0')}:00` : DateTime.fromObject({ hour }).toFormat('h a')}
                </span>
              ))}
            </div>
            {dayLayouts.map(({ date, timed }) => (
              <div
                key={date}
                className={`calendar-time-column ${date === now.toISODate() ? 'calendar-today-column' : ''}`}
                data-calendar-day={date}
                style={{ height: 24 * hourHeight + 80, backgroundSize: `100% ${hourHeight}px` }}
                onClick={(event) => {
                  if ((event.target as HTMLElement).closest('button')) return
                  const bounds = event.currentTarget.getBoundingClientRect()
                  const minute = Math.min(1425, Math.max(0, Math.floor((event.clientY - bounds.top) / hourHeight * 4) * 15))
                  openCreate(date, minute)
                }}
              >
                {timed.map((entry) => {
                  const height = (entry.visualEndMinute - entry.startMinute) / 60 * hourHeight
                  return (
                    <TimelineEvent
                      key={entry.occurrence.key}
                      occurrence={entry.occurrence}
                      color={occurrenceColor(entry.occurrence, peopleById, calendarsById)}
                      people={peopleById}
                      timeFormat={timeFormat}
                      onClick={() => openEdit(entry.occurrence)}
                      short={height < 90}
                      compact={entry.columns > 1}
                      style={{
                        position: 'absolute',
                        top: entry.startMinute / 60 * hourHeight + 2,
                        height: height - 4,
                        left: `calc(${entry.column / entry.columns * 100}% + 3px)`,
                        width: `calc(${100 / entry.columns}% - 6px)`
                      }}
                    />
                  )
                })}
                {date === now.toISODate() && (
                  <div className="calendar-now-line" style={{ top: (now.hour * 60 + now.minute) / 60 * hourHeight }}><span /></div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
