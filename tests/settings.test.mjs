import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Color, Vector2 } from 'three'
import { schema } from '../src/settings/schema.ts'
import { createSettings, normalize, storageKey } from '../src/settings/store.ts'
import { applyLighting, VisualInput } from '../src/visualizers/shared/VisualInput.ts'
import { galaxy } from '../src/visualizers/galaxy/config.ts'
import { fluid } from '../src/visualizers/fluid/config.ts'
import { tunnel } from '../src/visualizers/tunnel/config.ts'
import { pulse } from '../src/visualizers/pulse/config.ts'

function memory(data = null) {
  return {
    writes: 0,
    getItem(key) { assert.equal(key, storageKey); return data },
    setItem(key, value) { assert.equal(key, storageKey); this.writes++; data = value },
  }
}

test('profiles inherit the approved palettes and expose only applicable controls', () => {
  const store = createSettings()
  assert.equal(store.read('Ambiente').brightness, 100)
  assert.equal(store.read('Ambiente').density, 100)
  assert.equal(store.read('Fluid').density, undefined)
  assert.equal(store.read('Galaxy').primary, galaxy.palette.inner)
  assert.equal(store.read('Fluid').accent, fluid.palette.pearl)
  assert.equal(store.read('Tunnel').secondary, tunnel.palette.violet)
  assert.equal(store.read('Pulse').primary, pulse.palette.violet)
  for (const name in schema) {
    const values = store.read(name)
    assert.ok(Object.isFrozen(values))
    for (const [key, field] of Object.entries(schema[name])) {
      assert.equal(values[key], field.initial)
      if (field.kind === 'range') assert.ok(field.min <= values[key] && values[key] <= field.max)
    }
  }
})

test('values are clamped, type checked and restricted to known keys', () => {
  const values = normalize('Pulse', {
    primary: '#C0FFEE', secondary: '#fff', accent: '#ff0000ff', brightness: -20,
    speed: Infinity, bass: NaN, density: 999, response: 70.8, extra: true, autoCamera: 'false',
  })
  assert.equal(values.primary, '#c0ffee')
  assert.equal(values.secondary, pulse.palette.pink)
  assert.equal(values.accent, pulse.palette.coral)
  assert.equal(values.brightness, 15)
  assert.equal(values.density, 100)
  assert.equal(normalize('Fluid', { movement: 0 }).movement, 35)
  assert.equal(values.speed, 100)
  assert.equal(values.bass, 100)
  assert.equal(values.response, 71)
  assert.equal(values.autoCamera, true)
  assert.ok(!Object.hasOwn(values, 'extra'))
})

test('invalid JSON, unknown versions and missing profiles fall back safely', () => {
  for (const raw of ['{', '[]', 'null', '{"version":2,"universes":{"Pulse":{"speed":25}}}']) {
    const store = createSettings(memory(raw))
    assert.deepEqual(store.read('Pulse'), normalize('Pulse', null))
  }
  const store = createSettings(memory('{"version":1,"universes":{"Fluid":{"speed":999,"primary":0},"Galaxy":null}}'))
  assert.equal(store.read('Fluid').speed, 200)
  assert.equal(store.read('Fluid').primary, fluid.palette.cyan)
  assert.deepEqual(store.read('Galaxy'), normalize('Galaxy', {}))
  assert.deepEqual(store.read('Tunnel'), normalize('Tunnel', {}))
})

test('partial updates, reload and reset are isolated; writes are coalesced', async () => {
  const storage = memory()
  const store = createSettings(storage)
  const untouched = store.read('Pulse')
  for (let i = 0; i < 100; i++) store.update('Galaxy', { density: i })
  store.update('Galaxy', { primary: '#55ff33' })
  store.update('Fluid', { primary: '#ffcc00', autoCamera: false })
  assert.equal(store.read('Pulse'), untouched)
  assert.equal(storage.writes, 0)
  await new Promise(resolve => globalThis.setTimeout(resolve, 300))
  assert.equal(storage.writes, 1)
  const next = createSettings(storage)
  assert.equal(next.read('Galaxy').density, 99)
  assert.equal(next.read('Galaxy').primary, '#55ff33')
  assert.equal(next.read('Fluid').autoCamera, false)
  next.reset('Galaxy')
  next.flush()
  next.flush()
  assert.equal(storage.writes, 2)
  assert.deepEqual(createSettings(storage).read('Galaxy'), normalize('Galaxy', {}))
  assert.deepEqual(createSettings(storage).read('Fluid'), store.read('Fluid'))
})

test('blocked storage does not disable live updates; listeners detach', () => {
  const store = createSettings({
    getItem() { throw new Error('denied') },
    setItem() { throw new Error('quota') },
  })
  let count = 0
  const stop = store.subscribe(() => count++)
  store.update('Ambiente', { brightness: 40 })
  assert.equal(store.read('Ambiente').brightness, 40)
  stop()
  store.reset('Ambiente')
  store.flush()
  assert.equal(count, 1)
})

test('visual gains preserve analyzer data, isolate bands and respect saturation', () => {
  const input = new VisualInput()
  const original = Object.freeze({ bass: .6, mid: .25, high: .4, energy: .7 })
  const s = normalize('Tunnel', {})
  const result = input.sample(original, s, 1 / 60)
  assert.deepEqual(result, original)
  assert.notEqual(result, original)
  assert.equal(input.sample(original, { ...s, bass: 200, mid: 0, high: 50 }, 1 / 60), result)
  assert.deepEqual(result, { bass: 1, mid: 0, high: .2, energy: .7 })
  input.sample(original, { ...s, response: 0 }, 1 / 60)
  assert.deepEqual(result, { bass: 0, mid: 0, high: 0, energy: 0 })
})

test('local contrast follows the music independently of gain, frame rate and pauses', () => {
  const s = normalize('Pulse', {})
  const steady = Object.freeze({ bass: .62, mid: .43, high: .3, energy: .67 })
  const peak = { ...steady, bass: .72 }
  const valley = { ...steady, bass: .54 }
  const silence = { bass: 0, mid: 0, high: 0, energy: 0 }
  const sampleAt = fps => {
    const input = new VisualInput()
    const dt = 1 / fps
    input.sample(steady, s, dt)
    for (let i = 0; i < fps / 10; i++) input.sample(peak, { ...s, bass: 0 }, dt)
    const result = input.sample(peak, s, 0)
    const lifted = result.bass
    assert.ok(lifted > peak.bass && lifted < 1)
    assert.deepEqual({ ...result, bass: steady.bass }, steady)
    assert.ok(input.sample(valley, s, dt).bass < valley.bass)
    for (let i = 0; i < 5 * fps; i++) input.sample(steady, s, dt)
    assert.ok(Math.abs(result.bass - steady.bass) < 1e-6)
    assert.deepEqual(input.sample(silence, s, dt), silence)
    assert.deepEqual(input.sample(valley, s, dt), valley)
    return lifted
  }
  assert.ok(Math.abs(sampleAt(30) - sampleAt(120)) < 1e-6)
})

test('camera speed changes integrate without jumps or resetting the angle', () => {
  const input = new VisualInput()
  const s = normalize('Fluid', {})
  assert.equal(input.advanceCamera(10, s), 10)
  assert.equal(input.advanceCamera(4, { ...s, autoCamera: false }), 10)
  assert.equal(input.advanceCamera(1, { ...s, cameraSpeed: 150 }), 11.5)
})

test('lighting preserves defaults and reserves contrast for very bright backgrounds', () => {
  const bg = new Color()
  const uniforms = { uBackground: { value: bg }, uLighting: { value: new Vector2() } }
  const s = normalize('Galaxy', {})
  applyLighting(uniforms, s, galaxy.bloom)
  assert.equal(bg.getHexString(), galaxy.palette.background.slice(1))
  assert.equal(uniforms.uLighting.value.y, galaxy.bloom)
  assert.equal(uniforms.uLighting.value.x, 1)
  applyLighting(uniforms, { ...s, background: '#ffffff', bloom: 0, brightness: 50 }, galaxy.bloom)
  assert.ok(bg.r <= .125 && bg.r === bg.g && bg.g === bg.b)
  assert.equal(uniforms.uLighting.value.y, 0)
  assert.equal(uniforms.uLighting.value.x, .5)
})
