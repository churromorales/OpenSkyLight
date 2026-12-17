// E2E: full chores + rewards loop through the real UI —
// add a child, create a chore and a reward, check the chore off on the board,
// redeem the reward, and grant it as a parent.
import { _electron as electron } from 'playwright-core'
import { waitForBoot } from './e2e-lib.mjs'
import { createRequire } from 'node:module'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const electronPath = require('electron')
const userData = mkdtempSync(join(tmpdir(), 'osl-chores-'))
mkdirSync('shots', { recursive: true })

const app = await electron.launch({
  executablePath: electronPath,
  args: ['out/main/index.js', '--windowed'],
  env: { ...process.env, OSL_USER_DATA: userData }
})

try {
  const page = await app.firstWindow()
  await waitForBoot(page)

  // 1. add a child
  await page.getByLabel('Settings').click()
  await page.getByRole('button', { name: 'Add family member', exact: true }).click()
  await page.getByPlaceholder('Name').fill('Emma')
  await page.getByRole('button', { name: 'Save', exact: true }).click()

  const sheet = () => page.locator('.animate-sheet-up')

  // 2. add a chore from the main board and verify its details persist
  await page.getByLabel('Close').click()
  await page.getByRole('button', { name: 'Chores', exact: true }).click()
  await page.getByLabel('Add chore').click()
  const quickAdd = page.getByRole('dialog')
  await quickAdd.getByLabel('Title').fill('Water plants')
  await quickAdd.getByLabel('Description').fill('Water the patio pots.')
  const choreDate = await quickAdd.getByLabel('Date', { exact: true }).inputValue()
  const deadlineDate = new Date(`${choreDate}T12:00:00Z`)
  deadlineDate.setUTCDate(deadlineDate.getUTCDate() + 1)
  await quickAdd.getByLabel('Due Date', { exact: true }).fill(deadlineDate.toISOString().slice(0, 10))
  await quickAdd.getByRole('button', { name: 'Add chore', exact: true }).click()
  await page.getByText('Water the patio pots.', { exact: true }).waitFor()

  // verify quick-add details remain editable in Settings
  await page.getByLabel('Settings').click()
  await sheet().getByRole('button', { name: 'Chores', exact: true }).click()
  await sheet().getByRole('button', { name: /Water plants/ }).click()
  const editQuickChore = page.getByRole('dialog')
  if (await editQuickChore.getByLabel('Description').inputValue() !== 'Water the patio pots.') {
    throw new Error('Chore description did not persist through the Settings editor')
  }
  if (await editQuickChore.getByLabel('Date', { exact: true }).inputValue() !== choreDate) {
    throw new Error('Chore start date did not persist through the Settings editor')
  }
  if (await editQuickChore.getByLabel('Due Date', { exact: true }).inputValue() !== deadlineDate.toISOString().slice(0, 10)) {
    throw new Error('Chore deadline did not persist through the Settings editor')
  }
  await editQuickChore.getByLabel('Description').fill('Water the greenhouse pots.')
  await editQuickChore.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByLabel('Close').click()
  await page.getByText('Water the greenhouse pots.', { exact: true }).waitFor()

  // 3. create a weekly Up for Grabs chore and claim it
  await page.getByRole('button', { name: 'Chores', exact: true }).click()
  await page.getByLabel('Add chore').click()
  const grabAdd = page.getByRole('dialog')
  await grabAdd.getByLabel('Title').fill('Feed birds')
  await grabAdd.getByRole('switch', { name: 'Repeats' }).click()
  await grabAdd.getByRole('button', { name: 'Weekly', exact: true }).click()
  await grabAdd.getByRole('button', { name: 'Up for Grabs', exact: true }).click()
  await grabAdd.getByRole('button', { name: 'Add chore', exact: true }).click()
  await page.getByRole('button', { name: 'Claim Feed birds', exact: true }).waitFor({ timeout: 5000 })
  await page.getByRole('button', { name: 'Claim Feed birds', exact: true }).click()
  const claimDialog = page.getByRole('dialog')
  await claimDialog.getByRole('heading', { name: 'Who completed it?' }).waitFor()
  await claimDialog.getByRole('button', { name: /Emma/ }).click()
  await page.waitForSelector('text=1/2 done', { timeout: 5000 })

  // 4. create a chore worth 2 stars in Settings
  await page.getByLabel('Settings').click()
  await sheet().getByRole('button', { name: 'Chores', exact: true }).click()
  await sheet().getByRole('button', { name: 'Add chore' }).click()
  await page.getByPlaceholder('e.g. Make your bed').fill('Make bed')
  await page.getByRole('button', { name: '+', exact: true }).click() // stars 1 -> 2
  await page.getByRole('button', { name: 'Save', exact: true }).click()

  // 5. create a reward costing 2 stars
  await page.getByRole('button', { name: 'Add reward' }).click()
  await page.getByPlaceholder('e.g. Movie night pick').fill('Ice cream')
  for (let i = 0; i < 8; i++) await page.getByRole('button', { name: '−', exact: true }).click() // 10 -> 2
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByLabel('Close').click()

  // 6. chores board: check the chore off
  await page.getByRole('button', { name: 'Chores', exact: true }).click()
  await page.waitForSelector('text=Make bed', { timeout: 5000 })
  await page.getByRole('button', { name: /Make bed/ }).click()
  await page.waitForSelector('text=2/3 done', { timeout: 5000 })

  // 7. redeem the reward
  await page.getByRole('button', { name: '★ Rewards' }).click()
  await page.waitForSelector('text=★ 2', { timeout: 5000 })
  await page.getByRole('button', { name: 'Redeem', exact: true }).click()
  await page.waitForSelector('text=ask a parent', { timeout: 5000 })
  await page.screenshot({ path: 'shots/chores.png' })
  await page.keyboard.press('Escape').catch(() => {})
  await page.mouse.click(40, 300) // dismiss dialog via backdrop

  // 8. grant it in settings
  await page.getByLabel('Settings').click()
  await sheet().getByRole('button', { name: 'Chores', exact: true }).click()
  await page.waitForSelector('text=Waiting for approval', { timeout: 5000 })
  await page.getByRole('button', { name: 'Grant', exact: true }).click()
  await page.waitForSelector('text=Waiting for approval', { state: 'detached', timeout: 5000 })

  console.log('CHORES E2E PASS: quick-add details persisted; chore checked; stars awarded; reward redeemed and granted')
} finally {
  await app.close()
  rmSync(userData, { recursive: true, force: true })
}
