// E2E: customizable home screen — boots to Home by default, edit mode can
// remove, drag, resize, and add tiles, and the layout persists across relaunch.
import { _electron as electron } from 'playwright-core'
import { createRequire } from 'node:module'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const electronPath = require('electron')
const userData = mkdtempSync(join(tmpdir(), 'osl-home-'))
mkdirSync('shots', { recursive: true })

const GAP = 12
const COLS = 12
const ROWS = 6

async function launch() {
  const app = await electron.launch({
    executablePath: electronPath,
    args: ['out/main/index.js', '--windowed'],
    env: { ...process.env, OSL_USER_DATA: userData }
  })
  const page = await app.firstWindow()
  await page.waitForSelector('[data-tile-type="weekAgenda"]', { timeout: 15000 }) // home is the boot view
  const todayTitle = await page.getByText('Today', { exact: true }).evaluate((element) => getComputedStyle(element).fontSize)
  if (Number.parseFloat(todayTitle) < 14) throw new Error(`home tile text should be at least 14px: ${todayTitle}`)
  return { app, page }
}

async function cellMath(page) {
  const grid = await page.locator('[data-home-grid]').boundingBox()
  const cellW = (grid.width - GAP * (COLS - 1)) / COLS
  const cellH = (grid.height - GAP * (ROWS - 1)) / ROWS
  const cellCenter = (x, y, w, h) => ({
    x: grid.x + x * (cellW + GAP) + (w * cellW + (w - 1) * GAP) / 2,
    y: grid.y + y * (cellH + GAP) + (h * cellH + (h - 1) * GAP) / 2
  })
  return { grid, cellW, cellH, cellCenter }
}

async function dragTo(page, fromX, fromY, toX, toY) {
  await page.mouse.move(fromX, fromY)
  await page.mouse.down()
  const steps = 12
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(fromX + ((toX - fromX) * i) / steps, fromY + ((toY - fromY) * i) / steps)
  }
  await page.waitForTimeout(120)
  await page.mouse.up()
  await page.waitForTimeout(250)
}

{
  const { app, page } = await launch()
  try {
    // enter edit mode (no PIN on fresh data — opens directly)
    await page.getByLabel('Customize home screen').click()
    await page.waitForSelector('text=Done', { timeout: 5000 })

    // remove the two right-column cards, then add a star balance tile
    await page.getByLabel('Remove Daily brief').click()
    await page.getByLabel('Remove Chores progress').click()
    await page.waitForSelector('[data-tile-type="dailyBrief"]', { state: 'detached', timeout: 5000 })
    await page.getByRole('button', { name: 'Add tile' }).click()
    await page.getByRole('button', { name: /Star balances/ }).click()
    await page.waitForSelector('[data-tile-type="starBalances"]', { timeout: 5000 })
    await page.waitForTimeout(300) // let the grid settle after the tile picker closes

    // drag the new stars tile across the open right-hand column
    const { cellCenter, cellH } = await cellMath(page)
    const initialStarBox = await page.locator('[data-tile-type="starBalances"]').boundingBox()
    const from = { x: initialStarBox.x + 18, y: initialStarBox.y + 18 }
    const toCenter = cellCenter(10, 0, 2, 2)
    const fromCenter = cellCenter(8, 0, 2, 2)
    const to = { x: from.x + toCenter.x - fromCenter.x, y: from.y }
    await dragTo(page, from.x, from.y, to.x, to.y)
    const starTile = page.locator('[data-tile-type="starBalances"]')
    const movedBox = await starTile.boundingBox()
    const expected = cellCenter(10, 0, 2, 2)
    if (Math.abs(movedBox.y + movedBox.height / 2 - expected.y) > cellH / 2) {
      throw new Error(`drag failed: tile center ${movedBox.y + movedBox.height / 2} vs expected ${expected.y}`)
    }

    // resize it one cell taller via the corner grip
    const heightBefore = movedBox.height
    const grip = await starTile.locator('[data-resize-handle]').boundingBox()
    await dragTo(page, grip.x + grip.width / 2, grip.y + grip.height / 2, grip.x + grip.width / 2, grip.y + grip.height / 2 + cellH + GAP)
    const heightAfter = (await starTile.boundingBox()).height
    if (heightAfter - heightBefore < cellH * 0.6) {
      throw new Error(`resize failed: height ${heightBefore} -> ${heightAfter}`)
    }

    // add-tile sheet: a placed singleton is disabled, photo can be added
    await page.getByRole('button', { name: 'Add tile' }).click()
    const weekDisabled = await page.getByRole('button', { name: 'This week Already added' }).isDisabled()
    if (!weekDisabled) throw new Error('expected This week tile entry to be disabled (already placed)')
    await page.getByRole('button', { name: /Cycling photos/ }).click()
    await page.waitForSelector('[data-tile-type="photo"]', { timeout: 5000 })

    // save
    await page.getByRole('button', { name: 'Done', exact: true }).click()
    await page.waitForSelector('text=Done', { state: 'detached', timeout: 5000 })
    await page.screenshot({ path: 'shots/home-edited.png' })
  } finally {
    await app.close()
  }
}

// relaunch with the SAME user data — the layout must have persisted
{
  const { app, page } = await launch()
  try {
    const layout = await page.evaluate(async () => {
      const res = await window.osl.invoke('settings:getAll', undefined)
      return res.data.homeLayout
    })
    const stars = layout.find((t) => t.type === 'starBalances')
    if (!stars || stars.x !== 10 || stars.y !== 0 || stars.w !== 2 || stars.h !== 3) {
      throw new Error(`persisted stars tile wrong: ${JSON.stringify(stars)}`)
    }
    if (layout.some((t) => t.type === 'meals')) throw new Error('legacy meals tile came back')
    if (layout.some((t) => t.type === 'dailyBrief')) throw new Error('removed Daily Brief tile came back')
    if (!layout.some((t) => t.type === 'photo')) throw new Error('added photo tile missing')
    if ((await page.locator('[data-tile-type="meals"]').count()) !== 0) throw new Error('meals tile rendered')
    await page.waitForSelector('[data-tile-type="photo"]', { timeout: 5000 })
    console.log('HOME E2E PASS: readable new dashboard, remove/add/drag/resize and persistence across relaunch')
  } finally {
    await app.close()
    rmSync(userData, { recursive: true, force: true })
  }
}
