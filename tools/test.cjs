const { chromium } = require('playwright-core'),
  fs = require('fs'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('url')
;(async () => {
  const b = await chromium.launch({
    channel: process.env.BROWSER || 'chrome',
    headless: true,
    args: [
      '--disk-cache-size=1',
      '--disable-background-timer-throttling',
      '--enable-unsafe-swiftshader',
    ],
  })
  try {
    fs.mkdirSync('qa', { recursive: true })
    let errors = []
    const base = process.argv[2] || pathToFileURL(process.cwd() + '/output/Hyper.html').href
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
      [844, 390],
    ]) {
      const p = await b.newPage({
        viewport: { width, height },
        isMobile: width < 1000,
        hasTouch: width < 1000,
        reducedMotion: 'reduce',
      })
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text())
        else if (e.text().includes('ANGLE')) console.log(e.text())
      })
      await p.goto(base, { waitUntil: 'load', timeout: 60000 })
      assert(await p.evaluate(() => window.ready), 'Renderer startup failed ' + errors.join(','))
      const snap = async (n) => {
        await p.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
        )
        await p.screenshot({ type: 'jpeg', quality: 92, path: 'qa/' + width + '-' + n + '.jpg' })
      }
      await p.waitForTimeout(450)
      await snap('home')
      const set = async (id, val) =>
        p.locator('#' + id).evaluate((e, x) => {
          e.value = x
          e.dispatchEvent(new Event('input'))
        }, val)
      assert.equal(await p.evaluate(() => document.body.scrollWidth), width)
      await p.locator('#run').click()
      await p.waitForTimeout(240)
      await p.locator('#run').click()
      assert((await p.locator('#clock').inputValue()) !== '4.95')
      await set('clock', 6.1)
      await set('reality', 3)
      await snap('forest')
      assert.match(await p.locator('#place').textContent(), /Overgrowth/)
      await p.mouse.move(width * 0.42, height * 0.38)
      await p.mouse.down()
      await p.mouse.move(width * 0.31, height * 0.29, { steps: 5 })
      await p.mouse.up()
      await p.mouse.wheel(0, -120)
      await snap('orbit')
      for (let n of [1, 2, 3]) {
        await p.locator('[data-mode="' + n + '"]').click()
        await snap('view' + n)
        await set('extra', 0.65)
        assert.equal(await p.locator('#extra').inputValue(), '0.65')
      }
      await p.locator('#tour').click()
      await p.waitForFunction(
        () => {
          const track = document.getElementById('music')
          return track.currentTime > 0.08 && !track.paused
        },
        null,
        { timeout: 15000 },
      )
      const audio = await p
        .locator('#music')
        .evaluate((a) => ({ time: a.currentTime, playing: !a.paused }))
      console.log('Playback', width, audio)
      assert(audio.time > 0 && audio.playing)
      await p.locator('#pauseFilm').click()
      await set('seek', 24.9)
      await snap('film')
      await p.locator('#exit').click()
      assert(await p.locator('#panel').isVisible())
      assert.equal(await p.locator('#run').getAttribute('aria-label'), 'Play')
      await p.locator('#reset').click()
      await p.close()
    }
    assert.deepEqual(errors, [])
    console.log('All viewport and interaction checks passed.')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
