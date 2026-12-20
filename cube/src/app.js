import { create, pick, recipe, angle, child, names, clamp } from './gpu.js'
import { base, film, length, ease, mix } from './path.js'
const $ = (s) => document.getElementById(s)
const canvas = $('screen'),
  music = $('sound')
const pauseIcon = $('symbol').getAttribute('d'),
  playIcon = 'M6 3l15 9-15 9z'
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const render = location.search.includes('render')
const phone = matchMedia('(pointer:coarse)').matches
const mod = (q, k) => ((q % k) + k) % k
const deviceSmall = () => innerHeight < 600 || innerWidth < 700
const ratio = () => canvas.width / canvas.height
const nearestAngle = (from, to) => from + mod(to - from + 180, 360) - 180
const span = () => Math.max(ratio(), 1 / ratio())
const fullScale = () => span() * 514
const standard = () => {
  if (innerWidth <= 670 && innerWidth < innerHeight)
    return clamp((innerHeight - 303) / (innerWidth * 0.78), 0.61, 1.055)
  return innerHeight < 540 ? 0.88 : deviceSmall() ? 1.02 : 1.038
}
function control(id, val) {
  let input = $(id)
  input.value = val
  input.style.setProperty('--pct', (100 * input.value) / input.max + '%')
}
function loaded(n) {
  $('line').firstChild.style.width = (100 * n) / 16 + '%'
  $('load').querySelector('p').textContent =
    n === 16 ? 'Building the cube' : Math.round((n * 100) / 16) + '%  ·  Loading the films'
}
function error(e) {
  console.error(e)
  $('load').classList.remove('gone')
  $('load').querySelector('p').innerHTML =
    'The cube needs WebGL 2. <a href="?lite">Try lighter graphics</a> or <a href="https://github.com/gokayfem/hyper/releases/download/prism-v1/Prism.mp4">watch the film</a>.'
}

window.ready = (async () => {
  const lite =
    !!window.films[1] && (location.search.includes('lite') || phone || navigator.deviceMemory <= 4)
  const gpu = await create(canvas, window.source, [lite, window.films[+lite]], loaded)
  if (render) {
    window.view = { ...gpu, base, film, recipe, pick, child }
    gpu.resize(1440, 900)
    gpu.draw(base())
    return true
  }
  let p = { ...base(), zoom: standard() },
    sequence = false,
    playing = !reduced,
    changed = true
  let history = [],
    anim = null,
    paused = false,
    rawTime = 0,
    quiet,
    clock = performance.now(),
    moment = 0
  let spinRate = 0,
    auto = !reduced
  const center = () => pick(p, 0.5, 0.5, canvas.width, canvas.height)
  const tileRoot = (h) => child(h, p.root, h.face === p.cutFace ? Math.round(p.cut * 256) : 0)
  function resize() {
    let w = canvas.clientWidth,
      h = canvas.clientHeight
    let d = Math.min(devicePixelRatio || 1, Math.sqrt((lite ? 1250000 : 2650000) / (w * h)))
    gpu.resize(Math.round(w * d), Math.round(h * d))
    changed = true
  }
  function show() {
    const z = p.zoom
    control('time', p.t)
    control('world', p.w)
    control('depth', Math.round(p.cut * 256))
    $('timeOut').textContent = p.t.toFixed(2) + 's'
    $('wOut').textContent = p.w.toFixed(2)
    $('zOut').textContent = String(Math.round(p.cut * 256)).padStart(3, '0')
    $('scale').textContent = (z < 10 ? z.toFixed(1) : Math.round(z)) + '×'
    $('symbol').setAttribute('d', playing ? pauseIcon : playIcon)
    $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play')
    $('back').hidden = !history.length
    const mode = z < 2.3 ? 'cube' : z < 180 ? 'grid' : 'tile'
    for (let n of ['cube', 'grid', 'tile']) $(n).setAttribute('aria-pressed', n === mode)
    document.body.classList.toggle('inspect', mode !== 'cube')
    const h = center()
    let msg = '393,216 moving tiles',
      tip = phone ? 'Drag to orbit · Tap to zoom' : 'Drag to orbit · Click a face to zoom'
    if (p.cut > 0 && mode === 'cube') {
      msg = 'Depth ' + Math.round(p.cut * 256) + ' / 255'
      tip = 'Drag to inspect the cross section'
    }
    if (mode !== 'cube') {
      tip = mode === 'grid' ? 'Drag to pan · Select a tile' : 'Enter this tile to build another cube'
      if (h)
        msg =
          names[tileRoot(h).tag[0] % 24] +
          '  /  ' +
          String(h.i + 1).padStart(3, '0') +
          ' × ' +
          String(h.j + 1).padStart(3, '0')
    }
    if (history.length) msg = 'Level ' + (history.length + 1) + '   ·   ' + msg
    $('where').textContent = msg
    $('tip').textContent = tip
    changed = true
  }
  function cancel() {
    auto = false
    spinRate = 0
    if (anim) {
      p.reveal = 1
      anim = null
    }
  }
  function go(target, duration = 0.8, callback) {
    const old = { ...p }
    let dest = { ...p, ...target }
    dest.yaw = nearestAngle(old.yaw, dest.yaw)
    anim = { old, dest, duration: reduced ? 0.045 : duration, callback, start: performance.now() }
    auto = false
    spinRate = 0
    changed = true
  }
  function step(now) {
    const { old, dest, start, duration, callback } = anim
    let q = clamp((now - start) / (duration * 1e3), 0, 1),
      f = ease(q)
    let inwards = dest.zoom > old.zoom
    let k = inwards ? ease(q * 1.65) : ease((q - 0.38) / 0.62)
    let tune = Math.abs(dest.yaw - old.yaw) + Math.abs(dest.pitch - old.pitch) > 0.25
    let u = tune ? k : f
    let v = inwards ? ease((q - 0.18) / 0.82) : ease(q * 1.21)
    if (!tune) v = f
    p.yaw = mix(old.yaw, dest.yaw, u)
    p.pitch = mix(old.pitch, dest.pitch, u)
    p.zoom = Math.exp(mix(Math.log(old.zoom), Math.log(dest.zoom), v))
    const pan = inwards ? ease(q * 1.34) : ease((q - 0.22) / 0.78)
    p.x = mix(old.x, dest.x, pan)
    p.y = mix(old.y, dest.y, pan)
    for (let a of ['reveal', 'w', 'cut']) p[a] = mix(old[a], dest[a], f)
    if (q === 1) {
      p = { ...dest, t: p.t }
      anim = null
      if (callback) callback()
    }
    show()
  }
  function focus(h, scale, duration = 0.95, done = null) {
    if (!h) return
    let [yaw, pitch] = angle(h.face)
    go({ yaw, pitch, x: h.cx, y: h.cy, zoom: scale }, duration, done)
  }
  function home() {
    cancel()
    p = { ...base(), zoom: standard() }
    history = []
    show()
  }
  function overview() {
    cancel()
    go({ x: 0, y: 0, zoom: standard(), yaw: Math.round(p.yaw / 90) * 90 + 32, pitch: 21 }, 1.1)
  }
  function enter(h = center()) {
    if (!h) return
    cancel()
    const root = tileRoot(h)
    const prior = { ...p }
    const dive = () => {
      const max = fullScale()
      focus(h, max, p.zoom > 179 ? 0.9 : 2, () => {
        history.push(prior)
        p = { ...base(), t: p.t, yaw: 0, pitch: 0, root, reveal: 0, zoom: max / 256 }
        go({ yaw: 31, pitch: 19, zoom: standard(), reveal: 1 }, 2.2)
      })
    }
    if (p.zoom < 6) focus(h, 40, 1.28, dive)
    else dive()
  }
  function zoom(f, u = 0.5, v = 0.5) {
    if (sequence) return
    if (anim && p.zoom < 2.3 && anim.dest.zoom > 2.3) return
    let h = pick(p, u, v, canvas.width, canvas.height) || center()
    const z = clamp(p.zoom * f, 0.74, fullScale())
    if (!h) return
    if (p.zoom <= 2.32 && f > 1) {
      const [y, b] = angle(h.face)
      if (Math.abs(nearestAngle(p.yaw, y) - p.yaw) + Math.abs(p.pitch - b) > 0.1) {
        cancel()
        focus(h, Math.max(3.2, z), 0.46)
        return
      }
    }
    cancel()
    if (p.zoom > 2.32 && z <= 2.32) {
      overview()
      return
    }
    let dz = 1 - p.zoom / z
    p.x = clamp(p.x + dz * (h.x - p.x), -0.997, 0.997)
    p.y = clamp(p.y + dz * (h.y - p.y), -0.997, 0.997)
    p.zoom = z
    if (z <= 2.32) {
      p.x *= 0.4
      p.y *= 0.4
    }
    show()
  }
  function applyTime() {
    playing = !playing
    show()
  }
  $('play').onclick = applyTime
  $('home').onclick = home
  $('cube').onclick = overview
  $('grid').onclick = () => {
    cancel()
    focus(center(), 55)
  }
  $('tile').onclick = () => {
    cancel()
    focus(center(), 385, 1.5)
  }
  $('enter').onclick = () => enter()
  $('back').onclick = () => {
    cancel()
    if (history.length) p = { ...history.pop(), t: p.t }
    show()
  }
  $('plus').onclick = () => zoom(2.1)
  $('minus').onclick = () => zoom(0.5)
  $('time').oninput = (e) => {
    cancel()
    playing = false
    p.t = +e.target.value
    show()
  }
  $('world').oninput = (e) => {
    cancel()
    p.w = +e.target.value
    if (p.zoom > 9) {
      p.zoom = 2.48
      p.x = 0
      p.y = 0
    }
    show()
  }
  $('depth').oninput = (e) => {
    cancel()
    if (p.cut === 0) p.cutFace = center()?.face || 0
    if (p.zoom > 1.6) {
      p.zoom = standard()
      p.x = p.y = 0
    }
    p.centerCut = true
    p.cut = +e.target.value / 256
    show()
  }
  const full = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
  if (document.fullscreenEnabled) $('full').onclick = full
  else $('full').hidden = true
  const fingers = new Map()
  let dist = 0
  canvas.onpointerdown = (e) => {
    if (sequence) {
      wake()
      return
    }
    if (e.button !== 0) return
    cancel()
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, [e.clientX, e.clientY])
    dist = fingers.size === 1 ? 0 : 16
  }
  function point(x, y) {
    let r = canvas.getBoundingClientRect()
    return [(x - r.left) / r.width, (y - r.top) / r.height]
  }
  canvas.onpointermove = (e) => {
    if (sequence) {
      wake()
      return
    }
    if (!fingers.has(e.pointerId)) return
    const old = fingers.get(e.pointerId),
      x = e.clientX,
      y = e.clientY
    let dx = x - old[0],
      dy = y - old[1]
    dist += Math.hypot(dx, dy)
    if (fingers.size > 1) {
      const q = [...fingers].find(([id]) => id !== e.pointerId)[1]
      let a = Math.hypot(q[0] - old[0], q[1] - old[1]),
        b = Math.hypot(q[0] - x, q[1] - y)
      if (Math.min(a, b) > 8) zoom(b / a, ...point((q[0] + x) / 2, (q[1] + y) / 2))
    } else if (p.zoom < 2.32) {
      p.yaw -= (dx * 205) / Math.min(canvas.clientWidth, 880)
      p.pitch = clamp(p.pitch + (dy * 196) / canvas.clientHeight, -90, 90)
      spinRate = -dx * 0.08
    } else {
      const step = (2 * 6.04) / (Math.min(canvas.clientWidth, canvas.clientHeight) * p.zoom * 3.16)
      p.x = clamp(p.x - step * dx, -0.997, 0.997)
      p.y = clamp(p.y + step * dy, -0.997, 0.997)
    }
    fingers.set(e.pointerId, [x, y])
    show()
  }
  canvas.onpointerup = (e) => {
    if (!fingers.has(e.pointerId)) return
    fingers.delete(e.pointerId)
    if (dist > 5 || fingers.size) return
    const h = pick(p, ...point(e.clientX, e.clientY), canvas.width, canvas.height)
    if (!h) {
      overview()
      return
    }
    if (p.zoom < 2.32) focus(h, 54, 1.6)
    else if (p.zoom < 180) focus(h, 395, 0.97)
    else enter(h)
  }
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => fingers.delete(e.pointerId)
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom(
      Math.exp(clamp(-e.deltaY * (e.ctrlKey ? 0.013 : 0.002), -0.54, 0.54)),
      ...point(e.clientX, e.clientY),
    )
  }
  function wake() {
    $('cinema').classList.remove('quiet')
    clearTimeout(quiet)
    if (!paused && sequence) quiet = setTimeout(() => $('cinema').classList.add('quiet'), 1900)
  }
  function setPlayback(on) {
    paused = !on
    if (on) {
      if (rawTime >= length - 0.02) rawTime = 0
      music.currentTime = rawTime
      music.play().catch(() => {})
    } else music.pause()
    $('symbol2').setAttribute('d', paused ? playIcon : pauseIcon)
    $('stop').setAttribute('aria-label', paused ? 'Play film' : 'Pause film')
    wake()
    changed = true
  }
  function cinema(on) {
    cancel()
    sequence = on
    document.body.classList.toggle('cinema', on)
    $('hud').hidden = on
    $('cinema').hidden = !on
    resize()
    if (on) {
      history = []
      rawTime = 0
      playing = false
      setPlayback(true)
    } else {
      setPlayback(false)
      if (p.root.id >= 0) history.push({ ...base(), zoom: standard() })
      p.reveal = 1
      p.centerCut = true
      show()
    }
  }
  $('tour').onclick = () => cinema(true)
  $('explore').onclick = () => cinema(false)
  $('cinema').onpointermove = wake
  $('stop').onclick = () => setPlayback(paused)
  $('seek').oninput = (e) => {
    rawTime = +e.target.value
    music.currentTime = rawTime
    wake()
    changed = true
  }
  $('mute').onclick = () => {
    music.muted = !music.muted
    $('mute').textContent = music.muted ? 'Unmute' : 'Mute'
    wake()
  }
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (e.key === 'Escape') {
      if (sequence) cinema(false)
      else if (p.zoom > 2.32) overview()
      else if (history.length) $('back').click()
      return
    }
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
      e.preventDefault()
      if (sequence) setPlayback(paused)
      else applyTime()
      return
    }
    if (e.code === 'KeyF' && document.fullscreenEnabled) full()
    if (sequence) return
    if (e.code === 'KeyR') home()
    if (e.code === 'Enter' && e.target.tagName !== 'BUTTON') enter()
    if (['1', '2', '3'].includes(e.key)) $(['cube', 'grid', 'tile'][Number(e.key) - 1]).click()
    if (e.target.tagName === 'INPUT') return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      cancel()
      playing = false
      p.t = mod(p.t + (e.key === 'ArrowLeft' ? -1 : 1) / 24, 29)
      show()
    }
  })
  const loop = (now) => {
    let dt = Math.min(0.1, (now - clock) * 0.001)
    clock = now
    if (sequence) {
      if (!paused) {
        rawTime = music.paused ? rawTime + dt : music.currentTime
        if (rawTime >= length - 0.022) {
          rawTime = length
          setPlayback(false)
        }
        changed = true
      }
      p = film(rawTime, ratio())
      control('seek', rawTime)
      $('stamp').textContent = '00:' + String(Math.floor(rawTime)).padStart(2, '0')
    } else {
      if (playing) {
        p.t = mod(p.t + dt, 29)
        changed = true
        control('time', p.t)
        $('timeOut').textContent = p.t.toFixed(2) + 's'
        if (auto) {
          moment += dt
          p.yaw = 34 + 14 * Math.sin(moment * 0.22)
          p.pitch = 22 + 5 * Math.sin(moment * 0.29)
        }
      }
      if (!fingers.size && !anim && Math.abs(spinRate) > 0.005) {
        p.yaw += spinRate * dt * 60
        spinRate *= Math.pow(0.89, dt * 60)
        changed = true
      }
      if (anim) step(now)
    }
    if (changed) {
      gpu.draw(p)
      changed = false
    }
    requestAnimationFrame(loop)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && sequence) setPlayback(false)
  })
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    error(Error('Context lost'))
  })
  addEventListener('resize', resize)
  resize()
  show()
  loop(performance.now())
  requestAnimationFrame(() => $('load').classList.add('gone'))
  return true
})().catch((e) => {
  error(e)
  return false
})
