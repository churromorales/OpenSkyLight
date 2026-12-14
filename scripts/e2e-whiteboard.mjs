import assert from 'node:assert/strict'
import { launchApp, newUserData, cleanupUserData } from './e2e-lib.mjs'

const userData = newUserData('osl-whiteboard-')
let running

async function invoke(page, channel, payload) {
  const result = await page.evaluate(([name, input]) => window.osl.invoke(name, input), [channel, payload])
  assert.equal(result.ok, true, JSON.stringify(result))
  return result.data
}

async function customize(page, enabled) {
  await page.getByRole('button', { name: 'Customize home screen' }).click()
  const toggle = page.getByRole('switch', { name: 'Whiteboard', exact: true })
  assert.equal(await toggle.getAttribute('aria-checked'), String(!enabled))
  await toggle.click()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page.getByRole('button', { name: 'Done', exact: true }).waitFor({ state: 'detached' })
}

async function waitSaved(page, count) {
  await page.waitForFunction(async (expected) => {
    const result = await window.osl.invoke('whiteboard:get')
    return result.ok && result.data.strokes.length === expected
  }, count)
}

async function draw(page, from, to) {
  const box = await page.getByLabel('Whiteboard drawing surface').boundingBox()
  const scale = Math.min(box.width / 1600, box.height / 900)
  const left = box.x + (box.width - scale * 1600) / 2
  const top = box.y + (box.height - scale * 900) / 2
  await page.mouse.move(left + from.x * scale, top + from.y * scale)
  await page.mouse.down()
  await page.mouse.move(left + to.x * scale, top + to.y * scale, { steps: 12 })
  await page.mouse.up()
}

async function waitForInk(page, point, visible = true) {
  await page.waitForFunction(({ position, visible }) => {
    const canvas = document.querySelector('canvas[aria-label="Whiteboard drawing surface"]')
    if (!canvas) return false
    const ratio = window.devicePixelRatio || 1
    const width = canvas.width / ratio
    const height = canvas.height / ratio
    const scale = Math.min(width / 1600, height / 900)
    const left = (width - scale * 1600) / 2
    const top = (height - scale * 900) / 2
    const pixel = canvas.getContext('2d').getImageData(
      Math.floor((left + position.x * scale) * ratio),
      Math.floor((top + position.y * scale) * ratio), 1, 1
    ).data
    return (pixel[3] > 0) === visible
  }, { position: point, visible })
}

try {
  running = await launchApp({ userData })
  let { page } = running
  const layout = (await invoke(page, 'settings:getAll')).homeLayout
  await customize(page, true)
  await page.getByLabel('Whiteboard drawing surface').waitFor()
  await draw(page, { x: 300, y: 450 }, { x: 1300, y: 450 })
  await waitSaved(page, 1)
  await waitForInk(page, { x: 800, y: 450 })

  await page.getByRole('button', { name: 'Eraser', exact: true }).click()
  await draw(page, { x: 800, y: 350 }, { x: 800, y: 550 })
  await waitSaved(page, 2)
  await waitForInk(page, { x: 800, y: 450 }, false)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await waitSaved(page, 1)
  await waitForInk(page, { x: 800, y: 450 })
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await waitSaved(page, 2)
  await waitForInk(page, { x: 800, y: 450 }, false)

  await page.getByRole('button', { name: 'Pen', exact: true }).click()
  await page.getByRole('button', { name: 'Blue', exact: true }).click()
  await page.getByRole('button', { name: 'Large', exact: true }).click()
  await draw(page, { x: 400, y: 600 }, { x: 1200, y: 600 })
  await waitSaved(page, 3)
  let document = await invoke(page, 'whiteboard:get')
  assert.equal(document.strokes[2].color, '#2563eb')
  assert.equal(document.strokes[2].size, 18)

  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await page.getByRole('button', { name: 'Keep drawing', exact: true }).click()
  assert.equal((await invoke(page, 'whiteboard:get')).strokes.length, 3)
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await page.getByRole('button', { name: 'Clear whiteboard', exact: true }).click()
  await waitSaved(page, 0)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await waitSaved(page, 3)

  await page.getByRole('button', { name: 'Expand whiteboard', exact: true }).click()
  await page.getByRole('button', { name: 'Collapse whiteboard', exact: true }).waitFor()
  await waitForInk(page, { x: 800, y: 600 })
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Expand whiteboard', exact: true }).waitFor()

  const touch = await page.context().newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 500, y: 400, id: 71 }] })
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: 500, y: 400, id: 71 }, { x: 600, y: 400, id: 72 }]
  })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
  await waitSaved(page, 4)
  await touch.send('Input.dispatchMouseEvent', {
    type: 'mousePressed', x: 700, y: 400, button: 'left', buttons: 1, clickCount: 1, pointerType: 'pen'
  })
  await touch.send('Input.dispatchMouseEvent', {
    type: 'mouseReleased', x: 700, y: 400, button: 'left', buttons: 0, clickCount: 1, pointerType: 'pen'
  })
  await waitSaved(page, 5)
  await touch.detach()
  await draw(page, { x: 300, y: 700 }, { x: 1300, y: 700 })
  await page.getByText('Saved on this device', { exact: true }).waitFor()
  document = await invoke(page, 'whiteboard:get')
  assert.equal(document.strokes.length, 6, 'drawing continues after a cancelled touch and pen input')

  await customize(page, false)
  await page.locator('[data-tile-type="todayEvents"]').waitFor()
  assert.deepEqual((await invoke(page, 'settings:getAll')).homeLayout, layout)
  await customize(page, true)
  await page.getByLabel('Whiteboard drawing surface').waitFor()
  await page.getByText('Saved on this device', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Week', exact: true }).click()
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await page.getByLabel('Whiteboard drawing surface').waitFor()
  assert.deepEqual(await invoke(page, 'whiteboard:get'), document)

  await invoke(page, 'auth:setPin', { pin: '1234' })
  await invoke(page, 'auth:lock')
  await draw(page, { x: 300, y: 200 }, { x: 1300, y: 200 })
  await waitSaved(page, document.strokes.length + 1)
  const rejected = await page.evaluate(() => window.osl.invoke('settings:set', { patch: { whiteboardEnabled: false } }))
  assert.equal(rejected.ok, false, 'drawing must not bypass the parental settings gate')
  const malformed = await page.evaluate(() => window.osl.invoke('whiteboard:save', {
    strokes: [{ tool: 'pen', color: '#34302a', size: 6, points: [{ x: -1, y: 0 }] }]
  }))
  assert.equal(malformed.ok, false, 'malformed drawing must be rejected')
  document = await invoke(page, 'whiteboard:get')
  await page.screenshot({ path: 'shots/whiteboard.png' })
  await running.app.close()
  running = await launchApp({ userData })
  page = running.page
  await page.getByLabel('Whiteboard drawing surface').waitFor()
  assert.deepEqual(await invoke(page, 'whiteboard:get'), document)
  await page.getByText('Saved on this device', { exact: true }).waitFor()
  await waitForInk(page, { x: 800, y: 600 })
  console.log('PASS whiteboard: drawing, eraser, history, controls, resize, PIN, and restart persistence')
} finally {
  await running?.app.close()
  cleanupUserData(userData)
}
