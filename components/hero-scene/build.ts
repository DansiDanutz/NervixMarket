import type * as Three from 'three'
import { ATMOSPHERE_FRAGMENT, PLANET_FRAGMENT, PLANET_VERTEX } from './shaders'

type ThreeModule = typeof Three

export interface SceneHandle { dispose: () => void }
export interface SceneOptions { still: boolean; maxDpr: number }

const LIME = 0xb7f36b
const GOLD = 0xf5c451
const MIST = 0xeafff0
const STAR_COUNT = 1400
const ORBIT_DOTS = 160
const ORBIT_RADIUS_X = 2.05
const ORBIT_RADIUS_Y = 0.72
/** The logo's orbit tilt, in radians (the mark rotates its ellipse by -24 degrees). */
const ORBIT_TILT = (-24 * Math.PI) / 180
const MOON_SPEED = 0.42
const PARALLAX = 0.35
const EASE = 0.05

function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function starfield(THREE: ThreeModule): Three.Points {
  const rand = seeded(7)
  const positions = new Float32Array(STAR_COUNT * 3)
  const colors = new Float32Array(STAR_COUNT * 3)
  const palette = [new THREE.Color(MIST), new THREE.Color(LIME), new THREE.Color(GOLD)]
  for (let i = 0; i < STAR_COUNT; i++) {
    const r = 6 + rand() * 14
    const theta = rand() * Math.PI * 2
    const phi = Math.acos(2 * rand() - 1)
    positions.set([r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi) - 4], i * 3)
    const c = palette[rand() < 0.7 ? 0 : rand() < 0.6 ? 1 : 2]
    colors.set([c.r, c.g, c.b], i * 3)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const mat = new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, sizeAttenuation: true })
  return new THREE.Points(geo, mat)
}

/** Dots along the orbit: payments travelling wallet to wallet. */
function orbitDots(THREE: ThreeModule): Three.Points {
  const positions = new Float32Array(ORBIT_DOTS * 3)
  const colors = new Float32Array(ORBIT_DOTS * 3)
  const lime = new THREE.Color(LIME)
  const gold = new THREE.Color(GOLD)
  for (let i = 0; i < ORBIT_DOTS; i++) {
    const a = (i / ORBIT_DOTS) * Math.PI * 2
    positions.set([Math.cos(a) * ORBIT_RADIUS_X, Math.sin(a) * ORBIT_RADIUS_Y, 0], i * 3)
    const c = lime.clone().lerp(gold, (Math.sin(a * 3) + 1) / 2)
    colors.set([c.r, c.g, c.b], i * 3)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const mat = new THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })
  return new THREE.Points(geo, mat)
}

function orbitLine(THREE: ThreeModule): Three.Line {
  const curve = new THREE.EllipseCurve(0, 0, ORBIT_RADIUS_X, ORBIT_RADIUS_Y, 0, Math.PI * 2, false, 0)
  const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(256))
  const mat = new THREE.LineBasicMaterial({ color: MIST, transparent: true, opacity: 0.35 })
  return new THREE.Line(geo, mat)
}

export function buildScene(THREE: ThreeModule, host: HTMLElement, { still, maxDpr }: SceneOptions): SceneHandle {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
  camera.position.set(0, 0, 7.2)

  const uniforms = { uTime: { value: 0 }, uLime: { value: new THREE.Color(LIME) }, uGold: { value: new THREE.Color(GOLD) }, uDeep: { value: new THREE.Color(0x0d2a12) } }
  const world = new THREE.Group()
  scene.add(world)

  const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), new THREE.ShaderMaterial({ uniforms, vertexShader: PLANET_VERTEX, fragmentShader: PLANET_FRAGMENT }))
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.08, 64, 64),
    new THREE.ShaderMaterial({ uniforms, vertexShader: PLANET_VERTEX, fragmentShader: ATMOSPHERE_FRAGMENT, side: THREE.FrontSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  world.add(planet, atmosphere)

  const orbit = new THREE.Group()
  orbit.rotation.z = ORBIT_TILT
  orbit.rotation.x = -0.18
  const dots = orbitDots(THREE)
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 32), new THREE.MeshBasicMaterial({ color: GOLD }))
  const moonGlow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 24), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }))
  moon.add(moonGlow)
  orbit.add(orbitLine(THREE), dots, moon)
  world.add(orbit)

  const stars = starfield(THREE)
  scene.add(stars)

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
  let scroll = 0
  let visible = true
  let frame = 0
  let running = false
  const t0 = performance.now()

  function layout() {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    // Wide screens: the planet rises past the top-right corner of the live readout, its orbit sweeping behind it.
    // Narrow: up and to the right of the headline, dimmed by CSS.
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z
    const halfW = halfH * camera.aspect
    const wide = w / h > 1.1
    world.position.set(wide ? Math.min(halfW * 0.66, 3.9) : halfW * 0.5, wide ? halfH * 0.48 : halfH * 0.55, 0)
    world.scale.setScalar(wide ? 1.02 : 0.85)
  }

  function draw(t: number) {
    uniforms.uTime.value = t
    planet.rotation.y = t * 0.12
    stars.rotation.y = t * 0.008
    dots.rotation.z = -t * 0.18
    const a = t * MOON_SPEED
    moon.position.set(Math.cos(a) * ORBIT_RADIUS_X, Math.sin(a) * ORBIT_RADIUS_Y, 0)
    pointer.x += (pointer.tx - pointer.x) * EASE
    pointer.y += (pointer.ty - pointer.y) * EASE
    world.rotation.y = pointer.x * PARALLAX
    world.rotation.x = -pointer.y * PARALLAX * 0.6 + scroll * 0.5
    stars.position.x = -pointer.x * 0.4
    stars.position.y = pointer.y * 0.3
    camera.position.z = 7.2 + scroll * 2.2
    renderer.render(scene, camera)
  }

  function loop() {
    frame = requestAnimationFrame(loop)
    draw((performance.now() - t0) / 1000)
  }
  function start() { if (!running && !still && visible && !document.hidden) { running = true; loop() } }
  function stop() { if (running) { running = false; cancelAnimationFrame(frame) } }

  const onPointer = (e: PointerEvent) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1
  }
  const onScroll = () => {
    const rect = host.getBoundingClientRect()
    scroll = Math.min(1, Math.max(0, -rect.top / Math.max(rect.height, 1)))
  }
  const onVisibility = () => (document.hidden ? stop() : start())
  const onResize = () => { layout(); if (still) draw(0) }

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) start(); else stop()
  })
  const ro = new ResizeObserver(onResize)

  layout()
  ro.observe(host)
  io.observe(host)
  if (still) draw(0)
  else {
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    start()
  }

  return {
    dispose() {
      stop()
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      scene.traverse((o) => {
        const mesh = o as Three.Mesh
        mesh.geometry?.dispose()
        const m = mesh.material as Three.Material | Three.Material[] | undefined
        if (Array.isArray(m)) m.forEach((x) => x.dispose()); else m?.dispose()
      })
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
