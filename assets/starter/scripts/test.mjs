import { chromium } from 'playwright'
import { preview } from 'astro'
import assert from 'node:assert/strict'
import rooms from '../src/chapters.json' with { type: 'json' }
const server = await preview({ server: { host: '127.0.0.1', port: 4339 } })
let browser
try {
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' })
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.goto('http://127.0.0.1:' + server.port + '/?at=0')
    await page.waitForSelector('main[data-ready="100"][data-mode="webgl"] canvas')
    for (const room of [...rooms, ...rooms.slice(0, -1).reverse()]) {
      await page.evaluate(
        (shot) => scrollTo(0, ((document.documentElement.scrollHeight - innerHeight) * shot) / 100),
        room.shot,
      )
      await page.waitForSelector('main[data-chapter="' + (rooms.indexOf(room) + 1) + '"]')
      await page.waitForTimeout(200)
      await page.screenshot({ path: 'tests/' + width + '-' + room.shot + '.jpg' })
    }
    await page.locator('button.menu').click()
    await page.locator('.info').first().click()
    await page.waitForSelector('.details[open]')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.details[open]', { state: 'hidden' })
    await page.keyboard.press('Escape')
    await page.waitForSelector('dialog[open]', { state: 'hidden' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForSelector('main[data-mode="stills"] img')
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser?.close()
  await server.stop()
}
