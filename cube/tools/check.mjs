import assert from 'node:assert/strict'
import { recipe, pick, child, angle, indexFor, order } from '../src/gpu.js'
import { base, film } from '../src/path.js'

const total = 6 * 256 * 256,
  keys = new Set(),
  subjects = new Set()
for (let index = 0; index < total; index++) {
  const [s, phase, rate, crop] = recipe(index)
  keys.add((s << 24) | (phase << 16) | (rate << 8) | crop)
  subjects.add(s % 24)
  const x = index & 255,
    y = (index >> 8) & 255
  for (let dy = -Math.min(y, 2); dy <= 0; dy++) {
    for (let dx = -Math.min(x, 2); dx <= (dy ? Math.min(255 - x, 2) : -1); dx++) {
      assert.notEqual(recipe(index + dy * 256 + dx)[0] % 24, s % 24)
    }
  }
}
assert.equal(keys.size, total)
assert.equal(subjects.size, 24)
for (let face = 0; face < 6; face++) {
  const [yaw, pitch] = angle(face)
  for (let layer of [0, 60, 143, 255]) {
    let p = { ...base(), cut: layer / 256, cutFace: face, centerCut: true }
    assert.ok(pick(p, 0.5, 0.5, 1440, 900))
    for (let [i, j] of [
      [0, 255],
      [255, 0],
      [22, 113],
      [180, 133],
    ]) {
      p = { ...p, yaw, pitch, zoom: 385, x: (i + 0.5) / 128 - 1, y: 1 - (j + 0.5) / 128 }
      const h = pick(p, 0.5, 0.5, 1440, 900)
      assert.equal(h.id, indexFor(face, i, j))
      assert.equal(order[child(h, p.root, layer).id], (recipe(h.id)[0] + layer) % 24)
    }
  }
}
const before = film(13.99999),
  after = film(14)
const focus = pick(before, 0.5, 0.5, 1920, 1080)
assert.equal(focus.id, indexFor(0, 140, 114))
assert.deepEqual(child(focus, before.root), after.root)
assert.equal(order[after.root.id], 16)
assert.ok(Math.abs(before.zoom / 256 - after.zoom) < 0.00001)
console.log(
  'Verified',
  keys.size,
  'distinct tile recipes,',
  subjects.size,
  'shots, neighbor spacing, picking on all 6 faces, and wolf handoff.',
)
