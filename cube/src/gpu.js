const N = 256
export const names = [
  'Tiger',
  'Morpho',
  'Medusa',
  'Betta',
  'Stallion',
  'Owl',
  'Summit',
  'Breaker',
  'Toucan',
  'Tree frog',
  'Macaw',
  'Hummingbird',
  'Orca',
  'Turtle',
  'Clownfish',
  'Manta',
  'Wolf',
  'Elk',
  'Fox',
  'Bear',
  'Volcano',
  'Aurora',
  'Dunes',
  'Falls',
]
export const order = [
  0, 2, 4, 5, 1, 7, 6, 3, 16, 20, 13, 10, 21, 14, 8, 15, 17, 9, 12, 18, 23, 22, 19, 11,
]
export const TAU = Math.PI * 2
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
export const angle = (f) =>
  [
    [0, 0],
    [90, 0],
    [180, 0],
    [-90, 0],
    [0, 90],
    [0, -90],
  ][f]
export const indexFor = (face, i, j) => face * N * N + j * N + i
// Reversible 19-bit permutation of the tile index, independent of the film assigned.
function code(index) {
  const mask = (1 << 19) - 1
  let v = (index + 31521) & mask
  v ^= v >>> 9
  v = Math.imul(v, 0x370a75) & mask
  v ^= v >>> 11
  v = Math.imul(v, 0x3cdb39) & mask
  v ^= v >>> 10
  return v
}
// Enforce a two-cell exclusion radius for the 24 subjects on each face.
function distribute() {
  const ids = new Uint8Array(6 * 65536)
  let seed = 8123
  for (let index = 0; index < ids.length; index++) {
    const x = index % 256,
      y = (index >>> 8) % 256
    let used = 0
    for (let dj = -Math.min(2, y); dj <= 0; dj++) {
      const max = dj === 0 ? -1 : Math.min(2, 255 - x)
      for (let di = -Math.min(2, x); di <= max; di++) used |= 1 << ids[index + dj * 256 + di]
    }
    do {
      seed ^= seed << 13
      seed ^= seed >>> 17
      seed ^= seed << 5
      ids[index] = (seed >>> 0) % 24
    } while (used & (1 << ids[index]))
  }
  return ids
}
const subjects = distribute()
export function recipe(index) {
  const v = code(index)
  return [subjects[index] + 24 * (v >>> 18), v & 255, (v >>> 8) & 3, (v >>> 10) & 255]
}
export function child(hit, root, layer = 0) {
  const tag = recipe(indexFor(hit.face, hit.i, hit.j))
  tag[0] = (tag[0] + layer) % 48
  tag[1] = (tag[1] + (11 * hit.i + hit.j + 3) * layer) % 256
  tag[2] = (tag[2] + 3 * layer) % 256
  tag[3] = (tag[3] + (hit.i + 3 * hit.j + 19) * layer) % 256
  tag[0] = (tag[0] >= 24 ? 24 : 0) + ((tag[0] + Math.max(root.id, 0)) % 24)
  return { id: order.indexOf(tag[0] % 24), tag }
}
export function camera(p, width, height) {
  const a = (p.yaw * TAU) / 360,
    b = (p.pitch * TAU) / 360,
    ca = Math.cos(a),
    sa = Math.sin(a),
    cb = Math.cos(b),
    sb = Math.sin(b)
  const x = [ca, 0, -sa],
    y = [-sa * sb, cb, -ca * sb],
    z = [sa * cb, sb, ca * cb]
  const ratio = width / height,
    focal = 3.16
  const align = sidevec[p.cutFace].reduce((v, n, i) => v + n * z[i], 0)
  const back =
    1 +
    6.04 / Math.min(1, ratio) / p.zoom -
    2 * p.cut * clamp((p.zoom - 1.6) / 0.95, 0, 1) * clamp((align - 0.987) * 100, 0, 1)
  // Center deep cross sections while orbiting. Blend out as we align with a face.
  const centerOffset = p.centerCut ? p.cut * clamp((2.55 - p.zoom) / 0.95, 0, 1) : 0
  const origin = z.map(
    (v, i) => v * back + x[i] * p.x + y[i] * p.y - sidevec[p.cutFace][i] * centerOffset,
  )
  return { x, y, z, origin, ratio, focal, back }
}
export const sidevec = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 0, -1],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
]
export function pick(p, u, v, width, height) {
  let { x, y, z, origin, ratio, focal } = camera(p, width, height)
  let ray = z.map((n, i) => -n + (x[i] * ratio * (u * 2 - 1) + y[i] * (1 - v * 2)) / focal)
  let near = -Infinity,
    far = Infinity,
    f = -1
  for (let face = 0; face < 6; face++) {
    let N = sidevec[face],
      i = N.findIndex((a) => a !== 0),
      d = ray[i] * N[i],
      h = 1 - (p.cutFace === face ? 2 * p.cut : 0) - origin[i] * N[i]
    if (Math.abs(d) < 1e-9) {
      if (h < 0) return null
      continue
    }
    if (d < 0) {
      if (h / d > near) {
        near = h / d
        f = face
      }
    } else far = Math.min(far, h / d)
  }
  if (f < 0 || near < 0 || near > far) return null
  const [X, Y, Z] = origin.map((q, i) => q + ray[i] * near)
  const [s, t] = [
    [X, -Y],
    [-Z, -Y],
    [-X, -Y],
    [Z, -Y],
    [X, Z],
    [X, -Z],
  ][f]
  const i = clamp(Math.floor((s + 1) * 128), 0, 255),
    j = clamp(Math.floor((t + 1) * 128), 0, 255)
  return {
    face: f,
    i,
    j,
    x: s,
    y: -t,
    cx: (i + 0.5) / 128 - 1,
    cy: 1 - (j + 0.5) / 128,
    xyz: [X, Y, Z],
    id: indexFor(f, i, j),
  }
}
const vertex = `#version 300 es
void main(){
vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
gl_Position=vec4(v*2.-1.,0.,1.);
}`
export async function create(canvas, prog, files, progress) {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: false,
    preserveDrawingBuffer: location.search.includes('render'),
    powerPreference: 'high-performance',
  })
  if (!gl) throw Error('WebGL 2 is required.')
  const dbg = gl.getExtension('WEBGL_debug_renderer_info')
  console.log(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
  const compile = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    return s
  }
  function make(src) {
    const p = gl.createProgram()
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vertex))
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, '#version 300 es\n' + src))
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
    const u = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name
      u[n] = gl.getUniformLocation(p, n)
    }
    return { p, u }
  }
  const main = make(prog[0]),
    post = make(prog[1])
  const tex = (target, unit, smooth = false) => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(target, t)
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST)
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST)
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return t
  }
  const images = gl.TEXTURE_2D_ARRAY
  const keys = new Uint8Array(N * N * 6 * 4)
  for (let i = 0; i < keys.length / 4; i++) keys.set(recipe(i), i * 4)
  tex(images, 1)
  gl.texStorage3D(images, 1, gl.RGBA8UI, N, N, 6)
  gl.texSubImage3D(images, 0, 0, 0, 0, N, N, 6, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, keys)
  const [lite, urls] = files,
    size = lite ? 128 : 256,
    mip = lite ? 7 : 8
  const movies = tex(images, 0, true)
  gl.texStorage3D(images, mip + 1, gl.RGBA8, size * 8, size * 11, 16)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  let count = 0
  await Promise.all(
    urls.map(async (url, i) => {
      let img = new Image()
      img.src = url
      await img.decode()
      if (img.naturalWidth !== 8 * size || img.naturalHeight !== 11 * size)
        throw Error('Unexpected film sheet dimensions.')
      gl.texSubImage3D(images, 0, 0, 0, i, 8 * size, 11 * size, 1, gl.RGBA, gl.UNSIGNED_BYTE, img)
      progress(++count)
    }),
  )
  gl.generateMipmap(images)
  if (gl.getError() !== gl.NO_ERROR) throw Error('Cannot allocate the video atlas.')
  const fb = gl.createFramebuffer()
  let buffer,
    W = 0,
    H = 0
  function resize(w, h) {
    if (w === W && h === H) return
    W = canvas.width = w
    H = canvas.height = h
    gl.viewport(0, 0, w, h)
    if (buffer) gl.deleteTexture(buffer)
    buffer = tex(gl.TEXTURE_2D, 2, true)
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, buffer, 0)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Missing render target.')
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }
  function draw(p) {
    const c = camera(p, W, H),
      u = main.u
    gl.useProgram(main.p)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.uniform1i(u.clips, 0)
    gl.uniform1i(u.tags, 1)
    gl.uniform2f(u.res, W, H)
    gl.uniformMatrix3fv(u.basis, false, [...c.x, ...c.y, ...c.z.map((a) => -a)])
    gl.uniform3fv(u.origin, c.origin)
    gl.uniform1f(u.focal, c.focal)
    gl.uniform1f(u.clockT, p.t)
    gl.uniform1f(u.reveal, p.reveal ?? 1)
    gl.uniform1f(u.worldW, p.w)
    gl.uniform1f(u.depthCut, p.cut)
    gl.uniform1i(u.cutFace, p.cutFace)
    gl.uniform1f(u.lodMax, mip)
    gl.uniform1i(u.rootID, p.root.id)
    gl.uniform4fv(u.rootFilm, p.root.tag)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.activeTexture(gl.TEXTURE2)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.useProgram(post.p)
    gl.uniform1i(post.u.picture, 2)
    gl.uniform2f(post.u.res, W, H)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  return { draw, resize, gl }
}
