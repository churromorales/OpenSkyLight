import { DateTime } from 'luxon'
import type { OccurrenceDto } from './types'
import { PERSON_COLORS } from './types'

export const CALENDAR_HOUR_HEIGHT = 96
export const MIN_EVENT_HEIGHT = 64

export interface PlacedEvent {
  occurrence: OccurrenceDto
  startMinute: number
  endMinute: number
  visualEndMinute: number
  continuesBefore: boolean
  continuesAfter: boolean
  column: number
  columns: number
}

export function localMinuteInstant(date: string, minute: number, zone: string): string {
  const day = DateTime.fromISO(date, { zone }).plus({ days: Math.floor(minute / 1440) })
  const clock = minute % 1440
  const instant = day.set({ hour: Math.floor(clock / 60), minute: clock % 60, second: 0, millisecond: 0 }).toUTC().toISO()
  if (!instant) throw new Error('Invalid calendar time')
  return instant
}

export function pastelColor(color: string): string {
  const valid = /^#[0-9a-f]{6}$/i.test(color) ? color : '#6387a7'
  if ((PERSON_COLORS as readonly string[]).includes(valid.toUpperCase())) return valid.toUpperCase()
  const channels = [1, 3, 5].map((offset) => Math.round(parseInt(valid.slice(offset, offset + 2), 16) * 0.26 + 246 * 0.74))
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

export function layoutDayEvents(occurrences: OccurrenceDto[], date: string, zone: string): PlacedEvent[] {
  const day = DateTime.fromISO(date, { zone }).startOf('day')
  const nextDay = day.plus({ days: 1 })
  const placed: PlacedEvent[] = []
  for (const occurrence of occurrences) {
    if (occurrence.allDay) continue
    const start = DateTime.fromISO(occurrence.start).setZone(zone)
    const end = DateTime.fromISO(occurrence.end).setZone(zone)
    if (!start.isValid || !end.isValid || start >= nextDay || end <= day) continue
    const startMinute = start < day ? 0 : start.hour * 60 + start.minute
    const endMinute = end >= nextDay ? 1440 : end.hour * 60 + end.minute
    placed.push({
      occurrence, startMinute, endMinute,
      visualEndMinute: Math.max(endMinute, startMinute + MIN_EVENT_HEIGHT / CALENDAR_HOUR_HEIGHT * 60),
      continuesBefore: start < day, continuesAfter: end > nextDay, column: 0, columns: 1
    })
  }
  placed.sort((first, second) => first.startMinute - second.startMinute || second.endMinute - first.endMinute || first.occurrence.key.localeCompare(second.occurrence.key))
  let group: PlacedEvent[] = []
  let groupEnd = -1
  const finishGroup = (): void => {
    const laneEnds: number[] = []
    for (const entry of group) {
      let column = laneEnds.findIndex((end) => end <= entry.startMinute)
      if (column < 0) column = laneEnds.length
      laneEnds[column] = entry.visualEndMinute
      entry.column = column
    }
    for (const entry of group) entry.columns = laneEnds.length
    group = []
  }
  for (const entry of placed) {
    if (entry.startMinute >= groupEnd) finishGroup()
    group.push(entry)
    groupEnd = Math.max(group.length === 1 ? -1 : groupEnd, entry.visualEndMinute)
  }
  finishGroup()
  return placed
}
