import { DateTime } from 'luxon'
import { ZONE } from '../../stores/uiStore'
import { useViewRange } from './useCalendarData'
import { TimeGrid } from './TimeGrid'

export function WeekView() {
  const range = useViewRange()
  return <TimeGrid range={range} />
}

export function dayLabel(dateIso: string): string {
  return DateTime.fromISO(dateIso, { zone: ZONE }).toFormat('cccc, LLLL d')
}
