import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  boardPoint,
  MAX_STROKE_POINTS,
  type WhiteboardStroke
} from '@shared/whiteboard'
import { BigButton, Dialog } from '../../components/ui'
import { paintWhiteboard } from './drawing'
import { useWhiteboard } from './whiteboardStore'

const COLORS = [
  { label: 'Black', value: '#34302a' },
  { label: 'Red', value: '#dc2626' },
  { label: 'Orange', value: '#ea580c' },
  { label: 'Yellow', value: '#ca8a04' },
  { label: 'Green', value: '#16803c' },
  { label: 'Blue', value: '#2563eb' },
  { label: 'Purple', value: '#7c3aed' },
  { label: 'Pink', value: '#db2777' }
]
const SIZES = [
  { label: 'Small', value: 6 },
  { label: 'Medium', value: 10 },
  { label: 'Large', value: 18 }
]
const CONTROL = 'pressable min-h-12 min-w-12 rounded-xl px-3 text-base font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40'

export function Whiteboard({ readOnly = false }: { readOnly?: boolean }) {
  const { history, loaded, loading, saving, error, load, undo, redo, retry } = useWhiteboard()
  const [color, setColor] = useState(COLORS[0].value)
  const [size, setSize] = useState(10)
  const [tool, setTool] = useState<WhiteboardStroke['tool']>('pen')
  const [expanded, setExpanded] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const activeRef = useRef<{ pointerId: number; stroke: WhiteboardStroke } | null>(null)
  const frameRef = useRef<number | null>(null)
  const disabled = readOnly || !loaded

  const schedulePaint = useCallback(() => {
    if (frameRef.current !== null) return
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null
      if (canvasRef.current) {
        paintWhiteboard(canvasRef.current, useWhiteboard.getState().history.present, activeRef.current?.stroke ?? null)
      }
    })
  }, [])

  useEffect(() => { void load() }, [load])
  useEffect(schedulePaint, [history, schedulePaint])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const observer = new ResizeObserver(schedulePaint)
    observer.observe(canvas)
    window.addEventListener('resize', schedulePaint)
    schedulePaint()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', schedulePaint)
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
      frameRef.current = null
      const active = activeRef.current
      activeRef.current = null
      if (active) {
        const state = useWhiteboard.getState()
        state.commit([...state.history.present, active.stroke])
      }
    }
  }, [schedulePaint])

  useEffect(() => {
    if (!expanded) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !confirmClear) setExpanded(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [expanded, confirmClear])

  const pointFor = (event: PointerEvent<HTMLCanvasElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    return boardPoint(event.clientX - bounds.left, event.clientY - bounds.top, bounds.width, bounds.height)
  }

  const start = (event: PointerEvent<HTMLCanvasElement>): void => {
    if (disabled || activeRef.current || event.button !== 0) return
    const point = pointFor(event)
    if (!point) return
    event.preventDefault()
    activeRef.current = {
      pointerId: event.pointerId,
      stroke: { tool, color, size: tool === 'eraser' ? size * 4 : size, points: [point] }
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    schedulePaint()
  }

  const move = (event: PointerEvent<HTMLCanvasElement>): void => {
    const active = activeRef.current
    if (!active || active.pointerId !== event.pointerId) return
    event.preventDefault()
    const point = pointFor(event)
    if (!point) return
    const last = active.stroke.points[active.stroke.points.length - 1]
    if (Math.hypot(point.x - last.x, point.y - last.y) < 1) return
    if (active.stroke.points.length === MAX_STROKE_POINTS) {
      const state = useWhiteboard.getState()
      state.commit([...state.history.present, active.stroke])
      active.stroke = { ...active.stroke, points: [last] }
    }
    active.stroke.points.push(point)
    schedulePaint()
  }

  const finish = (event: PointerEvent<HTMLCanvasElement>): void => {
    const active = activeRef.current
    if (!active || active.pointerId !== event.pointerId) return
    if (event.type === 'pointerup') move(event)
    activeRef.current = null
    const state = useWhiteboard.getState()
    state.commit([...state.history.present, active.stroke])
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    schedulePaint()
  }

  return (
    <section
      aria-label="Whiteboard"
      className={expanded
        ? 'fixed inset-0 z-40 flex flex-col gap-3 bg-paper p-4'
        : 'flex h-full min-h-0 flex-col gap-3 pb-16'}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 className="font-display text-2xl font-semibold">Whiteboard</h2>
          <span role="status" className={`text-sm font-semibold ${error ? 'text-ember-deep' : 'text-ink-soft'}`}>
            {error ?? (loading || !loaded ? 'Loading drawing…' : saving ? 'Saving…' : 'Saved on this device')}
          </span>
          {error && (
            <button type="button" onClick={retry} className={`${CONTROL} bg-paper-deep`} disabled={loading || saving}>
              Retry
            </button>
          )}
        </div>
        <button
          type="button"
          aria-label={expanded ? 'Collapse whiteboard' : 'Expand whiteboard'}
          aria-expanded={expanded}
          disabled={readOnly}
          onClick={() => setExpanded(!expanded)}
          className={`${CONTROL} bg-card shadow-card`}
        >
          {expanded ? '↙ Collapse' : '↗ Expand'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-card bg-card p-3 shadow-card">
        <div role="group" aria-label="Ink colors" className="flex flex-wrap gap-1">
          {COLORS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-label={option.label}
              aria-pressed={color === option.value && tool === 'pen'}
              disabled={disabled}
              onClick={() => { setColor(option.value); setTool('pen') }}
              className={`${CONTROL} flex items-center justify-center px-0 ${color === option.value && tool === 'pen' ? 'bg-paper-deep ring-2 ring-accent' : ''}`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full text-xl text-white" style={{ backgroundColor: option.value }}>
                {color === option.value && tool === 'pen' ? '✓' : ''}
              </span>
            </button>
          ))}
        </div>
        <div role="group" aria-label="Stroke size" className="flex gap-1 rounded-xl bg-paper-deep p-1">
          {SIZES.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={size === option.value}
              disabled={disabled}
              onClick={() => setSize(option.value)}
              className={`${CONTROL} ${size === option.value ? 'bg-card shadow-card' : 'text-ink-soft'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Drawing tools" className="flex gap-1">
          {(['pen', 'eraser'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={tool === option}
              disabled={disabled}
              onClick={() => setTool(option)}
              className={`${CONTROL} ${tool === option ? 'bg-accent text-white' : 'bg-paper-deep text-ink-soft'}`}
            >
              {option === 'pen' ? 'Pen' : 'Eraser'}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Edit drawing" className="flex flex-wrap gap-1">
          <button type="button" disabled={disabled || !history.past.length} onClick={undo} className={`${CONTROL} bg-paper-deep`}>
            Undo
          </button>
          <button type="button" disabled={disabled || !history.future.length} onClick={redo} className={`${CONTROL} bg-paper-deep`}>
            Redo
          </button>
          <button
            type="button"
            disabled={disabled || !history.present.length}
            onClick={() => setConfirmClear(true)}
            className={`${CONTROL} text-ember-deep`}
          >
            Clear
          </button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-card border border-line bg-white shadow-card">
        <canvas
          ref={canvasRef}
          aria-label="Whiteboard drawing surface"
          aria-describedby="whiteboard-help"
          aria-disabled={disabled}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
          onContextMenu={(event) => event.preventDefault()}
          className={`absolute inset-0 h-full w-full ${disabled ? 'cursor-default' : 'cursor-crosshair'}`}
          style={{ touchAction: 'none' }}
        >
          Draw with your finger, stylus, or mouse.
        </canvas>
        {loaded && history.present.length === 0 && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center text-center text-xl font-semibold text-stone-400">
            Pick a color and make your mark
          </div>
        )}
        {readOnly && (
          <div className="absolute inset-0 flex items-center justify-center bg-paper/90 p-6 text-center text-lg font-bold">
            Tap Done to draw. Turn Whiteboard off to restore your dashboard.
          </div>
        )}
      </div>
      <p id="whiteboard-help" className="text-center text-sm font-semibold text-ink-soft">
        Draw with your finger, stylus, or mouse. Your drawing stays here when you leave.
      </p>

      <Dialog open={confirmClear} onClose={() => setConfirmClear(false)} title="Clear this whiteboard?">
        <p className="mb-6 text-lg text-ink-soft">All ink will be removed. You can bring it back with Undo.</p>
        <div className="flex flex-wrap justify-end gap-3">
          <BigButton variant="ghost" onClick={() => setConfirmClear(false)}>Keep drawing</BigButton>
          <BigButton variant="danger" onClick={() => {
            useWhiteboard.getState().commit([])
            setConfirmClear(false)
          }}>
            Clear whiteboard
          </BigButton>
        </div>
      </Dialog>
    </section>
  )
}
