import { child, clamp } from './gpu.js'
export const root0 = { id: -1, tag: [0, 0, 1, 0] }
export const base = () => ({
  yaw: 34,
  pitch: 22,
  t: 1.2,
  w: 0,
  zoom: 1.11,
  cutFace: 0,
  cut: 0,
  x: 0,
  y: 0,
  root: root0,
  reveal: 1,
})
export const length = 32
export const mix = (a, b, f) => a + (b - a) * f
export const ease = (f) => clamp(f, 0, 1) ** 2 * (3 - 2 * clamp(f, 0, 1))
export const slide = (t, start, end) => ease((t - start) / (end - start))
// Frame the wolf in the tiger's forehead.
const i = 140,
  j = 114,
  cx = (i + 0.5) / 128 - 1,
  cy = 1 - (j + 0.5) / 128,
  inner = child({ face: 0, i, j }, root0)
export function film(s, aspect = 16 / 9) {
  const t = (s + 1.2) % 29,
    b = { ...base(), t }
  const maxScale = Math.max(aspect, 1 / aspect) * 514
  if (s < 4.2) {
    let m = slide(s, 0, 4.2)
    return { ...b, yaw: 38 * (1 - m), pitch: 22 * (1 - m), zoom: 1.15 + 0.62 * m }
  }
  if (s < 14) {
    const m = slide(s, 4.2, 9.6),
      n = slide(s, 10.38, 14)
    const target = mix(1.77, 93, m ** 2.5) * Math.pow(maxScale / 93, n)
    const a = slide(s, 4.2, 7.84)
    return {
      ...b,
      yaw: 0,
      pitch: 0,
      zoom: target,
      x: cx * a - 0.046 * slide(s, 6, 8.2) * (1 - slide(s, 8.2, 11.34)),
      y: cy * a + 0.019 * slide(s, 6, 8.2) * (1 - slide(s, 8.2, 11.34)),
    }
  }
  if (s < 19.3) {
    let m = slide(s, 14, 18.1),
      a = slide(s, 15.93, 19.3)
    return {
      ...b,
      root: inner,
      yaw: 36 * a,
      pitch: 21 * a,
      zoom: Math.exp(mix(Math.log(maxScale / 256), Math.log(1.116), m)),
      reveal: slide(s, 14, 14.87),
    }
  }
  if (s < 27.5) {
    const a = slide(s, 19.3, 27.5)
    return {
      ...b,
      root: inner,
      yaw: 36 + 184 * a,
      pitch: 21 - 44 * slide(s, 19.3, 24.2),
      zoom: 1.116 + 0.124 * Math.sin(a * 3.14),
      w: slide(s, 19.65, 22.43) + slide(s, 22.59, 25.15) + slide(s, 25.2, 27.4),
    }
  }
  const a = slide(s, 27.5, 32)
  return {
    ...b,
    root: inner,
    yaw: 220 + 95 * a,
    pitch: -23 + 44 * a,
    w: 3,
    zoom: 1.116 + 0.105 * Math.sin(a * 3.14),
    cutFace: 2,
    cut: 0.49 * slide(s, 27.5, 29.23) * (1 - slide(s, 29.23, 30.94)),
  }
}
