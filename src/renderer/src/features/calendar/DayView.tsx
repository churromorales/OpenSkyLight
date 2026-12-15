import { useViewRange } from './useCalendarData'
import { TimeGrid } from './TimeGrid'

export function DayView() {
  const range = useViewRange()
  return <TimeGrid range={range} singleDay />
}
