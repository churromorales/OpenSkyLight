import assert from 'node:assert/strict'
import { createServer } from 'node:net'
import { launchApp, newUserData, cleanupUserData } from './e2e-lib.mjs'

const userData = newUserData('osl-avatars-')
let running
async function invoke(page, channel, payload) {
  const result = await page.evaluate(([name, input]) => window.osl.invoke(name, input), [channel, payload])
  assert.equal(result.ok, true, JSON.stringify(result))
  return result.data
}
async function editProfile(page) {
  await page.getByLabel('Settings', { exact: true }).click()
  await page.getByRole('button', { name: /Ojas.*child/ }).click()
}
try {
  running = await launchApp({ userData })
  let { page } = running
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const person = await invoke(page, 'people:create', { name: 'Ojas', color: '#46a758', role: 'child' })
  await editProfile(page)
  await page.getByRole('button', { name: 'Customize avatar', exact: true }).click({ timeout: 5000 })
  await page.getByRole('button', { name: 'Cat', exact: true }).click()
  await page.screenshot({ path: 'shots/avatar-characters.png' })
  await page.getByRole('button', { name: 'Style', exact: true }).click()
  await page.getByRole('button', { name: 'Overalls', exact: true }).click()
  await page.getByRole('group', { name: 'Character color', exact: true }).getByRole('button', { name: 'Lavender', exact: true }).click()
  await page.getByRole('button', { name: 'Accessories', exact: true }).click()
  await page.getByRole('button', { name: 'Santa hat', exact: true }).click()
  await page.getByRole('button', { name: 'Sunglasses', exact: true }).click()
  await page.getByRole('button', { name: 'Star cheeks', exact: true }).click()
  await page.screenshot({ path: 'shots/avatar-builder.png' })
  await page.getByRole('button', { name: 'Use this avatar', exact: true }).click()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.waitForFunction(async (personId) => {
    const result = await window.osl.invoke('people:list')
    return result.ok && result.data.find((entry) => entry.id === personId)?.avatar?.character === 'cat'
  }, person.id)
  const saved = (await invoke(page, 'people:list')).find((entry) => entry.id === person.id).avatar
  assert.equal(saved.bodyColor, '#b8a3ef')
  assert.equal(saved.outfit, 'overalls')
  assert.equal(saved.hat, 'santa')
  assert.equal(saved.glasses, 'sunglasses')
  assert.equal(saved.decoration, 'stars')
  await page.getByLabel('Close', { exact: true }).click()
  await page.locator('[data-avatar-character="cat"]').first().waitFor()
  const image = page.getByRole('button', { name: 'Hide Ojas', exact: true }).locator('img')
  await image.waitFor()
  assert.equal(await image.evaluate((element) => element.complete && element.naturalWidth > 0), true)

  await editProfile(page)
  await page.getByRole('button', { name: 'Customize avatar', exact: true }).click()
  await page.getByRole('button', { name: 'Bunny', exact: true }).click()
  await page.getByRole('button', { name: 'Use this avatar', exact: true }).click()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  assert.deepEqual((await invoke(page, 'people:list'))[0].avatar, saved)
  await page.getByLabel('Close', { exact: true }).click()
  await editProfile(page)
  await page.getByRole('button', { name: 'Use initials', exact: true }).click()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.waitForFunction(async () => {
    const result = await window.osl.invoke('people:list')
    return result.ok && result.data[0].avatar === null
  })
  await invoke(page, 'people:update', { id: person.id, avatar: saved })
  const port = await new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      server.close((error) => error ? reject(error) : resolve(address.port))
    })
  })
  await invoke(page, 'chores:create', { title: 'Feed the dragon', personId: person.id, starsValue: 1, recurrence: { freq: 'daily' } })
  await invoke(page, 'settings:set', { patch: { companion: { enabled: true, port } } })
  await page.waitForFunction(async () => (await window.osl.invoke('companion:getStatus')).data.running)
  const paired = await invoke(page, 'companion:issueToken')
  const phoneReady = running.app.waitForEvent('window')
  await running.app.evaluate(({ BrowserWindow }, url) => {
    const phone = new BrowserWindow({ width: 400, height: 850, show: false, webPreferences: { sandbox: true, contextIsolation: true } })
    void phone.loadURL(url)
  }, `http://127.0.0.1:${port}/${new URL(paired.url).hash}`)
  const phone = await phoneReady
  await phone.getByRole('button', { name: /Chores/ }).click()
  await phone.locator('[data-avatar-character="cat"]').first().waitFor()
  await phone.waitForFunction(() => {
    const image = document.querySelector('[data-avatar-character="cat"]')
    return image?.complete && image.naturalWidth > 0
  })
  await phone.screenshot({ path: 'shots/avatar-companion.png', animations: 'disabled' })
  await phone.close()
  await invoke(page, 'auth:setPin', { pin: '1234' })
  await invoke(page, 'auth:lock')
  const blocked = await page.evaluate((personId) => window.osl.invoke('people:update', { id: personId, avatar: null }), person.id)
  assert.equal(blocked.ok, false)
  assert.deepEqual(errors, [])
  await running.app.close()
  running = await launchApp({ userData })
  page = running.page
  const restored = (await invoke(page, 'people:list')).find((entry) => entry.id === person.id)
  assert.deepEqual(restored.avatar, saved)
  assert.equal(restored.color, '#46a758')
  await page.getByRole('button', { name: 'Hide Ojas', exact: true }).locator('[data-avatar-character="cat"]').waitFor()
  console.log('PASS playful avatars: animal styling, accessories, apply/cancel, initials reset, companion artwork, PIN, and restart persistence')
} finally {
  await running?.app.close()
  cleanupUserData(userData)
}
