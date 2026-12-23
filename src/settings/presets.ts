import { official, type PresetUniverse } from './official.ts'
import { normalize, record, schema, type Settings, type Value } from './schema.ts'

export const presetLimit = 20
export const nameLimit = 32
export const presetVersion = 1

type Official = typeof official[PresetUniverse][number]
export type CustomPreset = Readonly<{
  id: string
  universe: PresetUniverse
  name: string
  kind: 'custom'
  version: typeof presetVersion
  snapshot: Settings<PresetUniverse>
  createdAt: number
  updatedAt: number
}>
export type Preset = Official | CustomPreset
export type PresetAction =
  | { type: 'create'; name: string }
  | { type: 'rename'; id: string; name: string }
  | { type: 'update' | 'delete'; id: string }

export function cleanName(raw: string) {
  return raw.normalize('NFC').trim().replace(/\s+/gu, ' ')
}

export function nameError(universe: PresetUniverse, name: string, items: readonly CustomPreset[], except?: string) {
  if (!name || name.length > nameLimit || /[\p{Cc}\p{Cf}]/u.test(name)) {
    return 'Use um nome visível de até ' + nameLimit + ' caracteres.'
  }
  const duplicate = (item: Preset) => item.universe === universe && item.id !== except &&
    item.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR')
  if (official[universe].some(duplicate) || items.some(duplicate)) return 'Esse nome já está em uso.'
  return null
}

export function differs(preset: Preset, values: Record<string, Value>) {
  const saved: Record<string, Value> = preset.snapshot
  return Object.keys(saved).some(key => saved[key] !== values[key])
}

function isUniverse(value: unknown): value is PresetUniverse {
  return typeof value === 'string' && Object.hasOwn(official, value)
}

function validTime(time: unknown): time is number {
  return typeof time === 'number' && Number.isSafeInteger(time) && time > 0 && time <= 8640000000000000
}

export function restorePresets(raw: unknown) {
  const data = record(raw)
  const items: CustomPreset[] = []
  const active: Partial<Record<PresetUniverse, string>> = {}
  if (data.version === presetVersion) {
    const ids = new Set<string>()
    for (const entry of Array.isArray(data.items) ? data.items : []) {
      const { id, universe, name, kind, version, snapshot, createdAt, updatedAt } = record(entry)
      if (!isUniverse(universe) || kind !== 'custom' || version !== presetVersion ||
        typeof id !== 'string' || !/^user:[a-f0-9]{32}$/.test(id) || ids.has(id) ||
        typeof name !== 'string' || !validTime(createdAt) || !validTime(updatedAt) || updatedAt < createdAt) continue
      if (items.filter(p => p.universe === universe).length >= presetLimit) continue
      const label = cleanName(name)
      if (nameError(universe, label, items) || !Object.keys(record(snapshot)).some(k => Object.hasOwn(schema[universe], k))) continue
      ids.add(id)
      items.push(Object.freeze({
        id, name: label, universe, kind, version, createdAt, updatedAt,
        snapshot: normalize(universe, snapshot),
      }))
    }
    for (const [key, id] of Object.entries(record(data.active))) {
      if (isUniverse(key) && typeof id === 'string' &&
        (official[key].some(p => p.id === id) || items.some(p => p.universe === key && p.id === id))) {
        active[key] = id
      }
    }
  }
  return { items: Object.freeze(items), active }
}

export function newPresetId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return 'user:' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}
