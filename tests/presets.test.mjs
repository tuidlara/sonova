import { test } from 'node:test'
import assert from 'node:assert/strict'
import { official } from '../src/settings/official.ts'
import { presetLimit, nameLimit } from '../src/settings/presets.ts'
import { createSettings, normalize, storageKey } from '../src/settings/store.ts'

function memory(data = null) {
  return {
    getItem(key) { assert.equal(key, storageKey); return data },
    setItem(key, value) { assert.equal(key, storageKey); data = value },
    read() { return JSON.parse(data) },
  }
}

test('20 immutable designs, exact originals and distinct non-color settings', () => {
  const ids = new Set()
  assert.equal(official.Ambiente.length, 4)
  for (const [universe, designs] of Object.entries(official)) {
    const defaults = normalize(universe, null)
    assert.equal(designs.length, 4)
    assert.deepEqual(designs[0].snapshot, defaults)
    assert.equal(new Set(designs.map(p => p.snapshot.speed)).size, 4)
    for (const preset of designs) {
      ids.add(preset.id)
      assert.equal(preset.universe, universe)
      assert.equal(preset.kind, 'official')
      assert.ok(Object.isFrozen(preset) && Object.isFrozen(preset.snapshot))
      assert.deepEqual(preset.snapshot, normalize(universe, preset.snapshot))
      if (preset.name !== 'Original') {
        const changed = Object.keys(defaults).filter(k => typeof defaults[k] === 'number' && preset.snapshot[k] !== defaults[k])
        assert.ok(changed.length >= 6)
      }
    }
  }
  assert.equal(ids.size, 20)
})

test('each application publishes a single full snapshot without leaking previous settings', () => {
  const store = createSettings()
  const p = store.presets
  const fluid = store.read('Fluid')
  for (const design of official.Galaxy) {
    store.update('Galaxy', { autoCamera: false, speed: 200, high: 0 })
    let events = 0
    const stop = store.subscribe(() => {
      events++
      assert.equal(p.selected('Galaxy'), design)
      assert.equal(p.modified('Galaxy'), false)
      assert.deepEqual(store.read('Galaxy'), design.snapshot)
    })
    assert.equal(p.apply('Galaxy', design.id), true)
    stop()
    assert.equal(events, 1)
    assert.notEqual(store.read('Galaxy'), design.snapshot)
    assert.equal(store.read('Fluid'), fluid)
  }
  store.flush()
})

test('edits are reversible, save a separate copy, and only explicit update changes its snapshot', () => {
  const store = createSettings()
  const p = store.presets
  const design = official.Pulse[2]
  p.apply('Pulse', design.id)
  store.update('Pulse', { waves: 13 })
  assert.ok(p.modified('Pulse'))
  store.update('Pulse', { waves: design.snapshot.waves })
  assert.equal(p.modified('Pulse'), false)
  store.update('Pulse', { waves: 13, autoCamera: false, accent: '#123456' })
  assert.equal(p.manage('Pulse', { type: 'create', name: '  Noite   azul ' }), null)
  const saved = p.selected('Pulse')
  assert.equal(saved.name, 'Noite azul')
  assert.ok(Object.isFrozen(saved) && Object.isFrozen(saved.snapshot) && Object.isFrozen(p.items()))
  assert.notEqual(saved.snapshot, store.read('Pulse'))
  store.update('Pulse', { waves: 80 })
  assert.equal(saved.snapshot.waves, 13)
  assert.ok(p.modified('Pulse'))
  p.manage('Pulse', { type: 'rename', id: saved.id, name: 'Safira' })
  assert.equal(p.selected('Pulse').snapshot.waves, 13)
  assert.equal(p.selected('Pulse').name, 'Safira')
  p.manage('Pulse', { type: 'update', id: saved.id })
  const updated = p.selected('Pulse')
  assert.equal(updated.snapshot.waves, 80)
  assert.ok(updated.updatedAt >= saved.createdAt)
  assert.equal(p.modified('Pulse'), false)
  store.reset('Pulse')
  assert.equal(p.selected('Pulse'), official.Pulse[0])
  p.apply('Pulse', updated.id)
  assert.deepEqual(store.read('Pulse'), updated.snapshot)
  assert.notEqual(store.read('Pulse'), updated.snapshot)
  p.manage('Pulse', { type: 'delete', id: updated.id })
  assert.deepEqual(store.read('Pulse'), updated.snapshot)
  assert.equal(p.apply('Pulse', updated.id), false)
  assert.equal(p.items().length, 0)
})

test('official presets, foreign IDs and unsupported universes cannot be mutated', () => {
  const store = createSettings()
  const p = store.presets
  p.manage('Tunnel', { type: 'create', name: 'Corrida' })
  const custom = p.selected('Tunnel')
  const initial = store.read('Galaxy')
  for (const id of [official.Galaxy[1].id, custom.id, 'missing']) {
    for (const type of ['rename', 'update', 'delete']) {
      assert.ok(p.manage('Galaxy', { type, id, name: 'Sobrescrito' }))
    }
  }
  assert.equal(p.apply('Galaxy', custom.id), false)
  assert.equal(p.apply('Galaxy', official.Tunnel[0].id), false)
  assert.ok(p.manage('Unknown', { type: 'create', name: 'Teste' }))
  assert.equal(p.apply('Ambiente', custom.id), false)
  assert.equal(p.apply('Unknown', custom.id), false)
  assert.equal(store.read('Galaxy'), initial)
  assert.equal(p.items()[0], custom)
})

test('names and limits are scoped per universe, IDs are unique', () => {
  const p = createSettings().presets
  const save = (name, u = 'Galaxy') => p.manage(u, { type: 'create', name })
  for (const name of ['', '   ', 'a'.repeat(nameLimit + 1), 'EMERALD', 'original', '\u200b']) assert.ok(save(name))
  assert.equal(save('Órbita'), null)
  assert.ok(save(' O\u0301RBITA '))
  assert.equal(save('Órbita', 'Fluid'), null)
  for (let i = 1; i < presetLimit; i++) assert.equal(save('Teste ' + i), null)
  assert.ok(save('Extra'))
  assert.equal(new Set(p.items().map(item => item.id)).size, presetLimit + 1)
  assert.ok(p.manage('Galaxy', { type: 'rename', id: p.items()[0].id, name: 'Órbita' }))
})

test('reload preserves the base preset and separate unsaved edits, deletion persists', () => {
  const storage = memory()
  const store = createSettings(storage)
  store.presets.apply('Tunnel', official.Tunnel[3].id)
  store.presets.manage('Fluid', { type: 'create', name: 'Prata' })
  const saved = store.presets.selected('Fluid')
  store.update('Fluid', { reflection: 10 })
  store.flush()
  const next = createSettings(storage)
  assert.equal(next.read('Fluid').reflection, 10)
  assert.ok(next.presets.modified('Fluid'))
  assert.deepEqual(next.presets.selected('Fluid'), saved)
  assert.equal(next.presets.selected('Tunnel'), official.Tunnel[3])
  next.presets.manage('Fluid', { type: 'delete', id: saved.id })
  assert.equal(createSettings(storage).presets.items().length, 0)
  assert.equal(createSettings(storage).read('Fluid').reflection, 10)
})

test('reject malformed records individually, clamp values and fill missing settings', () => {
  const storage = memory()
  createSettings(storage).presets.manage('Pulse', { type: 'create', name: 'Teste' })
  const data = storage.read()
  const item = data.presets.items[0]
  const valid = { ...item, snapshot: { speed: -20, core: 999, primary: 'red', junk: 22 } }
  data.presets.items = [
    null, {}, { ...item, version: 99 }, { ...item, id: official.Pulse[2].id },
    { ...item, kind: 'official' }, { ...item, universe: 'Unknown' },
    { ...item, name: 'Original' }, { ...item, createdAt: -1 }, { ...item, snapshot: [] },
    valid, { ...item, name: 'Duplicado' },
  ]
  data.presets.active.Galaxy = item.id
  const next = createSettings(memory(JSON.stringify(data)))
  assert.equal(next.presets.items().length, 1)
  assert.equal(next.presets.selected('Galaxy'), official.Galaxy[0])
  assert.deepEqual(next.presets.selected('Pulse').snapshot, { ...normalize('Pulse', {}), speed: 10, core: 180 })
  data.presets.version = 900
  data.universes.Pulse.core = 42
  const future = createSettings(memory(JSON.stringify(data)))
  assert.equal(future.presets.items().length, 0)
  assert.equal(future.read('Pulse').core, 42)
})

test('a failed write is visible and does not break the in-memory library', () => {
  const storage = memory()
  const store = createSettings(storage)
  const set = storage.setItem
  storage.setItem = () => { throw new Error('quota') }
  store.presets.manage('Pulse', { type: 'create', name: 'Temporário' })
  assert.ok(store.presets.storageFailed())
  const id = store.presets.selected('Pulse').id
  storage.setItem = set
  store.presets.manage('Pulse', { type: 'rename', id, name: 'Salvo' })
  assert.equal(store.presets.storageFailed(), false)
  assert.equal(createSettings(storage).presets.selected('Pulse').name, 'Salvo')
})
