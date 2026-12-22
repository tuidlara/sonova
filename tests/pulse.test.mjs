import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { PulseCamera } from '../src/visualizers/pulse/camera.ts'
import { pulse } from '../src/visualizers/pulse/config.ts'
import { PulseMotion } from '../src/visualizers/pulse/motion.ts'

const silence = { bass: 0, mid: 0, high: 0, energy: 0 }
const low = bass => ({ ...silence, bass, energy: bass })

function countAttacks(samples, fps) {
  const m = new PulseMotion()
  let count = 0
  for (const bass of samples) {
    m.update(low(bass), 1 / fps)
    for (let i = 0; i < m.waves.length; i += 2) {
      if (m.waves[i] === 0 && m.waves[i + 1] > 0) count++
    }
  }
  return count
}

test('two close attacks survive a shallow valley above the initial threshold', () => {
  for (const fps of [30, 60, 120]) {
    const samples = Array.from({ length: fps / 2 }, (_, i) => {
      const ms = i * 1000 / fps
      if (ms < 50) return ms * .012
      if (ms < 135) return .6 - (ms - 50) * .002
      return Math.min(.55, .43 + (ms - 135) * .003)
    })
    assert.equal(countAttacks(samples, fps), 2)
  }
})

test('a sustained note with ripple emits once; noise and slow ramps do not trigger', () => {
  assert.equal(countAttacks(Array.from({ length: 300 }, (_, i) => .62 + .018 * Math.sin(i)), 60), 1)
  assert.equal(countAttacks([0, .08, .03, .1, 0], 60), 0)
  assert.equal(countAttacks(Array.from({ length: 300 }, (_, i) => i / 300), 60), 0)
})

test('a short rebound within the guard interval does not become a delayed hit', () => {
  assert.equal(countAttacks([.4, .5, .42, .55, .55, .55, .55, .55, .55], 60), 1)
})

test('overlapping waves advance independently and fade on pause; resume can attack again', () => {
  const m = new PulseMotion()
  const waves = m.waves
  for (const bass of [.2, .48, .51, .46, .42, .38, .41, .5]) m.update(low(bass), 1 / 60)
  assert.ok(waves[0] > waves[2] && waves[1] > 0 && waves[3] > 0)
  for (let i = 0; i < 24; i++) m.update(silence, 1 / 60)
  assert.ok(waves[1] < .005 && waves[3] < .005 && m.impact < .015)
  m.update(low(.3), 1 / 60)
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
  assert.ok(b.time > 0 && b.time < a.time * .2)
  assert.ok(b.waves[1] < a.waves[1] * .35 && b.impact < a.impact * .35)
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
