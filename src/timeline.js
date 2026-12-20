export const DURATION = 36
export const realms = ['Travertine', 'Breccia', 'Glass', 'Overgrowth', 'Submerged', 'Prism']
const sat = (x) => Math.min(1, Math.max(0, x)),
  s = (x) => sat(x) ** 2 * (3 - 2 * sat(x)),
  mix = (a, b, t) => a + (b - a) * t
export function shot(f) {
  const a = { filmTime: f }
  if (f < 5.5) {
    // Cross the pool, slowing as the first splash rises.
    const u = f / 5.5,
      k = s(u),
      t = 0.36 + 4.72 * (u + 0.8 * u * u * (1 - u))
    return {
      ...a,
      t,
      az: mix(7, -5, k),
      r: mix(7.32, 5.76, k),
      x: mix(-1.04, -0.12, k),
      aim: mix(1.67, 1.22, k),
      y: mix(0.87, 0.43, k),
      fov: mix(43, 38, k),
    }
  }
  if (f < 11.25) {
    // Clock stopped. Spatial movement continues through the droplets.
    let u = (f - 5.5) / 5.75,
      k = s(u)
    return {
      ...a,
      t: 5.08,
      az: mix(-5, 181, k),
      r: 5.76 - 2.28 * Math.sin(k * Math.PI),
      x: -0.12 + 0.12 * k,
      aim: 1.22 - 0.18 * Math.sin(k * Math.PI),
      y: 0.43 + 1.36 * Math.sin(k * Math.PI) + 0.25 * k,
      fov: 38,
    }
  }
  if (f < 16.5) {
    // The two half-spaces sample opposite clocks.
    let u = (f - 11.25) / 5.25,
      k = s(u),
      t = 5.08 + 4.74 * (0.54 * u + 0.46 * k)
    return {
      ...a,
      t,
      other: 10.16 - t,
      cut: mix(-4.3, -0.47, s(u * 2.15)) + 0.27 * Math.sin(k * 3.6),
      az: 181 + 9 * k,
      r: 5.76 + 1.73 * k,
      aim: 1.22 + 0.32 * k,
      x: -0.28 * k,
      y: 0.68 + 0.68 * k,
      fov: 38 + 4 * k,
    }
  }
  if (f < 26) {
    let u = (f - 16.5) / 9.5,
      k = s(u)
    let w = 5 * sat((u - 0.04) * 1.127)
    return {
      ...a,
      t: 7.93 - 4.2 * u,
      w,
      az: -17 + 34 * k,
      r: 6.41 + 0.52 * Math.cos(u * 6.283),
      aim: 1.48 - 0.27 * Math.sin(u * 3.14),
      y: 1.79 - 0.99 * k,
      fov: 40,
      x: -0.19,
    }
  }
  if (f < 30.5) {
    let u = (f - 26) / 4.5,
      k = s(u)
    return {
      ...a,
      t: 3.73 + 5.78 * u,
      other: Math.max(0.2, 3.73 - 3.53 * u),
      cut: mix(-6, -0.56, s(u * 1.28)),
      w: 5 - 2.31 * k,
      az: 17 - 29 * k,
      r: 6.93 - 0.45 * k,
      aim: 1.48 - 0.21 * k,
      x: -0.19,
      y: 0.8 + 1.47 * k,
      fov: 40,
      spread: 0.99 * s(u * 1.76),
    }
  }
  const u = sat((f - 30.5) / 5.5),
    k = s(u * 1.32)
  return {
    ...a,
    t: 5.24 + 0.39 * Math.sin(6 * u),
    az: -23 + 39 * s(u),
    r: 4.28 + 9.41 * k,
    aim: 1.04 + 0.25 * k,
    x: -0.19,
    y: 1.78 + 2.75 * s(u),
    fov: 40 + 6 * k,
    w: 2.69,
    spread: 0.99,
    volume: s(u * 4),
    stack: s((u - 0.055) * 1.56),
  }
}
