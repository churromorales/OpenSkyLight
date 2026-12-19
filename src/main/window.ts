import { BrowserWindow, shell } from 'electron'
import { join } from 'path'
import { kioskZoomFactor } from '@shared/kioskDisplay'

export function createMainWindow(): BrowserWindow {
  const isDev = !!process.env['ELECTRON_RENDERER_URL']
  // Dev runs windowed by default; production runs kiosk fullscreen.
  // Override with --kiosk (force kiosk in dev) or --windowed (force windowed in prod).
  const windowed = process.argv.includes('--windowed') || (isDev && !process.argv.includes('--kiosk'))

  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    fullscreen: !windowed,
    kiosk: !windowed,
    autoHideMenuBar: true,
    backgroundColor: '#f4f6f5',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  const applyDisplayScale = (): void => {
    const { width, height } = win.getContentBounds()
    const zoom = win.isKiosk() || win.isFullScreen() ? kioskZoomFactor(width, height) : 1
    if (Math.abs(win.webContents.getZoomFactor() - zoom) > .001) win.webContents.setZoomFactor(zoom)
  }
  win.once('ready-to-show', () => { applyDisplayScale(); win.show() })
  win.on('resize', applyDisplayScale)
  win.on('enter-full-screen', applyDisplayScale)
  win.on('leave-full-screen', applyDisplayScale)
  // Pinch-zoom on a touchscreen must not scale the kiosk UI
  win.webContents.setVisualZoomLevelLimits(1, 1)
  // Any external link goes to the system browser, never inside the kiosk
  win.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })

  if (isDev) {
    void win.loadURL(process.env['ELECTRON_RENDERER_URL']!)
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'))
  }
  return win
}
