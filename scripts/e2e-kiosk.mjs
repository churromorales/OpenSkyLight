// E2E: screensaver (photo folder -> osl-photo:// protocol -> overlay renders a
// real decoded image) and sleep mode (window covering now -> black overlay,
// tap to wake).
import { _electron as electron } from 'playwright-core'
import { waitForBoot } from './e2e-lib.mjs'
import { createRequire } from 'node:module'
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const electronPath = require('electron')
const userData = mkdtempSync(join(tmpdir(), 'osl-kiosk-'))
const photoDir = mkdtempSync(join(tmpdir(), 'osl-photos-'))
mkdirSync('shots', { recursive: true })

// two tiny valid PNGs
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)
writeFileSync(join(photoDir, 'one.png'), PNG)
writeFileSync(join(photoDir, 'two.png'), PNG)

const app = await electron.launch({
  executablePath: electronPath,
  args: ['out/main/index.js', '--windowed'],
  env: { ...process.env, OSL_USER_DATA: userData }
})
try {
  const page = await app.firstWindow()
  await waitForBoot(page)

  // --- screensaver ---
  await page.evaluate(
    (folder) => window.osl.invoke('settings:set', { patch: { screensaver: { folder, idleMinutes: 10 } } }),
    photoDir
  )
  const photos = await page.evaluate(() => window.osl.invoke('screensaver:listPhotos', undefined))
  if (!photos.ok || photos.data.length !== 2) throw new Error(`expected 2 photos, got ${JSON.stringify(photos)}`)

  await page.evaluate(() => window.osl.invoke('kiosk:previewScreensaver', undefined))
  await page.waitForSelector('img[src^="osl-photo://"]', { timeout: 5000 })
  const loaded = await page.evaluate(() => {
    const img = document.querySelector('img[src^="osl-photo://"]')
    return new Promise((resolveP) => {
      if (img.complete) resolveP(img.naturalWidth > 0)
      else {
        img.onload = () => resolveP(img.naturalWidth > 0)
        img.onerror = () => resolveP(false)
      }
    })
  })
  if (!loaded) throw new Error('screensaver photo failed to decode through osl-photo://')
  await page.screenshot({ path: 'shots/screensaver.png' })

  // tap dismisses
  await page.mouse.click(640, 400)
  await page.waitForSelector('img[src^="osl-photo://"]', { state: 'detached', timeout: 5000 })

  // --- dancing poop screensaver ---
  await page.getByLabel('Settings', { exact: true }).click()
  const settingsSheet = page.locator('.animate-sheet-up')
  await settingsSheet.getByRole('button', { name: 'General', exact: true }).click()
  await settingsSheet.getByRole('button', { name: 'Dancing poop', exact: true }).click()
  await page.waitForFunction(async () => {
    const result = await window.osl.invoke('settings:getAll', undefined)
    return result.ok && result.data.screensaver.mode === 'dancingPoop'
  })
  await settingsSheet.getByRole('button', { name: 'Preview', exact: true }).click()
  await page.waitForSelector('[data-poop-screensaver]', { timeout: 5000 })
  const backdropFilter = await page.locator('[data-poop-screensaver]').evaluate((element) => getComputedStyle(element).backdropFilter)
  if (!backdropFilter.includes('blur')) throw new Error(`dancing screensaver should softly blur its backdrop: ${backdropFilter}`)
  const dancer = page.locator('[data-poop-dancer]')
  await dancer.waitFor({ timeout: 5000 })
  const costumeInterval = await page.locator('[data-poop-screensaver]').getAttribute('data-costume-interval-ms')
  if (Number(costumeInterval) !== 5500) throw new Error(`costumes should change about every 5.5 seconds: ${costumeInterval}ms`)
  if (await dancer.locator('.poop-leg').count() !== 2) throw new Error('dancer should have visible stick-figure legs')
  if (await dancer.locator('.poop-arm').count() !== 2) throw new Error('dancer should have visible stick-figure arms')
  const openingCostumeAnimation = await dancer.locator('[data-costume-layer]').evaluate((element) => getComputedStyle(element).animationName)
  if (openingCostumeAnimation !== 'poop-costume-change') {
    throw new Error(`costume should enter with its transformation animation: ${openingCostumeAnimation}`)
  }
  const dailyWord = page.locator('[data-daily-word]')
  await dailyWord.waitFor({ timeout: 5000 })
  if (!(await dailyWord.locator('[data-word-value]').innerText()).trim()) throw new Error('daily word should have a title')
  if (!(await dailyWord.locator('[data-word-definition]').innerText()).trim()) throw new Error('daily word should have a definition')
  const expectedCostumes = ['classic', 'cowboy', 'sombrero-guitar', 'pink-tracksuit', 'tank-top', 'superhero', 'astronaut', 'chef', 'disco', 'soccer']
  const seenCostumes = new Set([await dancer.getAttribute('data-poop-costume')])
  let previousCostume = [...seenCostumes][0]
  let costumeObservedAt = Date.now()
  for (let i = 0; i < expectedCostumes.length && seenCostumes.size < expectedCostumes.length; i++) {
    if (seenCostumes.size > 1) {
      const dwellRemaining = Math.max(0, 4600 - (Date.now() - costumeObservedAt))
      if (dwellRemaining) await page.waitForTimeout(dwellRemaining)
    }
    if (await dancer.getAttribute('data-poop-costume') !== previousCostume) {
      throw new Error('each costume should remain on screen for its full 5.5-second slot')
    }
    await page.waitForFunction(
      (costume) => document.querySelector('[data-poop-dancer]')?.getAttribute('data-poop-costume') !== costume,
      previousCostume,
      { timeout: seenCostumes.size === 1 ? 6000 : 2000 }
    )
    previousCostume = await dancer.getAttribute('data-poop-costume')
    costumeObservedAt = Date.now()
    if (previousCostume) seenCostumes.add(previousCostume)
    const costumeLayer = dancer.locator('[data-costume-layer]')
    const costumeAnimation = await costumeLayer.evaluate((element) => getComputedStyle(element).animationName)
    if (costumeAnimation !== 'poop-costume-change') {
      throw new Error(`costume should transform when changing to ${previousCostume}: ${costumeAnimation}`)
    }
    if (previousCostume === 'cowboy' && await costumeLayer.locator('[data-toy-revolver]').count() !== 2) {
      throw new Error('cowboy outfit should have two colorful toy revolvers')
    }
    if (previousCostume === 'sombrero-guitar' && await costumeLayer.locator('[data-costume-guitar]').count() !== 1) {
      throw new Error('sombrero outfit should include its guitar')
    }
    if (previousCostume === 'soccer' && await page.locator('[data-soccer-goal]').count() !== 1) {
      throw new Error('soccer outfit should include a goal')
    }
    if (previousCostume === 'soccer') {
      if (await costumeLayer.locator('[data-soccer-cleats]').count() !== 1) {
        throw new Error('soccer outfit should include cleats')
      }
      const ballAnimation = await page.locator('[data-soccer-ball]').evaluate((element) => getComputedStyle(element).animationName)
      if (ballAnimation !== 'soccer-ball-shot') throw new Error(`soccer ball should fly toward the goal: ${ballAnimation}`)
      const goalFlash = await page.locator('[data-goal-flash]').evaluate((element) => getComputedStyle(element).animationName)
      if (goalFlash !== 'soccer-goal-flash') throw new Error(`soccer goal should celebrate the shot: ${goalFlash}`)
      await page.waitForTimeout(2800)
      await page.screenshot({ path: 'shots/dancing-poop-soccer-screensaver.png' })
    }
  }
  if (expectedCostumes.some((costume) => !seenCostumes.has(costume))) {
    throw new Error(`expected ten costume looks, saw ${[...seenCostumes].join(', ')}`)
  }
  const viewport = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }))
  const size = await dancer.locator('.dancing-poop-emoji').boundingBox()
  if (!viewport || !size || size.height < viewport.height * 0.08 || size.height > viewport.height * 0.22) {
    throw new Error(`dancer should be about 10% of screen height: ${JSON.stringify({ viewport, size })}`)
  }
  const initialMove = await dancer.getAttribute('data-dance-move')
  const initialBox = await dancer.boundingBox()
  await page.waitForFunction(
    (move) => document.querySelector('[data-poop-dancer]')?.getAttribute('data-dance-move') !== move,
    initialMove,
    { timeout: 7000 }
  )
  await page.waitForTimeout(1200)
  const nextBox = await dancer.boundingBox()
  if (!initialBox || !nextBox || Math.hypot(nextBox.x - initialBox.x, nextBox.y - initialBox.y) < 40) {
    throw new Error('dancer should travel across the screen')
  }
  const seenMoves = new Set([await dancer.getAttribute('data-dance-move')])
  let lastMove = [...seenMoves][0]
  for (let i = 0; i < 8 && seenMoves.size < 5; i++) {
    await page.waitForFunction(
      (move) => document.querySelector('[data-poop-dancer]')?.getAttribute('data-dance-move') !== move,
      lastMove,
      { timeout: 3000 }
    )
    lastMove = await dancer.getAttribute('data-dance-move')
    if (lastMove) seenMoves.add(lastMove)
    const bodyOffset = await page.evaluate(() => {
      const dancerElement = document.querySelector('[data-poop-dancer]')
      const bodyElement = document.querySelector('.dancing-poop-emoji')
      if (!dancerElement || !bodyElement) return Number.POSITIVE_INFINITY
      const dancer = dancerElement.getBoundingClientRect()
      const body = bodyElement.getBoundingClientRect()
      return Math.abs(dancer.left + dancer.width / 2 - (body.left + body.width / 2))
    })
    if (bodyOffset > 12) {
      throw new Error(`dancer body should stay centered over its limbs during ${lastMove}: offset ${bodyOffset}px`)
    }
  }
  if (seenMoves.size < 5) throw new Error(`expected all dance moves, saw ${[...seenMoves].join(', ')}`)
  await page.screenshot({ path: 'shots/dancing-poop-screensaver.png' })
  await page.mouse.click(640, 400)
  await page.waitForSelector('[data-poop-screensaver]', { state: 'detached', timeout: 5000 })
  await page.getByLabel('Close', { exact: true }).click()

  // --- sleep mode ---
  const pad = (n) => String(n).padStart(2, '0')
  const nowD = new Date()
  const start = `${pad((nowD.getHours() + 23) % 24)}:00`
  const end = `${pad((nowD.getHours() + 2) % 24)}:00`
  await page.evaluate(
    ({ start, end }) => window.osl.invoke('settings:set', { patch: { sleep: { enabled: true, start, end } } }),
    { start, end }
  )
  await page.waitForSelector('.z-\\[90\\]', { timeout: 15000 }) // poller runs every 5s
  // tap to wake
  await page.mouse.click(640, 400)
  await page.waitForSelector('.z-\\[90\\]', { state: 'detached', timeout: 5000 })

  console.log('KIOSK E2E PASS: photos served + screensaver shown + sleep window + tap-to-wake')
} finally {
  await app.close()
  rmSync(userData, { recursive: true, force: true })
  rmSync(photoDir, { recursive: true, force: true })
}
