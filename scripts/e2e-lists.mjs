// E2E: lists (create, add item, check off) and the Daily Brief home tile.
import { _electron as electron } from 'playwright-core'
import { waitForBoot } from './e2e-lib.mjs'
import { createRequire } from 'node:module'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const electronPath = require('electron')
const userData = mkdtempSync(join(tmpdir(), 'osl-lists-'))
mkdirSync('shots', { recursive: true })

const app = await electron.launch({
  executablePath: electronPath,
  args: ['out/main/index.js', '--windowed'],
  env: { ...process.env, OSL_USER_DATA: userData }
})

try {
  const page = await app.firstWindow()
  await waitForBoot(page)

  // Lists: create a grocery list, add an item, check it off
  await page.getByRole('button', { name: 'Lists', exact: true }).click()
  await page.getByRole('button', { name: 'New list' }).click()
  await page.getByPlaceholder('e.g. Groceries').fill('Groceries')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.waitForSelector('text=Nothing here yet', { timeout: 5000 })
  await page.getByPlaceholder('Add item…').fill('Milk')
  await page.getByLabel('Add item').click()
  await page.waitForSelector('text=Milk', { timeout: 5000 })
  await page.getByLabel('Check', { exact: true }).click()
  await page.waitForSelector('text=Clear 1 done', { timeout: 5000 })
  await page.screenshot({ path: 'shots/lists.png' })

  // Daily Brief replaces the old meal planner on the home screen
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  const brief = page.locator('[data-tile-type="dailyBrief"]')
  await brief.waitFor({ timeout: 5000 })
  await brief.getByText('Joke', { exact: true }).waitFor()
  await brief.getByText('Word of day', { exact: true }).waitFor()
  await brief.getByText('Premier League', { exact: true }).waitFor()
  if (await page.locator('[data-tile-type="meals"]').count()) throw new Error('legacy meals tile rendered')
  await page.screenshot({ path: 'shots/daily-brief.png' })

  console.log('LISTS+DAILY BRIEF E2E PASS: list item checked and replacement home tile displayed')
} finally {
  await app.close()
  rmSync(userData, { recursive: true, force: true })
}
