import assert from 'node:assert/strict'
import { test } from 'node:test'
import { catalogs, languages, localeOf, withFallback } from '../src/i18n/catalog.ts'
import { schema } from '../src/settings/schema.ts'
import { official } from '../src/settings/official.ts'
import { createSettings } from '../src/settings/store.ts'
import { AudioEngine } from '../src/audio/AudioEngine.ts'

test('English is the default for missing or invalid preferences and messages', () => {
  for (const value of [null, '', 'fr', 'pt', 'constructor', '__proto__']) assert.equal(localeOf(value), 'en')
  for (const code of Object.keys(languages)) assert.equal(localeOf(code), code)
  const partial = withFallback({ play: 'Reproducir' })
  assert.equal(partial.play, 'Reproducir')
  assert.equal(partial.pause, catalogs.en.pause)
  assert.equal(partial.scene('Galaxy'), catalogs.en.scene('Galaxy'))
})

test('every locale covers all controls and preserves names in dynamic text', () => {
  for (const code of Object.keys(languages)) {
    const messages = catalogs[code]
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(catalogs.en).sort())
    for (const [key, value] of Object.entries(messages)) {
      assert.equal(typeof value, typeof catalogs.en[key])
      if (typeof value === 'string') assert.ok(value.trim())
    }
    for (const [name, fields] of Object.entries(schema)) {
      assert.ok(messages.scene(name).includes(name))
      for (const control of Object.values(fields)) assert.ok(messages[control.label].trim())
      for (const preset of official[name]) assert.ok(messages.manage(preset.name).includes(preset.name))
    }
    const custom = 'Mi céu 🌙 $&'
    assert.ok(messages.confirmDelete(custom).includes(custom))
    assert.ok(messages.confirmUpdate(custom).includes(custom))
  }
})

test('existing errors can be translated again without repeating the failed action', () => {
  const engine = new AudioEngine()
  engine.load({ size: 0, type: 'audio/mpeg', name: 'empty.mp3' })
  const store = createSettings()
  const duplicate = store.presets.manage('Pulse', { type: 'create', name: 'Original' })
  for (const error of [engine.getSnapshot().error, duplicate]) {
    assert.equal(new Set(Object.values(catalogs).map(t => t[error])).size, 3)
  }
})
