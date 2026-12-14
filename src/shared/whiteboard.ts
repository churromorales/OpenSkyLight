import { z } from 'zod'

export const BOARD_WIDTH = 1600
export const BOARD_HEIGHT = 900
export const MAX_STROKES = 1000
export const MAX_STROKE_POINTS = 4096
export const MAX_BOARD_POINTS = 100_000

export const whiteboardStrokeSchema = z.object({
  tool: z.enum(['pen', 'eraser']),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  size: z.number().finite().min(1).max(80),
  points: z.array(z.object({
    x: z.number().finite().min(0).max(BOARD_WIDTH),
    y: z.number().finite().min(0).max(BOARD_HEIGHT)
  })).min(1).max(MAX_STROKE_POINTS)
})

export const whiteboardDocumentSchema = z.object({
  strokes: z.array(whiteboardStrokeSchema).max(MAX_STROKES)
}).refine(
  (document) => document.strokes.reduce((total, stroke) => total + stroke.points.length, 0) <= MAX_BOARD_POINTS,
  'Whiteboard is full — clear it to keep drawing'
)

export type WhiteboardStroke = z.infer<typeof whiteboardStrokeSchema>
export type WhiteboardDocument = z.infer<typeof whiteboardDocumentSchema>
export type BoardPoint = WhiteboardStroke['points'][number]

export interface WhiteboardHistory {
  past: WhiteboardStroke[][]
  present: WhiteboardStroke[]
  future: WhiteboardStroke[][]
}

export function emptyWhiteboardHistory(strokes: WhiteboardStroke[] = []): WhiteboardHistory {
  return { past: [], present: strokes, future: [] }
}

export function editWhiteboard(history: WhiteboardHistory, strokes: WhiteboardStroke[]): WhiteboardHistory {
  return { past: [...history.past, history.present].slice(-50), present: strokes, future: [] }
}

export function undoWhiteboard(history: WhiteboardHistory): WhiteboardHistory {
  if (history.past.length === 0) return history
  return {
    past: history.past.slice(0, -1),
    present: history.past[history.past.length - 1],
    future: [history.present, ...history.future]
  }
}

export function redoWhiteboard(history: WhiteboardHistory): WhiteboardHistory {
  if (history.future.length === 0) return history
  return {
    past: [...history.past, history.present],
    present: history.future[0],
    future: history.future.slice(1)
  }
}

export function boardFrame(width: number, height: number) {
  const scale = Math.min(width / BOARD_WIDTH, height / BOARD_HEIGHT)
  return { scale, left: (width - BOARD_WIDTH * scale) / 2, top: (height - BOARD_HEIGHT * scale) / 2 }
}

export function boardPoint(clientX: number, clientY: number, width: number, height: number): BoardPoint | null {
  const { scale, left, top } = boardFrame(width, height)
  if (scale <= 0) return null
  const point = { x: (clientX - left) / scale, y: (clientY - top) / scale }
  return point.x >= 0 && point.x <= BOARD_WIDTH && point.y >= 0 && point.y <= BOARD_HEIGHT ? point : null
}
