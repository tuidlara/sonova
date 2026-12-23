import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { PulseCamera } from '../src/visualizers/pulse/camera.ts'
import { pulse } from '../src/visualizers/pulse/config.ts'
import { VisualInput } from '../src/visualizers/shared/VisualInput.ts'
import { normalize } from '../src/settings/schema.ts'
import { PulseMotion } from '../src/visualizers/pulse/motion.ts'

const silence = { bass: 0, mid: 0, high: 0, energy: 0 }
const low = bass => ({ ...silence, bass, energy: bass })

test('level changes alone cannot launch waves even above the old thresholds', () => {
  for (const fps of [30, 60, 120]) {
    const m = new PulseMotion()
    for (const bass of [0, .4, .5, .42, .55, .55, .55, .55, 1, .2, .8]) {
      m.update(low(bass), 1 / fps)
      assert.ok(m.waves.every((v, i) => i % 2 === 0 || v === 0))
    }
    assert.ok(m.bass > 0)
    assert.equal(m.impact, 0)
  }
})

test('overlapping waves advance independently and fade on pause; resume can attack again', () => {
  const m = new PulseMotion()
  const waves = m.waves
  m.strike(.45, 0)
  for (const bass of [.2, .48, .51, .46, .42, .38, .41, .5]) m.update(low(bass), 1 / 60)
  m.strike(.7, .01)
  assert.ok(waves[0] > waves[2] && waves[1] > 0 && waves[3] > 0)
  for (let i = 0; i < 24; i++) m.update(silence, 1 / 60)
  assert.ok(waves[1] < .005 && waves[3] < .005 && m.impact < .015)
  m.update(low(.3), 1 / 60)
  m.strike(.35, 0)
  assert.ok(waves[5] > 0)
  for (let i = 0; i < 90; i++) m.update(silence, 1 / 60)
  assert.equal(waves, m.waves)
  assert.ok(waves.every((v, i) => i % 2 ? v === 0 : v === 1))
})

test('envelopes remain independent and stable across frame rates', () => {
  for (const band in silence) {
    const input = { ...silence, [band]: .35 }
    const a = new PulseMotion(), b = new PulseMotion()
    for (let i = 0; i < 30; i++) a.update(input, 1 / 30)
    for (let i = 0; i < 90; i++) b.update(input, 1 / 90)
    assert.ok(a[band] > 0 && a[band] < 1)
    assert.ok(Math.abs(a[band] - b[band]) < 1e-6)
    for (const other in silence) if (other !== band) assert.equal(a[other], 0)
  }
})

test('reduced motion attenuates movement, impact and wave strength', () => {
  const a = new PulseMotion(), b = new PulseMotion()
  a.update(low(.8), 1 / 60)
  b.update(low(.8), 1 / 60, true)
  const input = new VisualInput()
  for (const m of [a, b]) {
    const hits = [{ strength: .8, age: .01 }]
    input.deliver(() => hits.pop(), m, normalize('Pulse', {}), m === b)
  }
  assert.ok(b.time > 0 && b.time < a.time * .2)
  assert.ok(b.waves[1] < a.waves[1] * .35 && b.impact < a.impact * .35)
})

test('portrait framing preserves the crystal’s horizontal field of view', () => {
  const controls = new PulseCamera(), camera = new PerspectiveCamera()
  controls.update(camera, 1.8, 1 / 60, true)
  const landscape = camera.position.length()
  controls.update(camera, .5, 1 / 60, true)
  assert.ok(Math.abs(camera.position.length() * .5 - landscape) < .001)
})

test('orbit respects zoom and pitch limits, portrait framing and reduced motion', () => {
  const controls = new PulseCamera(), camera = new PerspectiveCamera()
  const step = (aspect, reduced) => {
    for (let i = 0; i < 240; i++) controls.update(camera, aspect, 1 / 60, reduced)
  }
  step(1.6, true)
  assert.equal(camera.position.x, 0)
  controls.drag(1, 2)
  controls.magnify(.01)
  step(1.6, true)
  assert.ok(Math.abs(camera.position.length() - pulse.camera.distance * pulse.camera.minZoom) < .001)
  assert.ok(camera.position.y < camera.position.length() * .995)
  controls.magnify(100)
  step(1.6, true)
  const far = camera.position.length()
  assert.ok(Math.abs(far - pulse.camera.distance * pulse.camera.maxZoom) < .001)
  step(.5, true)
  assert.ok(camera.position.length() > far)
  const before = camera.position.clone()
  step(.5, false)
  assert.ok(camera.position.distanceTo(before) > .1)
})
