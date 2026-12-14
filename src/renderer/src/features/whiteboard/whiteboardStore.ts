import { createWhiteboardStore } from '@shared/whiteboardStore'
import { ipcInvoke } from '../../api/client'

export const useWhiteboard = createWhiteboardStore({
  load: () => ipcInvoke('whiteboard:get', undefined),
  save: (document) => ipcInvoke('whiteboard:save', document)
})
