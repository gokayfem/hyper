import { engine } from './engine.js'
import { shot, DURATION, realms } from './timeline.js'
const $ = (id) => document.getElementById(id)
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const phone = matchMedia('(pointer: coarse)').matches
const loading = $('loading'),
  canvas = $('stage'),
  music = $('music')
const playPath = 'M5 3l16 9-16 9z',
  pausePath = 'M5 4h5v16H5zm9 0h5v16h-5z'
const buttons = Array.from(document.querySelectorAll('[data-mode]'))
const range = (id, value) => {
  let el = $(id)
  el.value = value
  el.style.setProperty('--pct', (100 * (el.value - el.min)) / (el.max - el.min) + '%')
}
const pad = (n) => String(Math.floor(n)).padStart(2, '0')
const renderFlag = location.search.includes('render')
window.ready = (async () => {
  const game = await engine(canvas, location.search.includes('hq'))
  if (renderFlag) {
    window.game = game
    window.shot = (t) => game.frame(t, shot)
    game.resize(1120, 630)
    game.render()
    loading.hidden = true
    $('shell').hidden = true
    return true
  }
  const defaults = () => ({
    az: 0,
    r: 6.55,
    x: -0.14,
    z: 0,
    y: 0.75,
    aim: 1.25,
    fov: 41,
    t: 4.95,
    w: 0,
    cut: -20,
    spread: 0,
    stack: 0,
    volume: 0,
  })
  let current = defaults(),
    mode = 0,
    playing = !reduced,
    filming = false,
    moving = true,
    dir = 1
  let last = performance.now(),
    changed = true,
    hiddenTimer,
    quietTimer,
    filmClock = 0,
    shifting = false
  const hintMessages = [
    phone
      ? 'Drag to orbit · Pinch to zoom · Two fingers to pan'
      : 'Drag to orbit  ·  Scroll to zoom  ·  Shift-drag to pan',
    'The left side runs backward as the right side advances.',
    'Move W to slide six worlds across the room.',
    'Nine poses sampled 0.68 seconds apart.',
  ]
  const remember = () => {
    changed = true
  }
  function update() {
    let st = current
    $('clock').min = mode === 1 ? 5 : mode === 3 ? 2.72 : 0
    $('clock').max = mode === 3 ? 7.28 : 10
    range('clock', st.t)
    range('reality', st.w)
    $('stamp').textContent = st.t.toFixed(2) + ' s'
    $('place').textContent = realms[Math.round(st.w)] + '  ·  ' + st.w.toFixed(2)
    $('reality').setAttribute('aria-valuetext', $('place').textContent)
    $('direction').setAttribute('aria-pressed', dir < 0)
    $('playIcon').setAttribute('d', playing ? pausePath : playPath)
    $('run').setAttribute('aria-label', playing ? 'Pause' : 'Play')
    $('option').hidden = mode === 0
    if (mode !== 0) {
      let f = mode === 1 ? (st.cut + 3) / 6 : mode === 2 ? st.spread : st.stack
      range('extra', f)
      $('extraLabel').textContent = ['', 'Slice position', 'Spatial blend', 'Pose spacing'][mode]
      $('extraVal').textContent = mode === 1 ? st.cut.toFixed(2) + ' m' : Math.round(100 * f) + '%'
    }
    buttons.forEach((el, i) => el.setAttribute('aria-pressed', i === mode))
    $('hint').textContent = hintMessages[mode]
    $('hint').style.opacity = '1'
    clearTimeout(hiddenTimer)
    hiddenTimer = setTimeout(() => ($('hint').style.opacity = '0'), 6500)
    remember()
  }
  function choose(i) {
    mode = i
    current = defaults()
    dir = 1
    playing = false
    if (mode === 1)
      Object.assign(current, { t: 9.66, cut: -0.36, r: 7.4, az: 4, y: 1.19, aim: 1.22, x: -0.41 })
    if (mode === 2)
      Object.assign(current, { t: 6.36, w: 3.12, spread: 0.94, r: 6.86, y: 1.28, aim: 1.32, az: -4 })
    if (mode === 3)
      Object.assign(current, {
        t: 5.14,
        w: 2.38,
        r: 13.54,
        y: 3.94,
        az: 9,
        aim: 1.16,
        volume: 1,
        stack: 0.98,
        fov: 46,
      })
    update()
  }
  buttons.forEach((el, i) => (el.onclick = () => choose(i)))
  realms.forEach((n, i) => {
    const el = document.createElement('button')
    el.title = n
    el.setAttribute('aria-label', n)
    el.onclick = () => {
      current.w = i
      update()
    }
    document.querySelector('.marks').append(el)
  })
  $('clock').oninput = (e) => {
    playing = false
    current.t = +e.target.value
    delete current.other
    update()
  }
  $('reality').oninput = (e) => {
    current.w = +e.target.value
    update()
  }
  $('extra').oninput = (e) => {
    let v = +e.target.value
    if (mode === 1) current.cut = 6 * v - 3
    else if (mode === 2) current.spread = v
    else current.stack = v
    update()
  }
  $('run').onclick = () => {
    playing = !playing
    update()
  }
  $('direction').onclick = () => {
    dir *= -1
    playing = true
    update()
  }
  $('reset').onclick = () => choose(mode)
  const full = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
  if (!document.fullscreenEnabled) $('full').hidden = true
  else $('full').onclick = full
  function resize() {
    const ratio = Math.min(
      devicePixelRatio || 1,
      Math.sqrt((phone ? 1160000 : 2304000) / (innerWidth * innerHeight)),
    )
    game.resize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio))
    remember()
  }
  addEventListener('resize', resize)
  const pan = (dx, dy) => {
    let a = (current.az * Math.PI) / 180,
      k = (current.r / innerHeight) * 0.71
    current.x = clamp(current.x - dx * k * Math.cos(a), -2.7, 2.7)
    current.z = clamp(current.z + dx * k * Math.sin(a), -2.7, 2.7)
    let shift = clamp(dy * k, -current.aim + 0.15, 3.8 - current.aim)
    current.aim += shift
    current.y = clamp(current.y + shift, 0.15, 8)
  }
  const zoom = (n) => {
    current.r = clamp(current.r * n, 1.45, mode === 3 ? 20 : 8.22)
    remember()
  }
  const drag = new Map()
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerdown = (e) => {
    if (filming) {
      showFilm()
      return
    }
    canvas.setPointerCapture(e.pointerId)
    drag.set(e.pointerId, [e.clientX, e.clientY])
    shifting = e.button === 2 || e.shiftKey
    $('hint').style.opacity = 0
  }
  canvas.onpointermove = (e) => {
    if (filming) {
      showFilm()
      return
    }
    if (!drag.has(e.pointerId)) return
    const old = drag.get(e.pointerId),
      dx = e.clientX - old[0],
      dy = e.clientY - old[1]
    if (drag.size > 1) {
      let q = Array.from(drag).find(([k]) => k !== e.pointerId)[1]
      let prev = Math.hypot(q[0] - old[0], q[1] - old[1]),
        now = Math.hypot(q[0] - e.clientX, q[1] - e.clientY)
      if (prev > 6 && now > 6) zoom(prev / now)
      pan(dx * 0.5, dy * 0.5)
    } else if (shifting || e.shiftKey) pan(dx, dy)
    else {
      current.az -= (dx * 270) / Math.min(innerWidth, 1140)
      current.y = clamp(current.y + (dy * 7) / innerHeight, 0.105, 8)
    }
    drag.set(e.pointerId, [e.clientX, e.clientY])
    remember()
  }
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      (e) => drag.delete(e.pointerId)
  canvas.onwheel = (e) => {
    e.preventDefault()
    if (!filming) zoom(Math.exp(clamp(e.deltaY * 0.0011, -0.3, 0.3)))
  }
  function showFilm() {
    $('theater').classList.remove('quiet')
    clearTimeout(quietTimer)
    if (moving) quietTimer = setTimeout(() => $('theater').classList.add('quiet'), 2300)
  }
  function setPlay(yes) {
    moving = yes
    if (yes) {
      if (filmClock >= DURATION - 0.02) filmClock = 0
      music.currentTime = filmClock
      music.play().catch(() => {})
    } else music.pause()
    $('playFilmIcon').setAttribute('d', yes ? pausePath : playPath)
    $('pauseFilm').setAttribute('aria-label', yes ? 'Pause sequence' : 'Resume sequence')
    showFilm()
  }
  function tour(on) {
    filming = on
    $('panel').hidden = on
    $('theater').hidden = !on
    document.body.classList.toggle('cinema', on)
    if (on) {
      filmClock = 0
      playing = false
      setPlay(true)
    } else {
      setPlay(false)
      current = { ...defaults(), ...shot(filmClock) }
      mode = current.volume > 0.3 ? 3 : current.spread > 0.01 ? 2 : current.cut > -15 ? 1 : 0
      if (mode === 3) {
        current.volume = 1
        current.spread = 0
      } else current.volume = 0
      delete current.filmTime
      if (mode === 1) current.t = Math.max(current.t, 5)
      update()
    }
    remember()
  }
  $('theater').onpointermove = showFilm
  $('tour').onclick = () => tour(true)
  $('exit').onclick = () => tour(false)
  $('pauseFilm').onclick = () => setPlay(!moving)
  $('seek').oninput = (e) => {
    filmClock = +e.target.value
    music.currentTime = filmClock
    remember()
    showFilm()
  }
  $('sound').onclick = () => {
    music.muted = !music.muted
    $('sound').textContent = music.muted ? 'Unmute' : 'Mute'
    showFilm()
  }
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (e.code === 'Escape' && filming) {
      tour(false)
      return
    }
    if (e.code === 'KeyF' && document.fullscreenEnabled) full()
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
      e.preventDefault()
      if (filming) setPlay(!moving)
      else $('run').click()
    }
    if (filming || e.target.tagName === 'INPUT') return
    if (e.code === 'KeyR') choose(mode)
    if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
      playing = false
      delete current.other
      current.t = clamp(
        current.t + (e.code === 'ArrowRight' ? 1 : -1) / 24,
        +$('clock').min,
        +$('clock').max,
      )
      update()
    }
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      current.w = clamp(current.w + (e.code === 'ArrowUp' ? 0.05 : -0.05), 0, 5)
      update()
    }
  })
  function draw(now) {
    let dt = Math.min(0.075, (now - last) * 0.001)
    last = now
    if (filming) {
      if (moving) {
        filmClock = music.paused ? filmClock + dt : music.currentTime
        if (filmClock >= DURATION - 0.016) {
          filmClock = DURATION
          setPlay(false)
        }
        changed = true
      }
      current = { ...defaults(), ...shot(filmClock) }
      range('seek', filmClock)
      $('position').textContent = '00:' + pad(filmClock)
    } else if (playing) {
      current.t += dir * dt * 0.76
      delete current.other
      const lo = +$('clock').min,
        hi = +$('clock').max
      if (current.t >= hi || current.t < lo) {
        current.t = clamp(current.t, lo, hi)
        dir = current.t === hi ? -1 : 1
        $('direction').setAttribute('aria-pressed', dir < 0)
      }
      range('clock', current.t)
      $('stamp').textContent = current.t.toFixed(2) + ' s'
      changed = true
    }
    if (changed) {
      const v = { ...current }
      if (!filming && v.cut > -15 && v.other === undefined) v.other = 10 - v.t
      const aspect = innerWidth / innerHeight
      const portrait = aspect < 1
      const foot = filming ? 0 : Math.min(0.31, ($('panel').offsetHeight + 18) / innerHeight)
      v.fov = Math.max(
        v.fov,
        (Math.atan((Math.tan((v.fov * Math.PI) / 360) * (v.volume > 0.05 ? 1.72 : 1.16)) / aspect) *
          360) /
          Math.PI,
      )
      if (!filming) {
        v.aim -= foot * (portrait ? 0.77 : 0.65) * v.r * Math.tan((v.fov * Math.PI) / 360)
        const a = (v.az * Math.PI) / 180
        if (v.volume < 0.5)
          v.r = Math.min(
            v.r,
            (4.42 - Math.sign(Math.sin(a)) * v.x) / Math.max(0.01, Math.abs(Math.sin(a))),
            (8.2 - Math.sign(Math.cos(a)) * v.z) / Math.max(0.01, Math.abs(Math.cos(a))),
          )
      }
      game.render(v)
      changed = false
    }
    requestAnimationFrame(draw)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && filming) setPlay(false)
  })
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    $('status').innerHTML = 'Graphics paused. <a href="./">Reload the viewer</a>'
    loading.classList.remove('done')
  })
  resize()
  update()
  draw(performance.now())
  requestAnimationFrame(() => loading.classList.add('done'))
  return true
})().catch((e) => {
  console.error(e)
  $('status').innerHTML =
    'This scene needs WebGL 2. <a href="https://github.com/gokayfem/hyper/releases/download/v1.0.0/Hyper-Film.mp4">Watch the film</a>'
  return false
})
