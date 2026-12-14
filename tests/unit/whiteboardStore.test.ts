import { describe, expect, it, vi } from 'vitest'
import { createWhiteboardStore } from '../../src/shared/whiteboardStore'
import type { WhiteboardDocument, WhiteboardStroke } from '../../src/shared/whiteboard'

const stroke: WhiteboardStroke = {
  tool: 'pen', color: '#34302a', size: 6, points: [{ x: 100, y: 100 }]
}

describe('whiteboard save queue', () => {
  it('serializes writes and saves the latest edit made during a pending write', async () => {
    let release: (() => void) | undefined
    const written: WhiteboardDocument[] = []
    const store = createWhiteboardStore({
      load: async () => ({ strokes: [] }),
      save: async (document) => {
        written.push(document)
        if (written.length === 1) await new Promise<void>((resolve) => { release = resolve })
      }
    })
    await store.getState().load()
    store.getState().commit([stroke])
    store.getState().commit([stroke, stroke])
    store.getState().commit([stroke, stroke, stroke])
    expect(written).toHaveLength(1)
    release!()
    await vi.waitFor(() => expect(store.getState().saving).toBe(false))
    expect(written.map((document) => document.strokes.length)).toEqual([1, 3])
  })

  it('retains failed edits for retry and does not refetch over unsaved ink', async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error('Disk full')).mockResolvedValue(undefined)
    const load = vi.fn(async () => ({ strokes: [] }))
    const store = createWhiteboardStore({ load, save })
    await store.getState().load()
    store.getState().commit([stroke])
    await vi.waitFor(() => expect(store.getState().error).toContain('Disk full'))
    await store.getState().load()
    expect(load).toHaveBeenCalledTimes(1)
    expect(store.getState().history.present).toEqual([stroke])
    store.getState().retry()
    await vi.waitFor(() => expect(store.getState().error).toBeNull())
    expect(save).toHaveBeenLastCalledWith({ strokes: [stroke] })
  })

  it('does not allow edits until loading finishes and retries a failed load', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValue({ strokes: [stroke] })
    const save = vi.fn()
    const store = createWhiteboardStore({ load, save })
    store.getState().commit([stroke])
    expect(save).not.toHaveBeenCalled()
    await store.getState().load()
    expect(store.getState().loaded).toBe(false)
    await store.getState().load()
    expect(store.getState().history.present).toEqual([stroke])
  })
})
