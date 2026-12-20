import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
let seed = 4771
const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export function atrium() {
  const group = [[], [], [], []]
  function add(g, id, x, y, z, b = 0) {
    if (g.index) g = g.toNonIndexed()
    g.translate(x, y, z)
    g.setAttribute(
      'kind',
      new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(id), 1),
    )
    group[b].push(g)
  }
  function box(x, y, z, l, h, w, id = 0) {
    add(new T.BoxGeometry(l, h, w), id, x, y, z)
  }
  function band(x, y, z, rt, rb, h, id) {
    add(new T.CylinderGeometry(rt, rb, h, 96, 1), id, x, y, z)
  }
  for (let s of [-1, 1]) {
    let pl = new T.Shape()
    pl.moveTo(-18, -0.8)
    pl.lineTo(18, -0.8)
    pl.lineTo(18, 15)
    pl.lineTo(-18, 15)
    pl.lineTo(-18, -0.8)
    let hole = new T.Path()
    hole.absarc(0, 3.65, 3.54, 0, 2 * Math.PI, true)
    pl.holes.push(hole)
    add(
      new T.ExtrudeGeometry(pl, {
        depth: 1.17,
        bevelSize: 0.04,
        bevelThickness: 0.045,
        bevelSegments: 3,
        curveSegments: 112,
      }),
      0,
      0,
      0,
      s * 9.62 - 0.585,
    )
    for (const [d, rr, rad, id] of [
      [8.96, 3.6, 0.043, 1],
      [8.97, 3.76, 0.009, 1],
      [10.16, 3.53, 0.035, 2],
      [9.29, 3.51, 0.026, 1],
      [9.53, 3.51, 0.017, 1],
      [9.84, 3.51, 0.016, 1],
    ]) {
      add(new T.TorusGeometry(rr, rad, 8, 256), id, 0, 3.65, s * d)
    }
    for (let sign of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const y = 0.075 + 0.084 * (11 - i),
          z = 8.99 - 0.207 * i
        box(sign * 7.3, y * 0.5, s * z, 9.8, y, 0.21, 0)
        box(sign * 7.3, y - 0.022, s * (z - 0.108), 9.82, 0.012, 0.017, 1)
      }
      for (let i = 0; i < 10; i++) {
        let x = 4.36 + i * 0.285
        box(sign * x, 5.5, s * 8.79, 0.115, 11, 0.5, 0)
        box(sign * x, 5.5, s * 8.522, 0.034, 11, 0.047, 1)
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = s * 5.55,
        z = (i - 2.5) * 3.14
      band(x, 5.6, z, 0.659, 0.74, 11.2, 3)
      for (let [y, t, b, h, id] of [
        [0.21, 0.87, 0.89, 0.42, 0],
        [0.417, 0.864, 0.87, 0.023, 1],
        [0.48, 0.79, 0.81, 0.12, 0],
        [0.56, 0.74, 0.79, 0.04, 1],
        [0.68, 0.744, 0.745, 0.07, 1],
        [0.78, 0.742, 0.743, 0.018, 1],
        [6.91, 0.699, 0.699, 0.047, 1],
        [8.95, 0.82, 0.68, 0.52, 0],
      ])
        band(x, y, z, t, b, h, id)
      for (let n = 0; n < 28; n++) {
        let a = (2 * Math.PI * n) / 28
        add(
          new T.CylinderGeometry(0.024, 0.026, 8.8, 6),
          1,
          x + 0.718 * Math.sin(a),
          5.22,
          z + 0.718 * Math.cos(a),
        )
      }
      for (let j = 0; j < 5; j++) box(s * (7.9 + 0.8 * j), 5.5, z, 0.25, 11, 0.5)
    }
    // Mirrored aisles and a stepped embankment at the water line.
    for (let i = 0; i < 6; i++) {
      let hh = 0.083 + i * 0.102,
        x = s * (4.65 + i * 0.264)
      box(x, hh / 2, 0, 0.27, hh, 18.2)
      box(x, hh - 0.025, 0, 0.274, 0.013, 18.2, 1)
    }
    box(s * 5.55, 10, 0, 2, 2, 18.5)
    box(s * 5.55, 8.97, 0, 2.1, 0.045, 18.5, 1)
    for (let i = -5; i <= 5; i++) box(s * 14, 5, i * 1.7, 3, 10, 1.05)
  }
  for (let i = -6; i <= 6; i++) box(i * 1.74, 10.4, 0, 1.1, 0.95, 18.1)
  // Glacial prisms, grown from dense seed clusters at each side.
  for (let i = 0; i < 220; i++) {
    let a = r() * 6.283,
      x = Math.cos(a) * (3.38 + r() * 2.36),
      z = Math.sin(a) * (3.2 + r() * 3.4)
    if (Math.abs(x) < 2.1 || (z > 0 && Math.abs(x) < 3.4)) continue
    const max = 0.63 + r() ** 2 * 4
    for (let j = 0; j < 6; j++) {
      let h = (0.18 + 0.82 * r()) * max,
        rad = 0.036 + 0.09 * h * r()
      let g = new T.CylinderGeometry(rad * 0.8, rad, h, 6, 1, true).translate(0, h / 2, 0)
      let tip = new T.ConeGeometry(rad * 0.8, rad * 1.95, 6, 1, true).translate(0, h + rad * 0.975, 0)
      let both = mergeGeometries([g, tip]).toNonIndexed()
      both.computeVertexNormals()
      both.rotateX(r() * 0.72 - 0.36).rotateZ(0.78 * r() - 0.39)
      add(both, 7, x + 0.42 * r() - 0.21, -0.12, z + 0.42 * r() - 0.21, 2)
    }
  }
  // Hanging branches follow the rim of each oculus and the colonnades.
  const leaf = [],
    uv = [],
    ns = []
  function branch(x, y, z, len) {
    let a = r() * 6.28,
      wide = 0.048 + 0.096 * r(),
      phase = r() * 5
    for (let d = 0; d < len; d += 0.044 + r() * 0.036) {
      a += 2.4
      let sz = wide * (0.54 + r() * 0.75) * (1 - (0.74 * d) / len)
      let p = new T.Vector3(
        x + 0.075 * Math.sin(phase + d * 2),
        y - d,
        z + 0.1 * Math.cos(phase + d * 2),
      )
      let f = new T.Vector3(Math.cos(a), -0.38 - 0.74 * r(), Math.sin(a)).multiplyScalar(sz * 1.54)
      let b = new T.Vector3(-Math.sin(a), r() - 0.5, Math.cos(a)).multiplyScalar(sz * 0.64)
      let n = b.clone().cross(f).normalize()
      for (let [u, v] of [
        [0, 0],
        [0.46, -1],
        [1, 0],
        [1, 0],
        [0.46, 1],
        [0, 0],
      ]) {
        leaf.push(...p.clone().addScaledVector(f, u).addScaledVector(b, v).toArray())
        ns.push(...n.toArray())
        uv.push(u, v)
      }
    }
  }
  for (let s of [-1, 1]) {
    for (let i = 0; i < 350; i++) {
      let a = (r() - 0.5) * 3.32
      branch(
        3.56 * Math.sin(a),
        3.67 + 3.56 * Math.cos(a),
        s * (8.48 + r() * 0.72),
        0.4 + r() ** 3 * (1 + 2.4 * Math.abs(a)),
      )
    }
    for (let i = 0; i < 600; i++)
      branch(s * (4.6 + 1.74 * r()), 6.86 + 0.42 * r(), 16 * r() - 8, 2.7 + r() ** 1.7 * 4.2)
  }
  let vine = new T.BufferGeometry()
  vine.setAttribute('position', new T.Float32BufferAttribute(leaf, 3))
  vine.setAttribute('normal', new T.Float32BufferAttribute(ns, 3))
  vine.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  add(vine, 6, 0, 0, 0, 1)
  // Small shoals, each fish has its own tail and fins.
  for (let i = 0; i < 162; i++) {
    let a = r(),
      l = 0.047 + r() * 0.147
    let g = new T.SphereGeometry(1, 8, 5).scale(l, l * 0.32, l * 0.177).toNonIndexed()
    let tail = new T.ConeGeometry(l * 0.37, l * 0.65, 3)
      .rotateZ(-Math.PI / 2)
      .scale(1, 1, 0.13)
      .translate(-l, 0, 0)
      .toNonIndexed()
    add(
      mergeGeometries([g, tail]),
      8,
      -6 + 12 * a,
      0.79 + a * 2 + 0.98 * r() + Math.sin(5 * a),
      -1.72 - r() * 3.6,
      3,
    )
  }
  return group.map((gs) => mergeGeometries(gs))
}
