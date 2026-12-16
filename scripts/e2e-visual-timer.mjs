import assert from 'node:assert/strict'
import { launchApp, newUserData, cleanupUserData } from './e2e-lib.mjs'

const userData = newUserData('osl-visual-timer-')
let running
try {
  running = await launchApp({ userData })
  const { page } = running
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const trackAudio = () => {
    window.__timerAudioStarts = 0
    const Audio = window.AudioContext
    window.AudioContext = class extends Audio {
      createOscillator() {
        const oscillator = super.createOscillator()
        const start = oscillator.start.bind(oscillator)
        oscillator.start = (...args) => { window.__timerAudioStarts++; return start(...args) }
        return oscillator
      }
      createBufferSource() {
        const source = super.createBufferSource()
        const start = source.start.bind(source)
        source.start = (...args) => { window.__timerAudioStarts++; return start(...args) }
        return source
      }
    }
  }
  await page.addInitScript(trackAudio)
  await page.evaluate(trackAudio)
  await page.evaluate(async () => {
    await window.osl.invoke('settings:set', { patch: { theme: 'light' } })
  })
  await page.waitForFunction(() => !document.documentElement.classList.contains('dark'))
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.getByRole('button', { name: 'Open timers', exact: true }).click()
  const panel = page.getByRole('dialog', { name: 'Timers', exact: true })
  await panel.waitFor()
  for (const name of ['Gentle rings', 'Wind chimes', 'Kitchen bell', 'Arcade', 'Fart', 'Dog bark', 'Cat meow', 'Duck quack']) {
    const before = await page.evaluate(() => window.__timerAudioStarts)
    await panel.getByRole('button', { name: `Preview ${name}`, exact: true }).click()
    await page.waitForFunction((count) => window.__timerAudioStarts > count, before)
    assert.ok(await page.evaluate(() => window.__timerAudioStarts) > before, `${name} schedules real audio`)
  }
  await panel.getByRole('button', { name: 'Choose Duck quack', exact: true }).click()
  await panel.getByRole('button', { name: 'Preview Duck quack', exact: true }).click()
  assert.ok(await page.evaluate(() => window.__timerAudioStarts > 0), 'preview schedules real Web Audio')
  const volume = panel.getByLabel('Alarm volume', { exact: true })
  await volume.press('End')
  for (let i = 0; i < 5; i++) await volume.press('ArrowLeft')
  await panel.getByLabel('Timer name', { exact: true }).fill('Tea')
  await panel.getByLabel('Minutes', { exact: true }).fill('0')
  await panel.getByLabel('Seconds', { exact: true }).fill('10')
  await panel.getByRole('button', { name: 'Start timer', exact: true }).click()
  const timer = panel.locator('[data-countdown]').first()
  await timer.getByRole('button', { name: 'Pause Tea', exact: true }).click()
  const pausedTime = await timer.locator('[data-remaining]').textContent()
  await page.reload()
  await page.locator('[data-app-ready="true"]').waitFor()
  await page.getByRole('button', { name: 'Open timers', exact: true }).click()
  assert.equal(await panel.getByRole('button', { name: 'Choose Duck quack', exact: true }).getAttribute('aria-pressed'), 'true')
  assert.equal(await panel.getByLabel('Alarm volume', { exact: true }).inputValue(), '75')
  assert.equal(await timer.locator('[data-remaining]').textContent(), pausedTime)
  await timer.getByRole('button', { name: 'Resume Tea', exact: true }).click()
  await timer.getByRole('button', { name: 'Add a minute to Tea', exact: true }).click()
  await page.screenshot({ path: 'shots/visual-timer-light-1280.png', animations: 'disabled' })
  await panel.getByRole('button', { name: 'Close timers', exact: true }).click()
  await page.getByRole('button', { name: 'Lists', exact: true }).click()
  await page.evaluate(() => window.osl.invoke('kiosk:previewScreensaver'))
  await page.locator('.z-\\[80\\]').waitFor()
  await page.clock.install({ time: Date.now() })
  await page.clock.fastForward(72_000)
  const alert = page.getByRole('alertdialog', { name: 'Time’s up!', exact: true })
  await alert.waitFor()
  await alert.getByText('Tea', { exact: true }).waitFor()
  assert.ok(await page.evaluate(() => window.__timerAudioStarts > 0), 'completion schedules audio away from Home')
  await alert.getByRole('button', { name: 'Run again', exact: true }).click()
  await alert.waitFor({ state: 'detached' })
  await page.locator('.z-\\[80\\]').click({ position: { x: 5, y: 5 } })
  await page.getByRole('button', { name: 'Open timers', exact: true }).click()
  await panel.locator('[data-countdown]').waitFor()
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.evaluate(async () => {
    await window.osl.invoke('settings:set', { patch: { theme: 'dark' } })
  })
  await page.waitForFunction(() => document.documentElement.classList.contains('dark'))
  await page.screenshot({ path: 'shots/visual-timer-dark-1920.png', animations: 'disabled' })
  // More than one finished timer is presented in deadline order, one alarm at a time.
  await panel.getByRole('button', { name: 'Choose Cat meow', exact: true }).click()
  await panel.getByLabel('Timer name', { exact: true }).fill('Snack')
  await panel.getByLabel('Minutes', { exact: true }).fill('0')
  await panel.getByLabel('Seconds', { exact: true }).fill('10')
  await panel.getByRole('button', { name: 'Start timer', exact: true }).click()
  assert.equal(await panel.locator('[data-countdown]').count(), 2)
  await panel.getByRole('button', { name: 'Close timers', exact: true }).click()
  await page.clock.fastForward(12_000)
  await alert.getByText('Snack', { exact: true }).waitFor()
  await page.clock.fastForward(60_000)
  await alert.getByText(/1 more finished/).waitFor()
  await alert.getByRole('button', { name: 'Stop', exact: true }).click()
  await alert.getByText('Tea', { exact: true }).waitFor()
  await alert.getByRole('button', { name: 'Stop', exact: true }).click()
  await alert.waitFor({ state: 'detached' })
  await page.getByRole('button', { name: 'Open timers', exact: true }).click()
  await panel.locator('[data-countdown]').waitFor({ state: 'detached' })
  assert.deepEqual(errors, [])
  console.log('PASS visual timer: header, sound/volume persistence, pause/reload/resume, extension, screensaver completion, repeat, queued alarms, themes')
} catch (error) {
  if (running?.page) await running.page.screenshot({ path: 'shots/visual-timer-failure.png' }).catch(() => {})
  throw error
} finally {
  await running?.app.close()
  cleanupUserData(userData)
}
