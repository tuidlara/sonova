import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { AmbientCamera } from '../src/visualizers/ambient/camera.ts'
import { ambient } from '../src/visualizers/ambient/config.ts'
import { AmbientMotion } from '../src/visualizers/ambient/motion.ts'
import { particleData } from '../src/visualizers/ambient/particles.ts'
import { RenderBudget } from '../src/visualizers/shared/RenderBudget.ts'
import { VisualInput } from '../src/visualizers/shared/VisualInput.ts'
import { createSettings, normalize } from '../src/settings/store.ts'
import { official } from '../src/settings/official.ts'

const silence = { bass: 0, mid: 0, high: 0, energy: 0 }
const loud = { bass: .83, mid: .5, high: .3, energy: .9 }

test('adaptive prefixes contain both sheets and airborne grains in deterministic proportions', () => {
  const full = particleData(ambient.particles)
  const budget = new RenderBudget(ambient.quality)
  for (let i = 0; i < 300; i++) budget.observe(1 / 24)
  assert.equal(budget.scale, ambient.quality.minimum)
  const count = Math.floor(ambient.particles * ambient.compactFraction * budget.scale)
  const small = particleData(count)
  for (const key of ['position', 'traits']) {
    assert.deepEqual(small[key], full[key].subarray(0, count * 3))
  }
  const totals = [0, 0, 0]
  for (let i = 0; i < count * 3; i += 3) {
    const layer = small.position[i + 2]
    totals[layer]++
    assert.ok(Math.abs(small.position[i]) <= 1.651 && Math.abs(small.position[i + 1]) <= 1)
    assert.ok(Math.abs(small.traits[i + 2]) <= (layer === 2 ? 6 : .038))
  }
  assert.ok(totals[0] > totals[1] && totals[1] > totals[2] && totals[2] > 0)
  assert.ok(3840 * 2160 * budget.resolution(3840, 2160, 3) ** 2 <= ambient.quality.pixelBudget)
})

test('silence keeps the flow moving and never injects audio into the wave history', () => {
  const m = new AmbientMotion()
  const history = m.tide
  for (let i = 0; i < 3600; i++) m.update(silence, 1 / 60)
  assert.ok(m.time > 0 && m.tide.every(v => v === 0))
  assert.equal(m.tide, history)
  for (const key in silence) assert.equal(m[key], 0)
})

test('bass history travels over time, settles on sustained notes and decays on pause', () => {
  const a = new AmbientMotion(), b = new AmbientMotion()
  for (let i = 0; i < 10; i++) {
    a.update(loud, .02)
    b.update(loud, .02, false, 2)
  }
  assert.ok(a.tide[0] > a.tide[3] && a.tide[6] === 0)
  assert.deepEqual(a.tide, b.tide)
  assert.equal(b.time, 2 * a.time)
  for (let i = 0; i < 180; i++) a.update(loud, 1 / 60)
  assert.ok(a.tide.every(v => Math.abs(v - a.bass) < 1e-5))
  const t = a.time
  for (let i = 0; i < 150; i++) a.update(silence, 1 / 60)
  assert.ok(a.time > t && a.tide.every(v => v < .0001))
  for (const key in silence) assert.ok(a[key] < .0001)
  a.update(loud, .04)
  assert.ok(a.bass > .1)
})

test('the four response curves are bounded, independent and stable across frame rates', () => {
  for (const band in silence) {
    const signal = { ...silence, [band]: .4 }
    const a = new AmbientMotion(), b = new AmbientMotion()
    for (let i = 0; i < 30; i++) a.update(signal, 1 / 30)
    for (let i = 0; i < 120; i++) b.update(signal, 1 / 120)
    assert.ok(a[band] > 0 && a[band] < 1)
    assert.ok(Math.abs(a[band] - b[band]) < 1e-6)
    for (const other in silence) if (other !== band) assert.equal(a[other], 0)
    if (band !== 'bass') assert.ok(a.tide.every(v => v === 0))
    if (band === 'energy') assert.ok(a.time > .58)
  }
})

test('particles travel faster in intense passages and wrap without moving the tide clock', () => {
  const calm = { bass: .35, mid: .37, high: .12, energy: .43 }
  const intense = { bass: .62, mid: .44, high: .3, energy: .67 }
  const a = new AmbientMotion(), b = new AmbientMotion()
  for (let i = 0; i < 180; i++) {
    a.update(calm, 1 / 60)
    b.update(intense, 1 / 60)
  }
  assert.ok(b.flow > 1.4 * a.flow && b.returnFlow > a.returnFlow)
  assert.ok(b.flow > b.returnFlow && b.returnFlow > 0)
  assert.equal(a.phase, b.phase)

  const fast = new AmbientMotion()
  for (let i = 0; i < 3600; i++) fast.update(intense, 1 / 60, false, 2)
  assert.ok(fast.flow >= 0 && fast.flow < 3.3)
  assert.ok(fast.returnFlow >= 0 && fast.returnFlow < 3.3)
  assert.ok(fast.tide.every(v => Math.abs(v - fast.bass) < 1e-5))
})

test('reduced motion attenuates the flow and all envelopes, including delayed bass', () => {
  const a = new AmbientMotion(), b = new AmbientMotion()
  for (let i = 0; i < 120; i++) {
    a.update(loud, 1 / 60)
    b.update(loud, 1 / 60, true)
  }
  assert.ok(b.time > 0 && b.time < a.time * .2)
  assert.ok(b.flow > 0 && b.flow < a.flow * .2)
  assert.ok(b.returnFlow > 0 && b.returnFlow < a.returnFlow * .2)
  for (const band in silence) assert.ok(b[band] < a[band] * .31)
  assert.ok(b.tide[12] < a.tide[12] * .31)
})

test('manual drag, pinch, wheel, bounded orbit and listener cleanup', () => {
  const controls = new AmbientCamera(), camera = new PerspectiveCamera(42, 1.6)
  const canvas = Object.assign(new globalThis.EventTarget(), {
    clientWidth: 900, clientHeight: 600, setPointerCapture() {},
  })
  const unbind = controls.bind(canvas)
  const emit = (type, pointerId, clientX, clientY, deltaY = 0) => canvas.dispatchEvent(
    Object.assign(new globalThis.Event(type), { button: 0, pointerId, clientX, clientY, deltaY }))
  const step = (auto = false) => {
    for (let i = 0; i < 200; i++) controls.update(camera, 1.6, i / 60, 1 / 60, auto)
  }
  const distance = () => Math.hypot(camera.position.x, camera.position.y + .25, camera.position.z)
  step()
  assert.equal(camera.position.x, 0)
  emit('pointerdown', 1, 0, 0)
  emit('pointermove', 1, 850, 590)
  emit('pointerdown', 2, 870, 590)
  emit('pointermove', 2, 20, 10)
  step(true)
  assert.ok(Math.abs(distance() - ambient.camera.minZoom * ambient.camera.distance) < 1e-5)
  assert.ok(camera.position.x < -1 && camera.position.z > distance() * .8)
  for (const id of [1, 2]) emit('lostpointercapture', id, 0, 0)
  for (let i = 0; i < 6; i++) emit('wheel', 0, 0, 0, 240)
  step()
  assert.ok(Math.abs(distance() - ambient.camera.maxZoom * ambient.camera.distance) < 1e-5)
  const before = camera.position.clone()
  unbind()
  emit('wheel', 0, 0, 0, -240)
  step()
  assert.ok(camera.position.distanceTo(before) < 1e-5)
  step(true)
  assert.ok(camera.position.distanceTo(before) > .1)
})

test('adaptive recovery restores the full drawing buffer on the first step back to 100%', () => {
  const budget = new RenderBudget(ambient.quality)
  for (let i = 0; i < 240; i++) budget.observe(1 / 30)
  assert.equal(budget.scale, .5)
  for (let i = 0; i < 605; i++) budget.observe(1 / 60)
  assert.equal(budget.resolution(1280, 720, 1), 1)
})

test('old brightness-only profiles migrate; named Ambiente presets persist and reset independently', () => {
  let data = JSON.stringify({ version: 1, universes: { Ambiente: { brightness: 67 } } })
  const storage = { getItem: () => data, setItem: (_, v) => { data = v } }
  const store = createSettings(storage)
  assert.deepEqual(store.read('Ambiente'), { ...normalize('Ambiente', {}), brightness: 67 })
  const names = official.Ambiente.map(p => p.name)
  assert.deepEqual(names, ['Original', 'Ocean', 'Aurora', 'Dusk'])
  const other = store.read('Galaxy')
  for (const p of official.Ambiente) {
    assert.ok(store.presets.apply('Ambiente', p.id))
    assert.deepEqual(store.read('Ambiente'), p.snapshot)
  }
  store.update('Ambiente', { depth: 999, bass: 0, height: -20 })
  assert.equal(store.read('Ambiente').height, 35)
  assert.equal(store.read('Ambiente').depth, 145)
  assert.equal(new VisualInput().sample(loud, store.read('Ambiente'), 1 / 60).bass, 0)
  assert.equal(store.presets.manage('Ambiente', { type: 'create', name: 'Maré' }), null)
  assert.equal(store.read('Galaxy'), other)
  const next = createSettings(storage)
  assert.equal(next.presets.selected('Ambiente').name, 'Maré')
  assert.deepEqual(next.read('Ambiente'), store.read('Ambiente'))
  next.reset('Ambiente')
  assert.equal(next.presets.selected('Ambiente').name, 'Original')
  assert.deepEqual(next.read('Ambiente'), official.Ambiente[0].snapshot)
  next.flush()
})
