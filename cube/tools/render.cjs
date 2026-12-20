const { chromium } = require('playwright-core'),
  fs = require('fs'),
  { pathToFileURL } = require('url')
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--disk-cache-size=1',
      '--disable-background-timer-throttling',
      '--enable-unsafe-swiftshader',
    ],
  })
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
    p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 2400)))
    p.on('console', (e) => console.log(e.text().slice(0, 2200)))
    await p.goto(pathToFileURL(process.cwd() + '/output/Prism.html').href + '?render')
    await p.evaluate(() => window.ready)
    let width = Number(process.env.WIDTH || 1280),
      height = (width * 9) / 16
    await p.evaluate(([w, h]) => view.resize(w, h), [width, height])
    let frames = JSON.parse(process.argv[2] || '[{}]'),
      out = process.env.OUT || 'qa',
      start = Date.now()
    fs.mkdirSync(out, { recursive: true })
    if (typeof frames === 'number')
      frames = Array.from({ length: frames }, (_, i) => i + Number(process.env.START || 0))
    for (let i = 0; i < frames.length; i++) {
      let f = frames[i],
        n = String(typeof f == 'number' ? f : i).padStart(4, 0)
      let data = await p.evaluate(
        ([f, shutter]) => {
          let p =
            typeof f === 'number'
              ? view.film(shutter ? (Math.floor(f / 2) + (f % 2 ? 0.117 : -0.117)) / 24 : f / 24)
              : { ...view.base(), ...f }
          view.draw(p)
          const err = view.gl.getError()
          if (err) throw Error('WebGL error ' + err)
          return document.querySelector('canvas').toDataURL('image/jpeg', 0.98).split(',')[1]
        },
        [f, !!process.env.SHUTTER],
      )
      fs.writeFileSync(out + '/' + n + '.jpg', Buffer.from(data, 'base64'))
      if (i < 3 || i % 24 == 0 || i == frames.length - 1) console.log(n, Date.now() - start)
    }
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
