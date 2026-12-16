// Exercise the display keyboard using real touch events, without filling inputs.
import assert from 'node:assert/strict'
import { launchApp, newUserData, cleanupUserData } from './e2e-lib.mjs'

const userData = newUserData('osl-keyboard-')
let running

try {
  running = await launchApp({ userData })
  const { page } = running
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1280, height: 800 })
  const cdp = await page.context().newCDPSession(page)
  const tap = async (locator, horizontalPosition = 0.5) => {
    await locator.scrollIntoViewIfNeeded()
    const bounds = await locator.boundingBox()
    assert.ok(bounds, 'touch target must be visible')
    const point = { x: bounds.x + bounds.width * horizontalPosition, y: bounds.y + bounds.height / 2 }
    assert.equal(await locator.evaluate((el, point) => {
      const hit = document.elementFromPoint(point.x, point.y)
      return hit === el || el.contains(hit)
    }, point), true, `touch target must not be covered: ${await locator.evaluate((el) => el.outerHTML.slice(0, 160))}`)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const tray = page.locator('.osl-osk-tray')
  const key = (button) => tray.locator(`[data-skbtn="${button}"]`)
  const type = async (buttons) => {
    for (const button of buttons) await tap(key(button))
  }

  await page.getByRole('button', { name: 'Week', exact: true }).click()
  await tap(page.getByLabel('Add event'))
  const title = page.getByPlaceholder("What's happening?")
  // Closed sibling dialogs must not dismiss the keyboard of an autofocus input.
  await tray.waitFor({ state: 'visible', timeout: 3000 })
  await type(['{shift}', 'T', 'o', 'u', 'c', 'h', '{space}', 't', 'e', 's', 't'])
  assert.equal(await title.inputValue(), 'Touch test')
  assert.equal(await title.evaluate((el) => el === document.activeElement), true)

  // Switching fields must preserve both values and initialize the keyboard.
  const location = page.getByPlaceholder('Location (optional)')
  await tap(location)
  assert.equal(await location.evaluate((el) => el === document.activeElement), true, 'tapping location focuses it')
  await type(['{shift}', 'P', 'a', 'r', 'k'])
  assert.equal(await location.inputValue(), 'Park')
  await tap(title)
  await type(['{numbers}', '1', '2', '{bksp}'])
  assert.equal(await title.inputValue(), 'Touch test1')
  await tap(key('{done}'))
  await tray.waitFor({ state: 'detached' })

  // A dismissed keyboard must reopen on a tap, and saving persists touch input.
  await tap(title)
  await tray.waitFor({ state: 'visible' })
  await type(['{bksp}', '{space}', 'a', 'g', 'a', 'i', 'n'])
  assert.equal(await title.inputValue(), 'Touch test again')
  await tap(page.getByText('New event', { exact: true }))
  await tray.waitFor({ state: 'detached' })
  await tap(title)
  await tray.waitFor({ state: 'visible' })
  await tap(key('{done}'))
  await tap(page.getByRole('button', { name: 'Save', exact: true }))
  await page.getByText('Touch test again', { exact: true }).first().waitFor()
  await tray.waitFor({ state: 'detached' })

  // Closing an editor removes its keyboard rather than leaving a stale target.
  await tap(page.getByLabel('Add event'))
  await tray.waitFor({ state: 'visible' })
  await tap(page.getByRole('button', { name: 'Cancel', exact: true }))
  await tray.waitFor({ state: 'detached' })

  // Nested settings dialogs use the same keyboard; numeric fields start on digits.
  await tap(page.getByLabel('Settings', { exact: true }))
  await tap(page.locator('.animate-sheet-up').getByRole('button', { name: 'Chores', exact: true }))
  await tap(page.getByRole('button', { name: 'Add reward', exact: true }))
  const reward = page.getByPlaceholder('e.g. Movie night pick')
  await tray.waitFor({ state: 'visible' })
  await type(['{shift}', 'T', 'r', 'e', 'a', 't'])
  assert.equal(await reward.inputValue(), 'Treat')
  const cost = page.getByRole('textbox', { name: 'Cost in stars', exact: true })
  assert.equal(await cost.inputValue(), '10')
  await tap(cost, 0.9)
  await type(['{bksp}', '{bksp}', '2', '5'])
  assert.equal(await cost.inputValue(), '25')
  await tap(key('{done}'))
  await tap(page.getByRole('button', { name: 'Save', exact: true }))
  await page.waitForFunction(async () => {
    const result = await window.osl.invoke('rewards:list')
    return result.ok && result.data.some((entry) => entry.title === 'Treat' && entry.costStars === 25)
  })
  await tap(page.getByLabel('Close', { exact: true }))
  await tray.waitFor({ state: 'detached' })

  // Inputs outside dialogs also remain reachable and reset between list items.
  await tap(page.getByRole('button', { name: 'Lists', exact: true }))
  await tap(page.getByRole('button', { name: 'New list' }))
  await tray.waitFor({ state: 'visible' })
  await type(['f', 'o', 'o', 'd'])
  await tap(key('{done}'))
  await tap(page.getByRole('button', { name: 'Save', exact: true }))
  const item = page.getByPlaceholder('Add item…')
  await tap(item)
  await type(['m', 'i', 'l', 'k'])
  assert.equal(await item.inputValue(), 'milk')
  await page.screenshot({ path: 'shots/keyboard-lists.png' })
  await tap(page.getByLabel('Add item', { exact: true }))
  await page.getByText('milk', { exact: true }).waitFor()
  await tap(item)
  await type(['e', 'g', 'g', 's'])
  assert.equal(await item.inputValue(), 'eggs')
  await tap(page.getByLabel('Add item', { exact: true }))
  await page.getByText('eggs', { exact: true }).waitFor()
  await tray.waitFor({ state: 'detached' })

  assert.deepEqual(errors, [])
  console.log('PASS keyboard: touch typing, shift, numbers, backspace, field switching, dismissal, editor cleanup, and saved events/rewards/list items')
} finally {
  await running?.app.close()
  cleanupUserData(userData)
}
