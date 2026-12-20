const { chromium } = require('playwright-core'),
  fs = require('fs'),
  { pathToFileURL } = require('url'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER || 'chrome',
    args: [
      '--disk-cache-size=1',
      '--disable-background-timer-throttling',
      '--enable-unsafe-swiftshader',
    ],
  })
  try {
    let errors = []
    fs.mkdirSync('qa/ui', { recursive: true })
    const url = process.argv[2] || pathToFileURL(process.cwd() + '/output/Prism.html').href
    for (let [width, height] of [
      [1440, 900],
      [390, 844],
      [844, 390],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        isMobile: width !== 1440,
        hasTouch: width !== 1440,
        reducedMotion: 'reduce',
      })
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text())
        else if (e.text().includes('ANGLE')) console.log(e.text())
      })
      await p.goto(url, { timeout: 90000 })
      assert(await p.evaluate(() => window.ready), 'Viewer startup failed ' + errors.join(','))
      const snap = async (n) => {
        await p.waitForTimeout(205)
        await p.screenshot({ path: 'qa/ui/' + width + '-' + n + '.jpg', type: 'jpeg', quality: 92 })
      }
      const set = async (id, v) =>
        p.locator('#' + id).evaluate((e, s) => {
          e.value = s
          e.dispatchEvent(new Event('input'))
        }, v)
      await p.waitForTimeout(330)
      await snap('open')
      const s = await p.locator('#time').inputValue()
      await p.click('#play')
      await p.waitForTimeout(180)
      await p.click('#play')
      assert.notEqual(await p.locator('#time').inputValue(), s)
      await set('world', 0.55)
      await set('depth', 93)
      await snap('cut')
      await p.click('#home')
      await p.mouse.click(width * 0.48, height * 0.42)
      await snap('grid')
      assert.equal(await p.locator('#grid').getAttribute('aria-pressed'), 'true')
      await p.click('#tile')
      await snap('tile')
      assert.equal(await p.locator('#tile').getAttribute('aria-pressed'), 'true')
      await p.click('#enter')
      await p.waitForSelector('#back', { state: 'visible', timeout: 2500 })
      await snap('level')
      await p.click('#back')
      await p.click('#cube')
      await p.waitForTimeout(220)
      await p.click('#tour')
      await p.waitForFunction(() => document.querySelector('#sound').currentTime > 0.125, null, {
        timeout: 15000,
      })
      await p.click('#stop')
      await set('seek', 10)
      await snap('film')
      await p.click('#explore')
      assert(await p.locator('#hud').isVisible())
      await p.close()
      console.log('Verified controls', width, height)
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
