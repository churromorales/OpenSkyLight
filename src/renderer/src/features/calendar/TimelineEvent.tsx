import type { CSSProperties } from 'react'
import { DateTime } from 'luxon'
import type { OccurrenceDto, PersonDto } from '@shared/types'
import { pastelColor } from '@shared/calendarLayout'
import { AvatarFace } from '../../components/AvatarFace'
import { RepeatIcon } from '../../components/icons'
import { ZONE } from '../../stores/uiStore'

export function calendarEventFill(occurrence: OccurrenceDto, color: string, people: Map<string, PersonDto>): string {
  const colors = occurrence.personIds.map((personId) => people.get(personId)?.color).filter((value): value is string => value !== undefined)
  if (colors.length < 2) return pastelColor(colors[0] ?? color)
  return `repeating-linear-gradient(135deg, ${colors.map((value, index) => `${pastelColor(value)} ${index * 22}px ${(index + 1) * 22}px`).join(', ')})`
}

export function TimelineEvent({
  occurrence, color, people, timeFormat, onClick, style, allDay = false, short = false, compact = false
}: {
  occurrence: OccurrenceDto
  color: string
  people: Map<string, PersonDto>
  timeFormat: '12h' | '24h'
  onClick: () => void
  style?: CSSProperties
  allDay?: boolean
  short?: boolean
  compact?: boolean
}) {
  const start = DateTime.fromISO(occurrence.start).setZone(ZONE)
  const end = DateTime.fromISO(occurrence.end).setZone(ZONE)
  const startClock = start.toFormat(start.minute ? 'h:mm' : 'h')
  const endClock = end.toFormat(end.minute ? 'h:mm' : 'h')
  const time = timeFormat === '24h'
    ? `${start.toFormat('HH:mm')}–${end.toFormat('HH:mm')}`
    : `${startClock}${start.toFormat('a') === end.toFormat('a') ? '' : ` ${start.toFormat('a')}`}–${endClock} ${end.toFormat('a')}`
  const assigned = occurrence.personIds.map((personId) => people.get(personId)).filter((person): person is PersonDto => person !== undefined)
  return (
    <button
      type="button"
      data-calendar-event={occurrence.eventId}
      data-short-event={short ? 'true' : undefined}
      data-overlapping-event={compact ? 'true' : undefined}
      aria-label={`${occurrence.title}${allDay ? ', all day' : `, ${time}`}`}
      title={`${occurrence.title}${allDay ? ' · All day' : ` · ${time}`}${assigned.length ? ` · ${assigned.map((person) => person.name).join(', ')}` : ''}`}
      onClick={(event) => { event.stopPropagation(); onClick() }}
      className={`calendar-event ${allDay ? 'calendar-event-all-day' : 'calendar-event-timed'}`}
      style={{ ...style, background: calendarEventFill(occurrence, color, people), borderLeftColor: color }}
    >
      <span className={`font-extrabold ${short ? 'line-clamp-2 text-[14px] leading-[17px]' : 'line-clamp-3 text-[16px] leading-5'}`} style={{ overflowWrap: 'anywhere' }}>
        {occurrence.title}
      </span>
      {!allDay && <span className="mt-0.5 block text-[12px] leading-4 font-semibold">{time}</span>}
      {!short && !compact && (
        <span className="calendar-event-meta flex items-center justify-end gap-1">
          {occurrence.isRecurring && <RepeatIcon size={12} className="mr-auto opacity-65" />}
          {assigned.slice(0, 3).map((person) => (
            <span key={person.id} className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full text-[9px] ring-1 ring-white/80" style={{ backgroundColor: person.color }}>
              <AvatarFace person={person} />
            </span>
          ))}
          {assigned.length > 3 && <span className="text-[10px] font-bold">+{assigned.length - 3}</span>}
        </span>
      )}
    </button>
  )
}
