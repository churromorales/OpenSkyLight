import assert from 'node:assert/strict'
import { launchApp, newUserData, cleanupUserData } from './e2e-lib.mjs'

const userData = newUserData('osl-dashboard-')
let running
try {
  running = await launchApp({ userData })
  const { page } = running
  await page.setViewportSize({ width: 1200, height: 800 })
  const invoke = async (channel, payload) => {
    const result = await page.evaluate(([ch, input]) => window.osl.invoke(ch, input), [channel, payload])
    assert.equal(result.ok, true, JSON.stringify(result))
    return result.data
  }
  for (const [name, color, balance] of [['Ojas', '#e2d3de', 123], ['Uma', '#c0dfdc', 178]]) {
    const person = await invoke('people:create', { name, color, role: 'child' })
    await invoke('stars:setBalance', { personId: person.id, balance })
    for (const title of ['Clear the table', 'Water the plants']) {
      await invoke('chores:create', { title, personId: person.id, starsValue: 2, recurrence: { freq: 'daily' } })
    }
  }
  await page.locator('.home-person-card').first().waitFor()
  assert.equal(await page.locator('.home-person-card').count(), 2)
  assert.equal(await page.locator('.home-week-day').count(), 7)
  assert.equal(await page.getByRole('button', { name: 'Month', exact: true }).count(), 0)
  await page.waitForFunction(() => document.querySelector('.home-star-badge')?.textContent.includes('123'))
  await page.waitForFunction(() => {
    const brief = document.querySelector('[data-tile-type="dailyBrief"]')?.getBoundingClientRect()
    return brief && brief.right <= window.innerWidth
  })
  await page.waitForFunction(() => !document.querySelector('.home-brief')?.textContent.includes('Loading league news'), null, { timeout: 20000 })
  await page.screenshot({ path: 'shots/home-dashboard-1200.png' })
  await page.getByRole('button', { name: 'Open Premier League scores and headlines' }).click()
  await page.getByRole('dialog', { name: 'Premier League' }).waitFor()
  await page.getByText('Latest headlines', { exact: true }).waitFor({ timeout: 20000 })
  const leagueHeadlines = page.locator('.league-headlines > button')
  if (await leagueHeadlines.count()) {
    await leagueHeadlines.first().click()
    await page.getByRole('button', { name: '‹ Back to headlines', exact: true }).waitFor()
    await page.waitForFunction(() => !document.querySelector('.news-article')?.textContent.includes('Loading article'), null, { timeout: 20000 })
    await page.getByRole('button', { name: '‹ Back to headlines', exact: true }).click()
  }
  await page.screenshot({ path: 'shots/premier-league-dialog.png' })
  await page.locator('[data-league-backdrop]').click({ position: { x: 4, y: 4 } })
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  await page.getByRole('button', { name: 'Open kid-safe news', exact: true }).click()
  await page.getByRole('dialog', { name: 'Kid-safe news', exact: true }).waitFor()
  await page.getByText('Latest headlines', { exact: true }).waitFor({ timeout: 20000 })
  const kidsHeadlines = page.locator('.league-headlines > button')
  if (await kidsHeadlines.count()) {
    await kidsHeadlines.first().click()
    await page.getByRole('button', { name: '‹ Back to headlines', exact: true }).waitFor()
    await page.waitForFunction(() => !document.querySelector('.news-article')?.textContent.includes('Loading article'), null, { timeout: 20000 })
    assert.equal(/&#(?:x[0-9a-f]+|\d+);/i.test(await page.locator('.news-article').innerText()), false, 'article entities should be decoded')
    const reader = page.locator('.league-dialog')
    const overflows = await reader.evaluate((element) => element.scrollHeight > element.clientHeight + 20)
    if (overflows) {
      const bounds = await reader.boundingBox()
      const session = await page.context().newCDPSession(page)
      await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
      const x = bounds.x + bounds.width / 2
      const y = bounds.y + bounds.height * 0.7
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 180 }] })
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await page.waitForFunction(() => document.querySelector('.league-dialog').scrollTop > 40)
      await session.send('Emulation.setTouchEmulationEnabled', { enabled: false })
      await session.detach()
      await reader.evaluate((element) => { element.scrollTop = 0 })
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x, y - 180, { steps: 12 })
      await page.mouse.up()
      assert.ok(await reader.evaluate((element) => element.scrollTop >= 170), 'mouse-emulated touchscreen drags scroll the article')
    }
    await page.screenshot({ path: 'shots/newsround-article.png' })
  }
  await page.locator('[data-league-backdrop]').click({ position: { x: 4, y: 4 } })
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  await page.getByRole('button', { name: 'Sleep display' }).click()
  await page.locator('.z-\\[90\\]').waitFor()
  await page.mouse.click(600, 400)
  await page.locator('.z-\\[90\\]').waitFor({ state: 'detached' })
  assert.equal((await invoke('settings:getAll')).sleep.enabled, false)
  console.log('PASS dashboard: 1200×800 layout, star badges, both news modals with backdrop dismissal, manual sleep and wake')
} finally {
  await running?.app.close()
  cleanupUserData(userData)
}
