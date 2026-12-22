import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera } from 'three'
import { FluidCamera } from '../src/visualizers/fluid/camera.ts'
import { fluid } from '../src/visualizers/fluid/config.ts'
import { FluidMotion } from '../src/visualizers/fluid/motion.ts'
import { RenderBudget } from '../src/visualizers/shared/RenderBudget.ts'

const quiet = { bass: 0, mid: 0, high: 0, energy: 0 }

test('idle flow advances without pressure and respects reduced motion', () => {
  const normal = new FluidMotion(), reduced = new FluidMotion()
  for (let i = 0; i < 120; i++) {
    normal.update(quiet, 1 / 60)
    reduced.update(quiet, 1 / 60, true)
  }
  assert.ok(normal.time > reduced.time && reduced.time > 0)
  assert.ok(normal.pressure.every(x => x === 0))
  for (const key in quiet) assert.equal(normal[key], 0)
})

test('each channel is bounded, independent and damped in seconds', () => {
  for (const key in quiet) {
    const a = new FluidMotion(), b = new FluidMotion()
    const input = { ...quiet, [key]: 1 }
    a.update(input, 1 / 30)
    b.update(input, 1 / 60)
    assert.ok(b[key] > 0 && b[key] < a[key] && a[key] < 1)
    b.update(input, 1 / 60)
    assert.ok(Math.abs(a[key] - b[key]) < 1e-6)
    for (const other in quiet) if (other !== key) assert.equal(a[other], 0)
    if (key === 'energy') assert.ok(a.time > fluid.speed / 30)
    if (key !== 'bass') assert.ok(a.pressure.every(x => x === 0))
  }
})

test('bass fronts propagate, settle on sustained notes and clear after pause', () => {
  const m = new FluidMotion()
  const note = { ...quiet, bass: 0.65, energy: 0.65 }
  const history = m.pressure
  m.update(note, 1 / 30)
  const onset = history[0]
  assert.ok(onset > 0.1)
  for (let i = 0; i < 12; i++) m.update(note, 1 / 60)
  assert.equal(history[6], onset)
  for (let i = 0; i < 150; i++) m.update(note, 1 / 60)
  assert.ok(history.every(x => x === 0))
  assert.ok(m.bass > 0.5)
  for (let i = 0; i < 120; i++) m.update(quiet, 1 / 60)
  assert.ok(m.bass < 0.001 && m.energy < 0.001)
  m.update(note, 1 / 30)
  assert.ok(m.pressure[0] > 0.1)
  for (let i = 0; i < 120; i++) m.update(quiet, 1 / 60)
  assert.equal(history, m.pressure)
  assert.ok(history.every(x => x === 0))
})

test('drag, pinch, automatic drift and teardown preserve the camera bounds', () => {
  const controls = new FluidCamera(), camera = new PerspectiveCamera()
  const canvas = Object.assign(new globalThis.EventTarget(), {
    clientWidth: 390, clientHeight: 844, setPointerCapture() {},
  })
  const release = controls.bind(canvas)
  const emit = (type, pointerId, clientX, clientY) => canvas.dispatchEvent(
    Object.assign(new globalThis.Event(type), { pointerId, clientX, clientY, button: 0 }))
  const tick = () => {
    for (let i = 0; i < 240; i++) controls.update(camera, 390 / 844, 2, 1 / 60, false)
  }
  emit('pointerdown', 1, 10, 10)
  emit('pointermove', 1, 380, 830)
  emit('pointerdown', 2, 370, 830)
  emit('pointermove', 2, 10, 50)
  tick()
  const c = fluid.camera
  const p = camera.position
  assert.ok(Math.abs(p.z - c.distance*c.minZoom) < 1e-6)
  assert.ok(Math.abs(p.x/p.z + c.yaw) < 1e-6 && Math.abs(p.y/p.z - c.pitch) < 1e-6)
  release()
  emit('pointerdown', 1, 380, 830)
  emit('pointermove', 1, 10, 10)
  tick()
  assert.ok(p.x/p.z > -c.yaw && p.x/p.z < -c.yaw + c.drift)
})

test('fluid render budget caps high DPI and recovers after slow frames', () => {
  const budget = new RenderBudget(fluid.quality)
  assert.ok(budget.resolution(3840, 2160, 3) ** 2 * 3840 * 2160 <= fluid.quality.pixelBudget + 1)
  for (let i = 0; i < 300; i++) budget.observe(1 / 25)
  assert.equal(budget.scale, fluid.quality.minimum)
  for (let i = 0; i < 1000; i++) budget.observe(1 / 60)
  assert.equal(budget.scale, 1)
})
