import { normalize, record, schema, type Settings, type Universe } from './schema.ts'
import { official, type PresetUniverse } from './official.ts'
import {
  cleanName, differs, nameError, newPresetId, presetLimit, presetVersion, restorePresets,
  type CustomPreset, type Preset, type PresetAction,
} from './presets.ts'

export { normalize } from './schema.ts'
export const storageKey = 'sonova.visuals'
const version = 1
type StorageAccess = Pick<Storage, 'getItem' | 'setItem'>
type Profiles = { [U in Universe]: Settings<U> }

function restore(storage: StorageAccess | undefined) {
  let saved: Record<string, unknown> = {}
  try {
    const data = record(JSON.parse(storage?.getItem(storageKey) ?? 'null'))
    if (data.version === version) saved = data
  } catch { /* Unreadable storage is equivalent to first use. */ }
  const values = record(saved.universes)
  const names = Object.keys(schema) as Universe[]
  const profiles = Object.fromEntries(names.map(name => [name, normalize(name, values[name])])) as Profiles
  return { profiles, ...restorePresets(saved.presets) }
}

export function createSettings(storage?: StorageAccess) {
  const restored = restore(storage)
  let profiles = restored.profiles
  let items = restored.items
  const active = restored.active
  const listeners = new Set<() => void>()
  let timer: ReturnType<typeof setTimeout> | undefined
  let failed = !storage

  function notify() {
    for (const listener of listeners) listener()
  }

  function persist() {
    clearTimeout(timer)
    timer = undefined
    try {
      const presets = { version: presetVersion, active, items }
      storage?.setItem(storageKey, JSON.stringify({ version, universes: profiles, presets }))
      failed = !storage
    } catch { failed = true }
  }

  function flush() {
    if (timer === undefined) return
    const previous = failed
    persist()
    if (failed !== previous) notify()
  }

  function replace<U extends Universe>(name: U, values: Settings<U>) {
    profiles = { ...profiles, [name]: values }
    clearTimeout(timer)
    timer = setTimeout(flush, 240)
    notify()
  }

  function find(universe: PresetUniverse, id?: string): Preset | undefined {
    return official[universe]?.find(p => p.id === id) ?? items.find(p => p.universe === universe && p.id === id)
  }

  function selected(universe: PresetUniverse) {
    return find(universe, active[universe]) ?? official[universe][0]!
  }

  // Only user presets live in items. Every mutation is scoped by universe and ID.
  function manage(universe: PresetUniverse, action: PresetAction): string | null {
    if (!Object.hasOwn(official, universe)) return 'Universo sem presets.'
    const target = action.type === 'create' ? undefined : items.find(p => p.universe === universe && p.id === action.id)
    if (action.type !== 'create' && !target) return 'Preset não encontrado.'
    const name = 'name' in action ? cleanName(action.name) : ''
    if ('name' in action) {
      const error = nameError(universe, name, items, target?.id)
      if (error) return error
    }

    const now = Date.now()
    if (action.type === 'create') {
      if (items.filter(p => p.universe === universe).length >= presetLimit) {
        return 'Limite de ' + presetLimit + ' presets por universo atingido.'
      }
      const preset: CustomPreset = Object.freeze({
        id: newPresetId(), universe, name, kind: 'custom', version: presetVersion,
        snapshot: normalize(universe, profiles[universe]), createdAt: now, updatedAt: now,
      })
      items = Object.freeze([preset, ...items])
      active[universe] = preset.id
    } else if (action.type === 'delete') {
      items = Object.freeze(items.filter(p => p !== target))
      if (active[universe] === action.id) delete active[universe]
    } else if (target) {
      const patch = action.type === 'rename' ? { name } : { snapshot: normalize(universe, profiles[universe]) }
      const next = Object.freeze({ ...target, ...patch, updatedAt: Math.max(now, target.updatedAt) })
      items = Object.freeze(items.map(p => p === target ? next : p))
      if (action.type === 'update') active[universe] = target.id
    }
    persist()
    notify()
    return null
  }

  return {
    read: <U extends Universe>(name: U): Profiles[U] => profiles[name],
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    update<U extends Universe>(name: U, patch: Partial<Settings<U>>) {
      replace(name, normalize(name, { ...profiles[name], ...patch }))
    },
    reset(name: Universe) {
      if (name !== 'Ambiente') delete active[name]
      replace(name, normalize(name, null))
    },
    presets: {
      items: () => items,
      selected,
      modified: (universe: PresetUniverse) => differs(selected(universe), profiles[universe]),
      manage,
      apply(universe: PresetUniverse, id: string) {
        const preset = find(universe, id)
        if (!preset) return false
        active[universe] = id
        replace(universe, normalize(universe, preset.snapshot))
        return true
      },
      storageFailed: () => failed,
    },
    flush,
  }
}

export type VisualStore = ReturnType<typeof createSettings>

export function browserSettings() {
  try { return createSettings(window.localStorage) }
  catch { return createSettings() }
}
