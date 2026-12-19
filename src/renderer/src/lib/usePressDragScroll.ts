import { useRef, type PointerEvent } from 'react'

/** macOS touch panels may emit mouse events; native touch panning stays enabled. */
export function usePressDragScroll() {
  const gesture = useRef<{ id: number; y: number; top: number; moved: boolean } | null>(null)
  const suppressClickUntil = useRef(0)
  const finish = (event: PointerEvent<HTMLElement>): void => {
    if (gesture.current?.id !== event.pointerId) return
    if (gesture.current.moved) suppressClickUntil.current = performance.now() + 400
    gesture.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>): void => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary) return
      gesture.current = { id: event.pointerId, y: event.clientY, top: event.currentTarget.scrollTop, moved: false }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>): void => {
      const current = gesture.current
      if (!current || current.id !== event.pointerId) return
      const delta = event.clientY - current.y
      if (!current.moved && Math.abs(delta) < 8) return
      current.moved = true
      event.preventDefault()
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId)
      event.currentTarget.scrollTop = current.top - delta
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: () => { gesture.current = null },
    onClickCapture: (event: React.MouseEvent<HTMLElement>): void => {
      if (performance.now() >= suppressClickUntil.current) return
      event.preventDefault()
      event.stopPropagation()
      suppressClickUntil.current = 0
    }
  }
}
