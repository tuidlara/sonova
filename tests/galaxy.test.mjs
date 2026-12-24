import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { Orbit } from '../src/visualizers/galaxy/camera.ts'
import { galaxy } from '../src/visualizers/galaxy/config.ts'
import { GalaxyMotion } from '../src/visualizers/galaxy/motion.ts'
import { particleData, spiral } from '../src/visualizers/galaxy/particles.ts'
import { RenderBudget } from '../src/visualizers/galaxy/quality.ts'

const silence = { bass: 0, mid: 0, high: 0, energy: 0 }

test('seeded stars preserve their positions and traits at lower draw counts', () => {
  const disk = particleData(5000)
  const compact = particleData(1000)
  assert.deepEqual(disk.position.slice(0, 3000), compact.position)
  assert.deepEqual(disk.traits.slice(0, 3000), compact.traits)
  assert.notDeepEqual(compact.position, particleData(1000, true).position)
  assert.ok(disk.position.every(Number.isFinite))
  assert.ok(disk.traits.every(x => x >= 0 && x <= 1))
})

test('the disk clusters around spiral arms and has depth on both sides', () => {
  const { position } = particleData(10000)
  let above = 0, below = 0, nearArm = 0
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i], y = position[i + 1], z = position[i + 2]
    const angle = Math.atan2(z, x) - spiral(Math.hypot(x, z))
    if (Math.abs(Math.sin(angle)) < 0.45) nearArm++
    if (y > 0.1) above++
    if (y < -0.1) below++
  }
  assert.ok(above > 1500 && below > 1500)
  assert.ok(nearArm > 5000)
})

test('silent ambience moves without creating music events', () => {
  const motion = new GalaxyMotion()
  for (let i = 0; i < 600; i++) motion.update(silence, 1 / 60)
  assert.ok(motion.time > 0 && motion.rotation > 0)
  for (const key of Object.keys(silence)) assert.equal(motion[key], 0)
  for (const i of [1, 3, 5]) assert.equal(motion.waves[i], 0)
})

test('a bass onset triggers a travelling front, not a repeating beat; pause releases it', () => {
  const motion = new GalaxyMotion()
  const note = { ...silence, bass: 0.34, energy: 0.34 }
  motion.update(note, 1 / 60)
  const strength = motion.waves[1]
  assert.ok(strength > 0.4)
  for (let i = 0; i < 40; i++) motion.update(note, 1 / 60)
  assert.ok(motion.waves[0] > 3 && motion.waves[1] < strength)
  assert.equal(motion.waves[3], 0)
  for (let i = 0; i < 60; i++) motion.update(silence, 1 / 60)
  assert.ok(motion.waves[1] < 0.001 && motion.bass < 0.001)
  motion.update(note, 1 / 60)
  assert.ok(motion.waves[3] > 0.4)
})

test('band envelopes remain independent, bounded and time based', () => {
  for (const band of Object.keys(silence)) {
    const a = new GalaxyMotion(), b = new GalaxyMotion()
    const input = { ...silence, [band]: 0.24 }
    for (let i = 0; i < 60; i++) a.update(input, 1 / 60)
    for (let i = 0; i < 30; i++) b.update(input, 1 / 30)
    assert.ok(a[band] > 0.3 && a[band] < 1)
    assert.ok(Math.abs(a[band] - b[band]) < 1e-6)
    for (const key of Object.keys(silence)) if (key !== band) assert.equal(a[key], 0)
  }
})

test('adaptive rendering respects pixel budget, lower bound and recovery', () => {
  const budget = new RenderBudget()
  const pixels = 3840 * 2160
  assert.ok(pixels * budget.resolution(3840, 2160, 2) ** 2 <= galaxy.quality.pixelBudget + 1)
  for (let i = 0; i < 300; i++) budget.observe(1 / 25)
  assert.equal(budget.scale, galaxy.quality.minimum)
  for (let i = 0; i < 1400; i++) budget.observe(1 / 75)
  assert.equal(budget.scale, 1)
})

test('Galaxy crosses the disk smoothly and stays clear of both poles during automatic orbit', () => {
  for (const aspect of [1.8, .45]) {
    const camera = new PerspectiveCamera()
    const orbit = new Orbit()
    const canvas = Object.assign(new globalThis.EventTarget(), {
      clientWidth: 600 * aspect, clientHeight: 600, setPointerCapture() {},
    })
    const unbind = orbit.bind(canvas)
    const emit = (type, clientY) => canvas.dispatchEvent(Object.assign(new globalThis.Event(type),
      { button: 0, pointerId: 1, clientX: 100, clientY }))
    orbit.update(camera, aspect, 0, 1 / 60, false)
    for (const sign of [-1, 1]) {
      emit('pointerdown', 300)
      emit('pointermove', 300 + sign * 1200)
      emit('lostpointercapture', 0)
      const previous = camera.quaternion.clone()
      const distance = camera.position.length()
      for (let i = 1; i <= 480; i++) {
        orbit.update(camera, aspect, i / 60, 1 / 60, false)
        assert.ok(previous.angleTo(camera.quaternion) < .4)
        previous.copy(camera.quaternion)
        assert.ok(Math.abs(camera.position.length() - distance) < 1e-6)
        assert.ok(Math.hypot(camera.position.x, camera.position.z) > distance * .01)
      }
      assert.ok(sign * camera.position.y > .99 * distance)
      const x = camera.position.x
      orbit.update(camera, aspect, 8.02, 1 / 60, false)
      assert.notEqual(camera.position.x, x)
    }
    unbind()
  }
})

test('camera eases into bounded zoom, handles touch pinch and releases listeners', () => {
  const camera = new PerspectiveCamera()
  const orbit = new Orbit()
  const canvas = Object.assign(new globalThis.EventTarget(), {
    clientWidth: 900, clientHeight: 600, setPointerCapture() {},
  })
  const unbind = orbit.bind(canvas)
  const emit = (type, props) => canvas.dispatchEvent(Object.assign(new globalThis.Event(type), props))
  const tick = n => {
    for (let i = 0; i < n; i++) orbit.update(camera, 1.5, 0, 1 / 60, false)
    return camera.position.length()
  }
  const { distance, minZoom, maxZoom } = galaxy.camera
  emit('pointerdown', { button: 0, pointerId: 1, clientX: 10, clientY: 20 })
  emit('pointerdown', { button: 0, pointerId: 2, clientX: 30, clientY: 20 })
  emit('pointermove', { pointerId: 2, clientX: 400, clientY: 20 })
  assert.ok(tick(1) > minZoom * distance)
  assert.ok(Math.abs(tick(180) - minZoom * distance) < 1e-5)
  for (let i = 0; i < 10; i++) emit('wheel', { deltaY: 500 })
  assert.ok(Math.abs(tick(180) - maxZoom * distance) < 1e-5)
  unbind()
  emit('wheel', { deltaY: -500 })
  assert.ok(Math.abs(tick(180) - maxZoom * distance) < 1e-5)
})
