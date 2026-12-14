import assert from 'node:assert/strict'
import { launchApp, newUserData, cleanupUserData } from './e2e-lib.mjs'

const userData = newUserData('osl-legacy-chores-')
let running
try {
  running = await launchApp({ userData })
  const { page, app } = running
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const legacy = await page.evaluate(async () => {
    const person = await window.osl.invoke('people:create', { name: 'Ojas', color: '#46A758', role: 'child' })
    const chore = await window.osl.invoke('chores:create', {
      title: 'Empty dishwasher', personId: person.data.id, starsValue: 5, recurrence: { freq: 'daily' }
    })
    if (!person.ok || !chore.ok) throw new Error('Could not seed legacy chore')
    const { personIds, ...legacy } = chore.data
    return legacy
  })
  await app.evaluate(({ ipcMain }, chore) => {
    ipcMain.removeHandler('chores:list')
    ipcMain.handle('chores:list', () => ({ ok: true, data: [chore] }))
  }, legacy)
  await page.getByLabel('Settings', { exact: true }).click()
  await page.locator('.animate-sheet-up').getByRole('button', { name: 'Chores', exact: true }).click()
  await page.getByRole('button', { name: /Empty dishwasher/ }).waitFor({ timeout: 5000 })
  assert.deepEqual(errors, [], 'legacy chore data must not crash the renderer')
  await page.getByRole('button', { name: /Empty dishwasher/ }).click()
  assert.equal(await page.getByRole('button', { name: 'Ojas', exact: true }).getAttribute('aria-pressed'), 'true')
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.getByRole('button', { name: 'Add chore', exact: true }).click()
  await page.getByPlaceholder('e.g. Make your bed').waitFor()
  assert.deepEqual(errors, [])
  console.log('PASS legacy single-person chores render and edit without blanking Settings')
} finally {
  await running?.app.close()
  cleanupUserData(userData)
}
