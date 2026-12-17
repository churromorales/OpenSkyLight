// E2E: companion Daily Brief tab renders the kid-safe story, joke, word, and
// Premier League section after a phone pairs with the kiosk.
import assert from 'node:assert/strict'
import { launchApp, newUserData, cleanupUserData } from './e2e-lib.mjs'

const PORT = 8424
const userData = newUserData('osl-daily-brief-')
let running

async function invoke(page, channel, payload) {
  const result = await page.evaluate(([name, input]) => window.osl.invoke(name, input), [channel, payload])
  assert.equal(result.ok, true, JSON.stringify(result))
  return result.data
}

try {
  running = await launchApp({ userData })
  const { page } = running
  await invoke(page, 'settings:set', { patch: { companion: { enabled: true, port: PORT } } })
  await page.waitForFunction(async () => {
    const result = await window.osl.invoke('companion:getStatus')
    return result.ok && result.data.running
  })
  const issued = await invoke(page, 'companion:issueToken')
  const token = new URL(issued.url).hash.slice('#t='.length)
  assert.ok(token)

  await page.goto(`http://127.0.0.1:${PORT}/#t=${token}`)
  await page.getByRole('button', { name: /Daily Brief/ }).click()
  await page.getByText('Kid-safe news', { exact: true }).waitFor({ timeout: 5000 })
  await page.getByText('Joke of the day', { exact: true }).waitFor()
  await page.getByText('Word of the day', { exact: true }).waitFor()
  await page.getByText('Premier League', { exact: true }).waitFor()

  console.log('DAILY BRIEF E2E PASS: companion tab displays all four daily sections')
} finally {
  await running?.app.close()
  cleanupUserData(userData)
}
