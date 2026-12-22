import { schema, type Control, type Settings, type Universe, type Value } from './schema.ts'

export const storageKey = 'sonova.visuals'
const version = 1
type StorageAccess = Pick<Storage, 'getItem' | 'setItem'>
type Profiles = { [U in Universe]: Settings<U> }

function record(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : {}
}

export function normalize<U extends Universe>(name: U, raw: unknown): Settings<U> {
  const values = record(raw)
  const controls: Record<string, Control> = schema[name]
  const result: Record<string, Value> = {}
  for (const [key, control] of Object.entries(controls)) {
    const value = values[key]
    result[key] = control.initial
    if (control.kind === 'range' && typeof value === 'number' && Number.isFinite(value)) {
      result[key] = Math.max(control.min, Math.min(control.max, Math.round(value)))
    } else if (control.kind === 'color' && typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) {
      result[key] = value.toLowerCase()
    } else if (control.kind === 'toggle' && typeof value === 'boolean') {
      result[key] = value
    }
  }
  return Object.freeze(result) as Settings<U>
}

function restore(storage: StorageAccess | undefined): Profiles {
  let saved: Record<string, unknown> = {}
  try {
    const data = record(JSON.parse(storage?.getItem(storageKey) ?? 'null'))
    if (data.version === version) saved = record(data.universes)
  } catch { /* Unreadable storage is equivalent to first use. */ }
  const names = Object.keys(schema) as Universe[]
  return Object.fromEntries(names.map(name => [name, normalize(name, saved[name])])) as Profiles
}

export function createSettings(storage?: StorageAccess) {
  let profiles = restore(storage)
  const listeners = new Set<() => void>()
  let timer: ReturnType<typeof setTimeout> | undefined

  function flush() {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
    try {
      storage?.setItem(storageKey, JSON.stringify({ version, universes: profiles }))
    } catch { /* Keep the session usable if storage is blocked or full. */ }
  }

  function replace<U extends Universe>(name: U, values: Settings<U>) {
    profiles = { ...profiles, [name]: values }
    clearTimeout(timer)
    timer = setTimeout(flush, 240)
    for (const notify of listeners) notify()
  }

  return {
    read: <U extends Universe>(name: U): Profiles[U] => profiles[name],
    subscribe(notify: () => void) {
      listeners.add(notify)
      return () => { listeners.delete(notify) }
    },
    update<U extends Universe>(name: U, patch: Partial<Settings<U>>) {
      replace(name, normalize(name, { ...profiles[name], ...patch }))
    },
    reset(name: Universe) { replace(name, normalize(name, null)) },
    flush,
  }
}

export type VisualStore = ReturnType<typeof createSettings>

export function browserSettings() {
  try { return createSettings(window.localStorage) }
  catch { return createSettings() }
}
