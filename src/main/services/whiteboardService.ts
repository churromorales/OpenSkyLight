import { whiteboardDocumentSchema, type WhiteboardDocument } from '@shared/whiteboard'
import type { SettingsService } from './settingsService'

const DRAWING_KEY = 'whiteboard.drawing'

export function createWhiteboardService(settings: SettingsService) {
  function get(): WhiteboardDocument {
    const stored = settings.getRaw(DRAWING_KEY)
    if (stored === null) return { strokes: [] }
    try {
      const parsed = whiteboardDocumentSchema.safeParse(JSON.parse(stored))
      return parsed.success ? parsed.data : { strokes: [] }
    } catch {
      return { strokes: [] }
    }
  }

  function save(document: WhiteboardDocument): void {
    const validated = whiteboardDocumentSchema.parse(document)
    settings.setRaw(DRAWING_KEY, JSON.stringify(validated))
  }

  return { get, save }
}

export type WhiteboardService = ReturnType<typeof createWhiteboardService>
