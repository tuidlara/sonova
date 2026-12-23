import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { TunnelCamera } from '../src/visualizers/tunnel/camera.ts'
import { period, span, tunnel } from '../src/visualizers/tunnel/config.ts'
import { TunnelMotion } from '../src/visualizers/tunnel/motion.ts'
import { particleData } from '../src/visualizers/tunnel/particles.ts'
import { RenderBudget } from '../src/visualizers/shared/RenderBudget.ts'

const silence = { bass: 0, mid: 0, high: 0, energy: 0 }
const loud = { ...silence, bass: 1, energy: 1 }

test('silent travel wraps without losing distance or emitting pressure over six hours', () => {
  const motion = new TunnelMotion()
  const fronts = motion.fronts
  const frames = 6 * 3600 * 60
  let wraps = 0
  for (let i = 0; i < frames; i++) {
    const previous = motion.travel
    motion.update(silence, 1 / 60)
    if (motion.travel < previous) wraps++
  }
  assert.equal(period % span, 0)
  assert.ok(Math.abs(wraps * period + motion.travel - frames * tunnel.speed / 60) < 1e-5)
  assert.ok(motion.travel >= 0 && motion.travel < period)
  assert.ok(motion.flow >= 0 && motion.flow < span)
  assert.equal(motion.fronts, fronts)
  assert.ok(fronts.every((value, i) => i % 2 ? value === 0 : value === -4))
})

test('one sustained bass attack launches one front that approaches and passes the eye', () => {
  const m = new TunnelMotion()
  m.strike(1, 0)
  m.update(loud, 1 / 60)
  const start = m.fronts[0]
  assert.ok(start > 19 && m.fronts[1] > 0)
  assert.ok(m.speed > tunnel.speed && m.speed < tunnel.speed * 1.2)
  for (let i = 0; i < 30; i++) m.update(loud, 1 / 60)
  assert.ok(m.fronts[0] > 0 && m.fronts[0] < start)
  assert.equal(m.fronts[3], 0)
  for (let i = 0; i < 60; i++) m.update(loud, 1 / 60)
  assert.equal(m.fronts[1], 0)
  assert.ok(m.bass > 0.8)
  for (let i = 0; i < 120; i++) m.update(silence, 1 / 60)
  assert.ok(Math.abs(m.speed - tunnel.speed) < 0.02)
  m.strike(1, 0)
  m.update(loud, 1 / 60)
  assert.ok(m.fronts[3] > 0)
  for (let i = 0; i < 30; i++) m.update(silence, 1 / 60)
  assert.ok(m.fronts[3] < 0.01)
})

test('envelopes remain independent, bounded and frame rate independent', () => {
  for (const band of Object.keys(silence)) {
    const input = { ...silence, [band]: 0.4 }
    const a = new TunnelMotion(), b = new TunnelMotion()
    for (let i = 0; i < 30; i++) a.update(input, 1 / 30)
    for (let i = 0; i < 90; i++) b.update(input, 1 / 90)
    assert.ok(a[band] > 0 && a[band] < 1)
    assert.ok(Math.abs(a[band] - b[band]) < 1e-6)
    for (const key in silence) if (key !== band) assert.equal(a[key], 0)
    if (band === 'mid') assert.ok(a.flow > 0.8)
    if (band === 'energy') assert.ok(a.speed > tunnel.speed)
    if (band !== 'bass') assert.equal(a.fronts[1], 0)
  }
})

test('continuous bass changes speed at constant energy without launching fronts', () => {
  const motion = new TunnelMotion()
  for (let i = 0; i < 180; i++) motion.update({ ...loud, bass: .35 }, 1 / 60)
  const before = motion.speed
  for (let i = 0; i < 15; i++) motion.update({ ...loud, bass: .7 }, 1 / 60)
  assert.ok(motion.speed > before + .15)
  assert.ok(motion.fronts.every((value, i) => i % 2 === 0 || value === 0))
})

test('reduced motion attenuates speed and impacts, without stopping travel', () => {
  const normal = new TunnelMotion(), reduced = new TunnelMotion()
  normal.strike(1, 0)
  reduced.strike(.18, 0)
  for (let i = 0; i < 30; i++) {
    normal.update(loud, 1 / 60)
    reduced.update(loud, 1 / 60, true)
  }
  assert.ok(reduced.speed > 0 && reduced.speed < normal.speed * 0.3)
  assert.ok(reduced.fronts[1] < normal.fronts[1] * 0.2)
  assert.ok(reduced.flow > 0 && reduced.flow < normal.flow)
})

test('camera pose is continuous at the travel boundary', () => {
  const camera = new PerspectiveCamera(tunnel.camera.fov, 1.6)
  const controls = new TunnelCamera()
  controls.update(camera, period - 0.001, 1 / 60, false)
  const before = camera.position.clone(), orientation = camera.quaternion.clone()
  controls.update(camera, 0.001, 1 / 60, false)
  assert.ok(camera.position.distanceTo(before) < 0.0001)
  assert.ok(camera.quaternion.angleTo(orientation) < 0.0001)
})

test('drag and pinch stay bounded, recenter after release and detach cleanly', () => {
  const controls = new TunnelCamera(), camera = new PerspectiveCamera(76, 1.6)
  const canvas = Object.assign(new globalThis.EventTarget(), {
    clientWidth: 900, clientHeight: 600, setPointerCapture() {},
  })
  const unbind = controls.bind(canvas)
  const emit = (type, pointerId, clientX, clientY) => canvas.dispatchEvent(
    Object.assign(new globalThis.Event(type), { button: 0, pointerId, clientX, clientY }))
  const step = n => {
    for (let i = 0; i < n; i++) controls.update(camera, 0, 1 / 60, false)
  }
  emit('pointerdown', 1, 0, 0)
  emit('pointermove', 1, 880, 590)
  emit('pointerdown', 2, 870, 590)
  emit('pointermove', 2, 10, 10)
  step(180)
  assert.ok(Math.abs(camera.zoom - tunnel.camera.maxZoom) < 1e-5)
  assert.ok(Math.abs(camera.rotation.y - tunnel.camera.limit) < 1e-5)
  assert.ok(camera.position.length() < 0.5)
  emit('lostpointercapture', 1, 0, 0)
  emit('lostpointercapture', 2, 0, 0)
  step(540)
  assert.ok(camera.position.length() < 0.001 && Math.abs(camera.zoom - 1) < 0.001)
  unbind()
  emit('pointerdown', 1, 0, 0)
  emit('pointermove', 1, 880, 590)
  step(30)
  assert.ok(camera.position.length() < 0.001)
})

test('lower quality keeps a stable subset of sparks and caps the drawing buffer', () => {
  const budget = new RenderBudget(tunnel.quality)
  for (let i = 0; i < 300; i++) budget.observe(1 / 25)
  assert.equal(budget.scale, tunnel.quality.minimum)
  assert.ok(3840 * 2160 * budget.resolution(3840, 2160, 3) ** 2 <= tunnel.quality.pixelBudget)
  const count = tunnel.geometry.particles
  const few = particleData(Math.floor(count * budget.scale))
  assert.deepEqual(few, particleData(count).subarray(0, few.length))
  for (let i = 0; i < few.length; i += 3) {
    assert.ok(few[i] >= 0 && few[i] <= 2 * Math.PI)
    assert.ok(few[i + 1] > 0 && few[i + 1] < 3)
    assert.ok(few[i + 2] >= 0 && few[i + 2] < span)
  }
})
