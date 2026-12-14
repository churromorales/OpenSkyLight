import assert from 'node:assert/strict'
import { launchApp, newUserData, cleanupUserData } from './e2e-lib.mjs'

const userData = newUserData('osl-chore-assignments-')
let running

async function invoke(page, channel, payload) {
  const result = await page.evaluate(([name, input]) => window.osl.invoke(name, input), [channel, payload])
  assert.equal(result.ok, true, JSON.stringify(result))
  return result.data
}

try {
  running = await launchApp({ userData })
  const { page } = running
  const ojas = await invoke(page, 'people:create', { name: 'Ojas', color: '#46A758', role: 'child' })
  const uma = await invoke(page, 'people:create', { name: 'Uma', color: '#2563eb', role: 'child' })
  await page.getByLabel('Settings', { exact: true }).click()
  await page.locator('.animate-sheet-up').getByRole('button', { name: 'Chores', exact: true }).click()

  await page.getByRole('button', { name: 'Add reward', exact: true }).click()
  await page.getByPlaceholder('e.g. Movie night pick').fill('Trip to the park')
  await page.getByRole('textbox', { name: 'Cost in stars', exact: true }).fill('1.5')
  assert.equal(await page.getByRole('button', { name: 'Save', exact: true }).isDisabled(), true)
  await page.getByRole('textbox', { name: 'Cost in stars', exact: true }).fill('123')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.waitForFunction(async () => {
    const result = await window.osl.invoke('rewards:list')
    return result.ok && result.data.some((reward) => reward.title === 'Trip to the park' && reward.costStars === 123)
  })

  await page.getByRole('textbox', { name: "Ojas's star balance", exact: true }).fill('123')
  await page.getByRole('button', { name: "Save Ojas's star balance", exact: true }).click()
  await page.getByRole('textbox', { name: "Uma's star balance", exact: true }).fill('178')
  await page.getByRole('button', { name: "Save Uma's star balance", exact: true }).click()
  await page.waitForFunction(async ([ojasId, umaId]) => {
    const result = await window.osl.invoke('stars:balances')
    return result.ok && result.data.some((entry) => entry.personId === ojasId && entry.balance === 123) &&
      result.data.some((entry) => entry.personId === umaId && entry.balance === 178)
  }, [ojas.id, uma.id])

  await page.getByRole('button', { name: 'Add chore', exact: true }).click()
  await page.getByPlaceholder('e.g. Make your bed').fill('Empty dishwasher')
  await page.getByRole('button', { name: 'Uma', exact: true }).click()
  await page.getByRole('textbox', { name: 'Stars per completion', exact: true }).fill('5')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.waitForFunction(async () => {
    const result = await window.osl.invoke('chores:list')
    return result.ok && result.data.some((chore) => chore.title === 'Empty dishwasher' && chore.personIds.length === 2)
  })
  const [chore] = await invoke(page, 'chores:list')
  assert.deepEqual(new Set(chore.personIds), new Set([ojas.id, uma.id]))
  await page.getByLabel('Close', { exact: true }).click()
  await page.getByRole('button', { name: 'Chores', exact: true }).click()
  const checkboxes = page.getByRole('button', { name: 'Complete Empty dishwasher', exact: true })
  await checkboxes.first().click()
  await page.waitForFunction(async (personId) => {
    const result = await window.osl.invoke('stars:balances')
    return result.ok && result.data.find((entry) => entry.personId === personId)?.balance === 128
  }, ojas.id)
  assert.equal((await invoke(page, 'stars:balances')).find((entry) => entry.personId === uma.id).balance, 178)
  await page.getByRole('button', { name: 'Complete Empty dishwasher', exact: true }).click()
  await page.waitForFunction(async (personId) => {
    const result = await window.osl.invoke('stars:balances')
    return result.ok && result.data.find((entry) => entry.personId === personId)?.balance === 183
  }, uma.id)
  await page.screenshot({ path: 'shots/chore-assignments.png' })
  await invoke(page, 'auth:setPin', { pin: '1234' })
  await invoke(page, 'auth:lock')
  const blocked = await page.evaluate((personId) => window.osl.invoke('stars:setBalance', { personId, balance: 999 }), ojas.id)
  assert.equal(blocked.ok, false, 'star balance adjustments require the parent PIN')
  assert.equal((await invoke(page, 'stars:balances')).find((entry) => entry.personId === ojas.id).balance, 128)
  console.log('PASS typed reward costs, imported balances, multi-person assignment, and independent completion')
} finally {
  await running?.app.close()
  cleanupUserData(userData)
}
