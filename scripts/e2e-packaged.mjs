// Boots the PACKAGED app (dist/win-unpacked, or dist/linux-unpacked on Linux) to verify asar paths and the
// rebuilt native module work outside the dev harness.
import { _electron as electron } from 'playwright-core'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { packagedExecutable } from './e2e-lib.mjs'

const userData = mkdtempSync(join(tmpdir(), 'osl-packaged-'))
mkdirSync('shots', { recursive: true })

const app = await electron.launch({
  executablePath: packagedExecutable(),
  args: ['--windowed'],
  env: { ...process.env, OSL_USER_DATA: userData }
})

try {
  const page = await app.firstWindow()
  await page.waitForSelector('[data-tile-type="weekAgenda"]', { timeout: 20000 }) // home is the boot view
  await page.locator('.home-brief').waitFor({ timeout: 5000 })
  const homeStyles = await page.evaluate(async () => {
    await document.fonts.ready
    const brief = document.querySelector('.home-brief-row')
    const card = document.querySelector('[data-tile-type="dailyBrief"]')
    const styles = getComputedStyle(brief)
    return {
      background: styles.backgroundColor, radius: styles.borderRadius,
      cardBackground: getComputedStyle(card).backgroundColor,
      display: getComputedStyle(document.querySelector('.home-brief')).display,
      bodyFont: getComputedStyle(document.body).fontFamily,
      fontLoaded: document.fonts.check('16px "Nunito Variable"')
    }
  })
  assert.equal(homeStyles.display, 'flex', 'packaged dashboard stylesheet must load')
  assert.equal(homeStyles.radius, '13px', 'packaged Daily Brief should use the approved card styling')
  assert.notEqual(homeStyles.background, 'rgba(0, 0, 0, 0)', 'brief sections should have a visible fill')
  assert.notEqual(homeStyles.cardBackground, 'rgba(0, 0, 0, 0)', 'home cards should have a visible fill')
  assert.ok(homeStyles.bodyFont.includes('Nunito'))
  assert.ok(homeStyles.fontLoaded, 'packaged font assets must load from asar')
  await page.screenshot({ path: 'shots/packaged-home.png', animations: 'disabled' })
  await page.getByRole('button', { name: 'Week', exact: true }).click()
  // prove the database works in the packaged build
  await page.getByLabel('Add event').click()
  await page.getByPlaceholder("What's happening?").fill('Packaged smoke')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.waitForSelector('text=Packaged smoke', { timeout: 5000 })
  await page.screenshot({ path: 'shots/packaged.png' })

  // companion: the static shell must serve from INSIDE app.asar
  const token = await page.evaluate(async () => {
    await window.osl.invoke('settings:set', { patch: { companion: { enabled: true, port: 8425 } } })
    await new Promise((r) => setTimeout(r, 500))
    const issued = await window.osl.invoke('companion:issueToken', undefined)
    return issued.data.url.split('#t=')[1]
  })
  const shell = await fetch('http://127.0.0.1:8425/')
  if (shell.status !== 200 || !(await shell.text()).includes('OpenSkyLight'))
    throw new Error(`companion shell not served from asar: ${shell.status}`)
  const rpcRes = await fetch('http://127.0.0.1:8425/api/rpc/lists:getAll', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  })
  if (rpcRes.status !== 200) throw new Error(`companion rpc failed in packaged build: ${rpcRes.status}`)

  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setKiosk(true))
  await page.waitForTimeout(1200) // native fullscreen transition
  const kiosk = await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0]
    return { bounds: win.getContentBounds(), zoom: win.webContents.getZoomFactor(), active: win.isKiosk() }
  })
  assert.equal(kiosk.active, true)
  const expectedZoom = Math.max(1, Math.min(kiosk.bounds.width / 1280, kiosk.bounds.height / 800))
  assert.ok(Math.abs(kiosk.zoom - expectedZoom) < .01, `fullscreen layout should scale with the display: ${JSON.stringify(kiosk)}`)
  const homeBounds = await page.locator('[data-tile-type="dailyBrief"]').boundingBox()
  const viewport = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }))
  assert.ok(homeBounds)
  assert.ok(homeBounds.x + homeBounds.width <= viewport.width + 2, 'packaged kiosk cards must fit the screen width')
  assert.ok(homeBounds.y + homeBounds.height <= viewport.height + 2, 'packaged kiosk cards must fit the screen height')
  await page.screenshot({ path: 'shots/packaged-kiosk.png', animations: 'disabled' })
  console.log('PACKAGED E2E PASS: dashboard styles and fonts, event persistence, companion from asar, and fullscreen kiosk scaling')
} finally {
  await app.close()
  rmSync(userData, { recursive: true, force: true })
}
