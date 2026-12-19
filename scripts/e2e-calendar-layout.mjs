import assert from 'node:assert/strict'
import { DateTime } from 'luxon'
import { launchApp, newUserData, cleanupUserData } from './e2e-lib.mjs'

const userData = newUserData('osl-calendar-layout-')
let running
async function invoke(page, channel, payload) {
  const result = await page.evaluate(([name, input]) => window.osl.invoke(name, input), [channel, payload])
  assert.equal(result.ok, true, JSON.stringify(result))
  return result.data
}

try {
  running = await launchApp({ userData, packaged: process.argv.includes('--packaged') })
  const { page } = running
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1920, height: 1080 })
  const { zone } = await invoke(page, 'app:getInfo')
  const monday = DateTime.now().setZone(zone).startOf('week')
  await invoke(page, 'settings:set', { patch: { theme: 'light', weekStartsOn: 1, defaultView: 'month' } })
  const avatar = {
    character: 'cat', bodyColor: '#b8a3ef', hair: 'curls', hairColor: '#6d3f2b',
    outfit: 'hoodie', outfitColor: '#818cf8', hat: 'none', glasses: 'none', decoration: 'stars', expression: 'smile'
  }
  const ojas = await invoke(page, 'people:create', { name: 'Ojas', color: '#4da5ae', role: 'child', avatar })
  const uma = await invoke(page, 'people:create', { name: 'Uma', color: '#e57991', role: 'child', avatar: { ...avatar, character: 'fox', bodyColor: '#f49b55', decoration: 'none' } })
  const [calendar] = await invoke(page, 'calendars:list')
  const seed = (title, day, hour, minute, duration, personIds) => invoke(page, 'events:create', {
    title, calendarId: calendar.id, personIds, allDay: false, tz: zone,
    start: monday.plus({ days: day }).set({ hour, minute }).toUTC().toISO(),
    end: monday.plus({ days: day }).set({ hour, minute }).plus({ minutes: duration }).toUTC().toISO()
  })
  const coffee = await seed('Coffee with Diane', 0, 9, 45, 75, [uma.id])
  const piano = await seed('Piano lesson and music practice', 0, 10, 15, 60, [ojas.id])
  const bath = await seed("Dog's big bath day", 1, 11, 0, 60, [ojas.id, uma.id])
  await seed('Pick up dry cleaning', 1, 9, 30, 45, [ojas.id])
  await seed("Emma's birthday party", 2, 10, 30, 120, [uma.id])
  await seed('Guitar lesson', 3, 11, 0, 60, [ojas.id])
  await seed('Lunch with Grandma', 4, 12, 0, 90, [ojas.id, uma.id])
  await seed('Calligraphy and lettering workshop', 3, 15, 15, 75, [uma.id])
  await invoke(page, 'events:create', {
    title: 'Family camping trip', calendarId: calendar.id, personIds: [], allDay: true, tz: zone,
    start: monday.toUTC().toISO(), end: monday.plus({ days: 2 }).toUTC().toISO()
  })
  await page.reload()
  await page.waitForSelector('[data-time-grid]', { timeout: 10000 })
  assert.equal(await page.locator('[data-calendar-day]').count(), 7, 'a saved Month default opens the Week view')
  await page.getByRole('button', { name: 'Week', exact: true }).click()
  assert.equal(await page.getByRole('button', { name: 'Month', exact: true }).count(), 0, 'Month is removed from the calendar view selector')
  await page.locator('[data-calendar-event]').first().waitFor()
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.calendar-time-column')).backgroundSize.includes('120px'))
  assert.equal(await page.locator('[data-calendar-day]').count(), 7)
  const calendarScroller = page.locator('[data-time-grid]')
  const touchAction = await calendarScroller.evaluate((element) => getComputedStyle(element).touchAction)
  assert.equal(touchAction, 'pan-y', `touches anywhere on the calendar should pan vertically, got ${touchAction}`)
  const touchSession = await page.context().newCDPSession(page)
  const scrollBounds = await calendarScroller.boundingBox()
  assert.ok(scrollBounds)
  const touchX = scrollBounds.x + scrollBounds.width * 0.65
  const touchY = scrollBounds.y + scrollBounds.height * 0.65
  await touchSession.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  await calendarScroller.evaluate((element) => { element.scrollTop = 400 })
  const beforeTouchDrag = await calendarScroller.evaluate((element) => element.scrollTop)
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: touchX, y: touchY }] })
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: touchX, y: touchY - 180 }] })
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForFunction((before) => document.querySelector('[data-time-grid]').scrollTop > before + 80, beforeTouchDrag)
  const afterUpwardDrag = await calendarScroller.evaluate((element) => element.scrollTop)
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: touchX, y: touchY }] })
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: touchX, y: touchY + 140 }] })
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForFunction((before) => document.querySelector('[data-time-grid]').scrollTop < before - 60, afterUpwardDrag)
  const firstWeekdayBeforeSwipe = await page.locator('[data-calendar-day]').first().getAttribute('data-calendar-day')
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: touchX, y: touchY }] })
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: touchX - 180, y: touchY }] })
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForFunction(
    (before) => document.querySelector('[data-calendar-day]')?.getAttribute('data-calendar-day') !== before,
    firstWeekdayBeforeSwipe
  )
  const firstWeekdayAfterSwipe = await page.locator('[data-calendar-day]').first().getAttribute('data-calendar-day')
  assert.equal(
    firstWeekdayAfterSwipe,
    DateTime.fromISO(firstWeekdayBeforeSwipe).plus({ weeks: 1 }).toISODate(),
    'swiping left anywhere on the calendar advances one week'
  )
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: touchX, y: touchY }] })
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: touchX + 180, y: touchY }] })
  await touchSession.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForFunction(
    (date) => document.querySelector('[data-calendar-day]')?.getAttribute('data-calendar-day') === date,
    firstWeekdayBeforeSwipe
  )
  await touchSession.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await touchSession.detach()
  // macOS touchscreen drivers often emit mouse events instead of touch events.
  await calendarScroller.evaluate((element) => { element.scrollTop = 500 })
  await page.mouse.move(touchX, touchY)
  await page.mouse.down()
  await page.mouse.move(touchX, touchY - 180, { steps: 12 })
  await page.mouse.up()
  assert.ok(await calendarScroller.evaluate((element) => element.scrollTop >= 670), 'mouse-emulated touch drags scroll the hours')
  await page.mouse.move(touchX, touchY)
  await page.mouse.down()
  await page.mouse.move(touchX, touchY + 140, { steps: 12 })
  await page.mouse.up()
  assert.ok(await calendarScroller.evaluate((element) => element.scrollTop <= 550), 'mouse-emulated downward drags scroll back')
  for (const [delta, expected] of [[-180, firstWeekdayAfterSwipe], [180, firstWeekdayBeforeSwipe]]) {
    await page.mouse.move(touchX, touchY)
    await page.mouse.down()
    await page.mouse.move(touchX + delta, touchY, { steps: 12 })
    await page.mouse.up()
    await page.waitForFunction(
      (date) => document.querySelector('[data-calendar-day]')?.getAttribute('data-calendar-day') === date, expected
    )
  }
  await page.waitForTimeout(450) // allow the drag click-suppression window to expire
  const coffeeCard = page.locator(`[data-calendar-event="${coffee.id}"]`)
  const pianoCard = page.locator(`[data-calendar-event="${piano.id}"]`)
  const firstBox = await coffeeCard.boundingBox()
  const secondBox = await pianoCard.boundingBox()
  assert.ok(firstBox.x + firstBox.width <= secondBox.x || secondBox.x + secondBox.width <= firstBox.x, 'overlapping events must be side by side')
  const color = await coffeeCard.evaluate((element) => getComputedStyle(element).backgroundColor)
  assert.notEqual(color, 'rgb(255, 255, 255)', 'events use pastel fills')
  assert.ok(await coffeeCard.locator('span').first().evaluate((element) => parseFloat(getComputedStyle(element).fontSize) >= 18))
  assert.ok((await page.locator(`[data-calendar-event="${bath.id}"]`).evaluate((element) => getComputedStyle(element).backgroundImage)).includes('gradient'))
  await page.locator('[data-time-grid]').evaluate((element) => { element.scrollTop = 9 * 120 })
  await page.screenshot({ path: 'shots/calendar-1080p.png', animations: 'disabled', scale: 'css' })

  await coffeeCard.click()
  await page.getByText('Edit event', { exact: true }).waitFor()
  assert.equal(await page.getByPlaceholder("What's happening?").inputValue(), 'Coffee with Diane')
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.getByRole('button', { name: 'Hide Ojas', exact: true }).click()
  await pianoCard.waitFor({ state: 'detached' })
  await page.locator(`[data-calendar-event="${bath.id}"]`).waitFor()
  await page.getByRole('button', { name: 'Show Ojas', exact: true }).click()
  await pianoCard.waitFor()

  await page.locator('[data-time-grid]').evaluate((element) => { element.scrollTop = 11 * 120 })
  const day = page.locator(`[data-calendar-day="${monday.toISODate()}"]`)
  const bounds = await day.boundingBox()
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + 12.5 * 120 + 2)
  await page.getByPlaceholder("What's happening?").fill('Created by touching 12:30')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  const range = { start: monday.toUTC().toISO(), end: monday.plus({ days: 7 }).toUTC().toISO() }
  const occurrences = await invoke(page, 'events:getOccurrences', range)
  const created = occurrences.find((event) => event.title === 'Created by touching 12:30')
  assert.ok(created)
  const localStart = DateTime.fromISO(created.start).setZone(zone)
  assert.equal(localStart.hour, 12)
  assert.equal(localStart.minute, 30)

  await page.getByRole('button', { name: 'Day', exact: true }).click()
  assert.equal(await page.locator('[data-calendar-day]').count(), 1)
  await page.getByRole('button', { name: 'Week', exact: true }).click()
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.calendar-time-column')).backgroundSize.includes('96px'))
  await page.locator('[data-time-grid]').evaluate((element) => { element.scrollTop = 9 * 96 })
  await page.screenshot({ path: 'shots/calendar-1280.png', animations: 'disabled', scale: 'css' })
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true)
  await invoke(page, 'settings:set', { patch: { theme: 'dark' } })
  await page.waitForFunction(() => document.documentElement.classList.contains('dark'))
  await page.screenshot({ path: 'shots/calendar-dark.png', animations: 'disabled', scale: 'css' })
  assert.deepEqual(errors, [])
  console.log('PASS calendar layout: 1080p touch sizing and drag navigation, overlaps, pastel colors, filtering, editing, timed creation, responsive layout, and dark mode')
} finally {
  await running?.app.close()
  cleanupUserData(userData)
}
