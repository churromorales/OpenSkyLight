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
  running = await launchApp({ userData })
  const { page } = running
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1920, height: 1080 })
  const { zone } = await invoke(page, 'app:getInfo')
  const monday = DateTime.now().setZone(zone).startOf('week')
  await invoke(page, 'settings:set', { patch: { theme: 'light', weekStartsOn: 1 } })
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
  await page.getByRole('button', { name: 'Week', exact: true }).click()
  await page.locator('[data-calendar-event]').first().waitFor()
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.calendar-time-column')).backgroundSize.includes('120px'))
  assert.equal(await page.locator('[data-calendar-day]').count(), 7)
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
  console.log('PASS calendar layout: 1080p touch sizing, overlaps, pastel colors, filtering, editing, timed creation, responsive layout, and dark mode')
} finally {
  await running?.app.close()
  cleanupUserData(userData)
}
