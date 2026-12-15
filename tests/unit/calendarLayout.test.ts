import { describe, expect, it } from 'vitest'
import { DateTime } from 'luxon'
import type { OccurrenceDto } from '../../src/shared/types'
import { layoutDayEvents, pastelColor, localMinuteInstant } from '../../src/shared/calendarLayout'

function event(key: string, start: string, end: string): OccurrenceDto {
  return {
    key, eventId: key, masterId: key, calendarId: 'calendar', title: key,
    start, end, occurrenceStart: start, allDay: false, isRecurring: false,
    readOnly: false, personIds: [], location: null
  }
}

describe('calendar timeline geometry', () => {
  it('uses local start and end times, preserving real event duration', () => {
    const [placed] = layoutDayEvents([event('School', '2026-12-14T23:00:00Z', '2026-12-15T00:30:00Z')], '2026-12-14', 'America/Los_Angeles')
    expect(placed.startMinute).toBe(15 * 60)
    expect(placed.endMinute).toBe(16 * 60 + 30)
    expect(placed.column).toBe(0)
    expect(placed.columns).toBe(1)
  })

  it('separates overlaps and reuses columns for subsequent events', () => {
    const placed = layoutDayEvents([
      event('A', '2026-12-14T09:00:00Z', '2026-12-14T10:00:00Z'),
      event('B', '2026-12-14T09:30:00Z', '2026-12-14T11:00:00Z'),
      event('C', '2026-12-14T10:00:00Z', '2026-12-14T10:45:00Z'),
      event('D', '2026-12-14T12:00:00Z', '2026-12-14T13:00:00Z')
    ], '2026-12-14', 'UTC')
    expect(placed.map((entry) => entry.columns)).toEqual([2, 2, 2, 1])
    expect(placed[0].column).not.toBe(placed[1].column)
    expect(placed[2].column).toBe(placed[0].column)
  })

  it('avoids visual collisions between short but adjacent events', () => {
    const placed = layoutDayEvents([
      event('A', '2026-12-14T09:00:00Z', '2026-12-14T09:05:00Z'),
      event('B', '2026-12-14T09:15:00Z', '2026-12-14T09:20:00Z')
    ], '2026-12-14', 'UTC')
    expect(placed[0].columns).toBe(2)
    expect(placed[1].column).not.toBe(placed[0].column)
  })

  it('clips overnight events into the correct days and excludes midnight-ending events from the next day', () => {
    const overnight = event('Trip', '2026-12-14T23:00:00Z', '2026-12-15T01:30:00Z')
    const first = layoutDayEvents([overnight], '2026-12-14', 'UTC')[0]
    const second = layoutDayEvents([overnight], '2026-12-15', 'UTC')[0]
    expect(first.startMinute).toBe(1380)
    expect(first.endMinute).toBe(1440)
    expect(first.continuesAfter).toBe(true)
    expect(second.startMinute).toBe(0)
    expect(second.endMinute).toBe(90)
    expect(second.continuesBefore).toBe(true)
    expect(layoutDayEvents([event('Ends', '2026-12-14T23:00:00Z', '2026-12-15T00:00:00Z')], '2026-12-15', 'UTC')).toEqual([])
  })

  it('keeps wall-clock positions and creation times correct across daylight saving changes', () => {
    for (const date of ['2026-03-08', '2026-11-01']) {
      const start = localMinuteInstant(date, 9 * 60, 'America/Los_Angeles')
      expect(DateTime.fromISO(start).setZone('America/Los_Angeles').hour).toBe(9)
      const end = localMinuteInstant(date, 10 * 60, 'America/Los_Angeles')
      const [placed] = layoutDayEvents([event('DST', start, end)], date, 'America/Los_Angeles')
      expect(placed.startMinute).toBe(540)
      expect(placed.endMinute).toBe(600)
    }
  })

  it('keeps all-day events out of the timed grid', () => {
    expect(layoutDayEvents([{ ...event('Holiday', '2026-12-14T00:00:00Z', '2026-12-15T00:00:00Z'), allDay: true }], '2026-12-14', 'UTC')).toEqual([])
  })
})

describe('pastel calendar colors', () => {
  it('produces light event fills and safely handles legacy invalid colors', () => {
    expect(pastelColor('#000000')).toMatch(/^#[a-f0-9]{6}$/)
    expect(parseInt(pastelColor('#000000').slice(1, 3), 16)).toBeGreaterThan(170)
    expect(pastelColor('invalid')).toMatch(/^#[a-f0-9]{6}$/)
  })
})
