import * as T from 'three'
import { makeTape, bodyGeometry, costumeGeometry } from './adapter.js'
import { atrium } from './atrium.js'
import cm from './common.glsl'
import motion from './motion.glsl'
import figure from './figure.vert'
import cloth from './costume.vert'
import fabric from './fabric.frag'
import world from './world.frag'
import land from './world.vert'
import pool from './pool.frag'
import spray from './spray.vert'
import post from './post.frag'
import hash from './lib/hash.glsl'
import color from './lib/color.glsl'
import film from './lib/post.glsl'
import tone from './lib/tonemap.glsl'
import water from './lib/water.glsl'
import splat from './lib/splat.glsl'
const V = (...args) => new T.Vector3(...args)
const concat = (...s) => s.join('\n') + '\n'
export async function engine(canvas, quality) {
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: !!quality,
    antialias: false,
  })
  const gl = renderer.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  console.log(debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
  renderer.debug.onShaderError = (gl, p, v, f) => {
    const err = [gl.getProgramInfoLog(p), gl.getShaderInfoLog(v), gl.getShaderInfoLog(f)].join('\n')
    console.error(err)
    throw Error(err)
  }
  const scene = new T.Scene(),
    screen = new T.Scene(),
    camera = new T.PerspectiveCamera(35, 16 / 9, 0.025, 135)
  let renderSize = new T.Vector2()
  const { tape, bind } = makeTape(),
    arr = tape.image.data
  const contacts = []
  for (let i = 0; i < 14; i++) {
    let t = i < 5 ? (i - 1) * 0.78 : (i - 0.5) * 0.78
    if (i == 6) t = 4.68
    let k = i % 2 === 1 ? 13 : 21
    let off = (Math.round(Math.max(0, t) * 120) + 4 * k * 1201) * 4
    contacts.push(
      new T.Vector4(arr[off] + (i < 5 ? 0.09 : 0), arr[off + 2], t, i < 5 || i > 10 ? 1 : 1.18),
    )
  }
  const uniforms = {}
  let put = (k, v) => (uniforms[k] = { value: v })
  for (const [k, v] of Object.entries({
    res: renderSize,
    tape,
    inverseBind: bind,
    contacts,
    mirror: 1,
    elapsed: 0,
    other: 0,
    cut: -20,
    phaseW: 0,
    spread: 0,
    side: 1,
    stack: 0,
    volume: 0,
    filmTime: 0,
    reflection: null,
    hdr: null,
  }))
    put(k, v)
  let loader = new T.TextureLoader()
  await Promise.all(
    Object.entries(window.textures).map(async ([k, url]) => {
      let map = await loader.loadAsync(url)
      map.wrapS = map.wrapT = T.RepeatWrapping
      map.anisotropy = 2
      put(k, map)
    }),
  )
  const raw = (vertexShader, fragmentShader, extra = {}) =>
    new T.RawShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      glslVersion: T.GLSL3,
      ...extra,
    })
  const mesh = (g, mat, order = 0, cloud = false) => {
    let obj = cloud ? new T.Points(g, mat) : new T.Mesh(g, mat)
    obj.frustumCulled = false
    obj.renderOrder = order
    scene.add(obj)
    return obj
  }
  const env = raw(cm + land, concat(cm, hash, water, world))
  const sky = new T.SphereGeometry(64, 40, 24)
  sky.setAttribute(
    'kind',
    new T.Float32BufferAttribute(new Float32Array(sky.attributes.position.count).fill(9), 1),
  )
  mesh(sky, env, 6)
  const [base, leaves, prisms, shoal] = atrium().map((g) => mesh(g, env, 1))
  const ground = mesh(
    new T.PlaneGeometry(56, 56).rotateX(-Math.PI / 2),
    raw(cm + land, concat(cm, water, pool)),
    0,
  )
  ground.geometry.setAttribute('kind', new T.Float32BufferAttribute([0, 0, 0, 0], 1))
  const bodies = [],
    clouds = [],
    casts = [],
    shadows = new T.Scene()
  const lamp = new T.OrthographicCamera(-4.8, 4.8, 4.8, -4.8, 0.15, 22)
  lamp.position.set(5.1, 6.5, -7.8)
  lamp.lookAt(0, 0, 0)
  lamp.updateMatrixWorld(true)
  const sd = quality ? 2048 : 1024
  const shadow = new T.WebGLRenderTarget(sd, sd, {
    depthTexture: new T.DepthTexture(sd, sd, T.UnsignedIntType),
  })
  put('lightVP', new T.Matrix4().multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse))
  put('lightDepth', shadow.depthTexture)
  const add = { transparent: true, blending: T.AdditiveBlending, depthWrite: false }
  for (let [g, vert] of [
    [bodyGeometry(), figure],
    [costumeGeometry(true), cloth],
    [costumeGeometry(false), cloth],
  ]) {
    for (let side of [1, -1]) {
      let mat = raw(concat(cm, motion, vert), cm + fabric)
      mat.uniforms = { ...uniforms, side: { value: side } }
      bodies.push([mesh(g, mat, 2), side])
      const depth = raw(
        concat(cm, motion, vert),
        cm +
          'in vec3 posW;out vec4 frag;void main(){if(side*plane(posW)<0.||posW.y<0.)discard;frag=vec4(1.);}',
      )
      depth.uniforms = mat.uniforms
      const caster = new T.Mesh(g, depth)
      caster.frustumCulled = false
      shadows.add(caster)
      casts.push(caster)
    }
    const copy = g.clone()
    copy.setIndex(null)
    const echoes = [],
      tags = [],
      ids = g.attributes.attachment?.array || [0]
    for (let i = -4; i <= 4; i++)
      for (let id of ids) {
        echoes.push(i)
        tags.push(id)
      }
    copy.setAttribute('echo', new T.InstancedBufferAttribute(new Float32Array(echoes), 1))
    if (g.attributes.attachment)
      copy.setAttribute('attachment', new T.InstancedBufferAttribute(new Float32Array(tags), 1))
    copy.instanceCount = tags.length
    let cl = '#define CLOUD\n' + cm + splat
    clouds.push(
      mesh(copy, raw(concat(cl, motion, vert), cl + fabric, { ...add, depthTest: false }), 11, true),
    )
  }
  let ran = 179
  let pg = new T.BufferGeometry()
  pg.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Float32Array.from({ length: 44340 }, () => (ran = Math.imul(ran, 16807) >>> 0) / 4294967296),
      3,
    ),
  )
  const specks = mesh(
    pg,
    raw(
      cm + spray,
      cm +
        `in vec4 paint;out vec4 frag;
 void main(){vec2 a=gl_PointCoord-.5;float d=length(a);float b=(1.-smoothstep(.18,.5,d))*(.43+1.28*exp(-44.*dot(a-.12,a-.12)));frag=vec4(paint.rgb,paint.a*b);}`,
      add,
    ),
    8,
    true,
  )
  const hdr = gl.getExtension('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
  const target = new T.WebGLRenderTarget(16, 16, {
    type: hdr,
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
    samples: quality ? 4 : 0,
  })
  const extra = quality ? [0, 1].map(() => new T.WebGLRenderTarget(16, 16, { type: hdr })) : null
  put('early', quality ? extra[0].texture : target.texture)
  put('late', quality ? extra[1].texture : target.texture)
  put('expose', 0)
  const reflection = new T.WebGLRenderTarget(16, 16, { type: hdr })
  uniforms.hdr.value = target.texture
  uniforms.reflection.value = reflection.texture
  const resolve = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    raw(
      'precision highp float;in vec3 position;in vec2 uv;out vec2 vuv;void main(){vuv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      concat(cm, hash, color, film, tone, post),
    ),
  )
  resolve.frustumCulled = false
  screen.add(resolve)
  function resize(w, h) {
    if (renderSize.x == w && renderSize.y == h) return
    renderer.setSize(w, h, false)
    renderSize.set(w, h)
    target.setSize(w, h)
    if (extra) extra.forEach((rt) => rt.setSize(w, h))
    let k = quality ? 1 : 0.65
    reflection.setSize(Math.floor(w * k), Math.floor(h * k))
    camera.aspect = w / h
  }
  function render(
    {
      t = 4.93,
      w = 0,
      cut = -20,
      other = 10 - t,
      spread = 0,
      volume = 0,
      stack = 0,
      az = 0,
      y = 1.13,
      r = 5.7,
      x = 0,
      aim = 0.94,
      z = 0,
      fov = 33,
      filmTime = t,
    } = {},
    sample = -1,
  ) {
    for (let [k, v] of Object.entries({
      elapsed: t,
      phaseW: w,
      cut,
      other,
      spread,
      volume,
      stack,
      filmTime,
    }))
      uniforms[k].value = v
    const angle = (az * Math.PI) / 180
    camera.position.set(x + Math.sin(angle) * r, y, z + Math.cos(angle) * r)
    camera.lookAt(x, aim, z)
    camera.fov = fov
    camera.updateProjectionMatrix()
    leaves.visible = (w > 2 && w < 4) || spread > 0.0
    prisms.visible = w > 4 || spread > 0.0
    shoal.visible = w > 3 || spread > 0.0
    for (let [b, s] of bodies) b.visible = volume < 0.999 && (s > 0 ? cut < 15 : cut > -15)
    for (let cl of clouds) cl.visible = false
    casts.forEach((o, i) => (o.visible = bodies[i][0].visible))
    renderer.setRenderTarget(shadow)
    renderer.render(shadows, lamp)
    ground.visible = false
    uniforms.mirror.value = -1
    renderer.setRenderTarget(reflection)
    renderer.render(scene, camera)
    ground.visible = true
    uniforms.mirror.value = 1
    for (let cl of clouds) cl.visible = volume > 0
    renderer.setRenderTarget(sample >= 0 && sample < 2 ? extra[sample] : target)
    renderer.render(scene, camera)
    if (sample === 0 || sample === 1) return
    uniforms.expose.value = sample === 2 ? 1 : 0
    renderer.setRenderTarget(null)
    renderer.render(screen, camera)
  }
  function frame(t, pose) {
    if (!quality) return render(pose(t))
    let a = t - 0.155 / 24,
      b = t + 0.155 / 24
    if ([0, 5.5, 11.25, 16.5, 26, 30.5].some((f) => a < f && t >= f)) a = t
    render(pose(a), 0)
    render(pose(b), 1)
    render(pose(t), 2)
  }
  return { render, frame, resize, renderer, contacts }
}
