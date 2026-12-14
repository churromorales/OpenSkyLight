import { afterEach, describe, expect, it, vi } from 'vitest'
import { openDatabase, type DbHandle } from '../../src/main/db/client'
import { createSettingsService } from '../../src/main/services/settingsService'
import { createWhiteboardService } from '../../src/main/services/whiteboardService'
import {
  boardPoint,
  editWhiteboard,
  emptyWhiteboardHistory,
  redoWhiteboard,
  undoWhiteboard,
  whiteboardDocumentSchema,
  type WhiteboardStroke
} from '../../src/shared/whiteboard'

const stroke: WhiteboardStroke = {
  tool: 'pen',
  color: '#34302a',
  size: 6,
  points: [{ x: 100, y: 100 }, { x: 200, y: 200 }]
}

describe('whiteboard history', () => {
  it('undoes and redoes ink and clear, discarding redo after a new edit', () => {
    const drawn = editWhiteboard(emptyWhiteboardHistory(), [stroke])
    const cleared = editWhiteboard(drawn, [])
    expect(undoWhiteboard(cleared).present).toEqual([stroke])
    expect(redoWhiteboard(undoWhiteboard(cleared)).present).toEqual([])
    const branched = editWhiteboard(undoWhiteboard(cleared), [stroke, { ...stroke, tool: 'eraser' }])
    expect(redoWhiteboard(branched)).toBe(branched)
  })

  it('limits history while retaining the current drawing', () => {
    let history = emptyWhiteboardHistory()
    for (let index = 0; index < 100; index++) history = editWhiteboard(history, [stroke])
    expect(history.past.length).toBeLessThanOrEqual(50)
    expect(history.present).toEqual([stroke])
  })
})

describe('whiteboard coordinates', () => {
  it('fits a 16:9 board uniformly and ignores letterboxing', () => {
    expect(boardPoint(800, 450, 1600, 900)).toEqual({ x: 800, y: 450 })
    expect(boardPoint(400, 400, 800, 800)).toEqual({ x: 800, y: 450 })
    expect(boardPoint(400, 0, 800, 800)).toBeNull()
    expect(boardPoint(0, 0, 0, 0)).toBeNull()
  })
})

describe('whiteboard validation', () => {
  it('accepts pen and eraser strokes, including a single-point dot', () => {
    expect(whiteboardDocumentSchema.safeParse({ strokes: [stroke, { ...stroke, tool: 'eraser' }] }).success).toBe(true)
    expect(whiteboardDocumentSchema.safeParse({ strokes: [{ ...stroke, points: [stroke.points[0]] }] }).success).toBe(true)
  })

  it('rejects invalid colors, sizes, tools, nonfinite and out-of-bounds coordinates', () => {
    for (const patch of [
      { color: 'url(evil)' }, { size: -1 }, { size: 1000 }, { tool: 'unknown' },
      { points: [] }, { points: [{ x: NaN, y: 0 }] }, { points: [{ x: Infinity, y: 0 }] },
      { points: [{ x: -1, y: 0 }] }, { points: [{ x: 1601, y: 0 }] }
    ]) {
      expect(whiteboardDocumentSchema.safeParse({ strokes: [{ ...stroke, ...patch }] }).success).toBe(false)
    }
  })

  it('bounds stroke counts and the total number of points', () => {
    expect(whiteboardDocumentSchema.safeParse({ strokes: Array(1001).fill(stroke) }).success).toBe(false)
    const longStroke = { ...stroke, points: Array(4096).fill({ x: 0, y: 0 }) }
    expect(whiteboardDocumentSchema.safeParse({ strokes: Array(25).fill(longStroke) }).success).toBe(false)
  })
})

describe('whiteboard storage', () => {
  let handle: DbHandle | undefined
  afterEach(() => handle?.sqlite.close())

  it('starts empty, saves ink independently of settings, and reloads it', () => {
    handle = openDatabase(':memory:')
    const settings = createSettingsService(handle.db)
    const whiteboard = createWhiteboardService(settings)
    expect(whiteboard.get()).toEqual({ strokes: [] })
    whiteboard.save({ strokes: [stroke] })
    expect(createWhiteboardService(settings).get()).toEqual({ strokes: [stroke] })
    expect(settings.getAll()).not.toHaveProperty('whiteboard.drawing')
    settings.set({ whiteboardEnabled: true })
    settings.set({ whiteboardEnabled: false })
    expect(whiteboard.get().strokes).toEqual([stroke])
  })

  it('recovers from corrupt storage without exposing malformed ink', () => {
    handle = openDatabase(':memory:')
    const settings = createSettingsService(handle.db)
    settings.setRaw('whiteboard.drawing', 'broken')
    const whiteboard = createWhiteboardService(settings)
    expect(whiteboard.get()).toEqual({ strokes: [] })
    settings.setRaw('whiteboard.drawing', JSON.stringify({ strokes: [{ ...stroke, points: [] }] }))
    expect(whiteboard.get()).toEqual({ strokes: [] })
  })

  it('surfaces database read failures instead of loading an empty replacement drawing', () => {
    handle = openDatabase(':memory:')
    const settings = createSettingsService(handle.db)
    vi.spyOn(settings, 'getRaw').mockImplementation(() => { throw new Error('Database unavailable') })
    expect(() => createWhiteboardService(settings).get()).toThrow('Database unavailable')
  })
})
