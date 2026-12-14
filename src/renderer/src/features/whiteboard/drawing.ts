import { BOARD_HEIGHT, BOARD_WIDTH, boardFrame, type WhiteboardStroke } from '@shared/whiteboard'

export function paintWhiteboard(
  canvas: HTMLCanvasElement,
  strokes: WhiteboardStroke[],
  active: WhiteboardStroke | null
): void {
  const context = canvas.getContext('2d')
  if (!context) return
  const { width, height } = canvas.getBoundingClientRect()
  const ratio = window.devicePixelRatio || 1
  const pixelWidth = Math.round(width * ratio)
  const pixelHeight = Math.round(height * ratio)
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth
    canvas.height = pixelHeight
  }
  context.resetTransform()
  context.clearRect(0, 0, canvas.width, canvas.height)
  const { scale, left, top } = boardFrame(width, height)
  if (scale <= 0) return
  canvas.style.background = `linear-gradient(white, white) center / ${BOARD_WIDTH * scale}px ${BOARD_HEIGHT * scale}px no-repeat, var(--color-paper-deep)`
  context.setTransform(scale * ratio, 0, 0, scale * ratio, left * ratio, top * ratio)
  context.save()
  context.beginPath()
  context.rect(0, 0, BOARD_WIDTH, BOARD_HEIGHT)
  context.clip()
  for (const stroke of active ? [...strokes, active] : strokes) {
    context.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over'
    context.strokeStyle = stroke.color
    context.fillStyle = stroke.color
    context.lineWidth = stroke.size
    context.lineCap = 'round'
    context.lineJoin = 'round'
    const first = stroke.points[0]
    context.beginPath()
    if (stroke.points.length === 1) {
      context.arc(first.x, first.y, stroke.size / 2, 0, Math.PI * 2)
      context.fill()
    } else {
      context.moveTo(first.x, first.y)
      for (const point of stroke.points.slice(1)) context.lineTo(point.x, point.y)
      context.stroke()
    }
  }
  context.restore()
}
