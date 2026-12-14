import { create } from 'zustand'
import {
  editWhiteboard,
  emptyWhiteboardHistory,
  redoWhiteboard,
  undoWhiteboard,
  whiteboardDocumentSchema,
  type WhiteboardDocument,
  type WhiteboardHistory,
  type WhiteboardStroke
} from '@shared/whiteboard'

interface WhiteboardTransport {
  load(): Promise<WhiteboardDocument>
  save(document: WhiteboardDocument): Promise<void>
}

export interface WhiteboardState {
  history: WhiteboardHistory
  loaded: boolean
  loading: boolean
  saving: boolean
  error: string | null
  load(): Promise<void>
  commit(strokes: WhiteboardStroke[]): void
  undo(): void
  redo(): void
  retry(): void
}

export function createWhiteboardStore(transport: WhiteboardTransport) {
  let pending: WhiteboardDocument | null = null
  let writing = false

  return create<WhiteboardState>((set, get) => {
    const flush = async (): Promise<void> => {
      if (writing || !pending) return
      writing = true
      set({ saving: true, error: null })
      try {
        while (pending) {
          const document = pending
          pending = null
          try {
            await transport.save(document)
          } catch (error) {
            pending ??= document
            throw error
          }
        }
      } catch (error) {
        set({ error: `Drawing not saved: ${error instanceof Error ? error.message : 'Please retry'}` })
      } finally {
        writing = false
        set({ saving: false })
      }
    }

    const update = (history: WhiteboardHistory): void => {
      if (!get().loaded || history === get().history) return
      const parsed = whiteboardDocumentSchema.safeParse({ strokes: history.present })
      if (!parsed.success) {
        set({ error: 'Whiteboard is full — clear it or undo some strokes to keep drawing' })
        return
      }
      set({ history })
      pending = { strokes: history.present }
      void flush()
    }

    return {
      history: emptyWhiteboardHistory(),
      loaded: false,
      loading: false,
      saving: false,
      error: null,
      load: async () => {
        if (get().loaded || get().loading) return
        set({ loading: true, error: null })
        try {
          const document = whiteboardDocumentSchema.parse(await transport.load())
          set({ history: emptyWhiteboardHistory(document.strokes), loaded: true })
        } catch (error) {
          set({ error: `Could not load drawing: ${error instanceof Error ? error.message : 'Please retry'}` })
        } finally {
          set({ loading: false })
        }
      },
      commit: (strokes) => update(editWhiteboard(get().history, strokes)),
      undo: () => update(undoWhiteboard(get().history)),
      redo: () => update(redoWhiteboard(get().history)),
      retry: () => {
        if (!get().loaded) void get().load()
        else if (pending) void flush()
      }
    }
  })
}

