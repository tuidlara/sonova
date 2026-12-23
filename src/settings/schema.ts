import type { Label } from '../i18n/en.ts'
import { ambient } from '../visualizers/ambient/config.ts'
import { galaxy } from '../visualizers/galaxy/config.ts'
import { fluid } from '../visualizers/fluid/config.ts'
import { tunnel } from '../visualizers/tunnel/config.ts'
import { pulse } from '../visualizers/pulse/config.ts'

export type Group = 'appearance' | 'audio' | 'motion' | 'particles' | 'specific'

function range(label: Label, group: Group = 'specific', max = 180, min = 0) {
  return { label, group, initial: 100, min, max, kind: 'range' } as const
}

function color(label: Label, initial: string) {
  return { label, initial, group: 'appearance', kind: 'color' } as const
}

function visual(primary: string, secondary: string, accent: string, background: string) {
  return {
    primary: color('primary', primary),
    secondary: color('secondary', secondary),
    accent: color('accent', accent),
    background: color('background', background),
    brightness: range('brightness', 'appearance', 150, 15),
    bloom: range('bloom', 'appearance', 200),
    response: range('response', 'audio'),
    bass: range('bass', 'audio', 200),
    mid: range('mid', 'audio', 200),
    high: range('high', 'audio', 200),
    speed: range('speed', 'motion', 200, 10),
    movement: range('movement', 'motion', 150),
    autoCamera: { kind: 'toggle', initial: true, group: 'motion', label: 'autoCamera' } as const,
    cameraSpeed: range('cameraSpeed', 'motion', 200, 10),
  }
}

const particles = {
  density: range('density', 'particles', 100),
  particleLight: range('particleLight', 'particles', 200),
}

const a = ambient.palette, g = galaxy.palette, f = fluid.palette, t = tunnel.palette, p = pulse.palette

export const schema = {
  Ambiente: {
    ...visual(a.violet, a.blue, a.pink, a.background), ...particles,
    height: range('height', 'specific', 145, 35),
    ripples: range('ripples'),
    depth: range('depth', 'specific', 145, 40),
    shimmer: range('shimmer'),
    atmosphere: range('atmosphere'),
  },
  Galaxy: {
    ...visual(g.inner, g.outer, g.gas, g.background), ...particles,
    rotation: range('diskRotation', 'specific', 200),
    core: range('core'),
    nebula: range('nebula'),
    expansion: range('diskExpansion', 'specific', 125, 65),
  },
  Fluid: {
    ...visual(f.cyan, f.violet, f.pearl, f.background),
    // A completely flat surface loses the reflections that define Fluid.
    movement: range('movement', 'motion', 150, 35),
    turbulence: range('turbulence', 'specific', 150),
    reflection: range('reflection'),
    iridescence: range('iridescence'),
    detail: range('detail'),
  },
  Tunnel: {
    ...visual(t.blue, t.violet, t.magenta, t.background), ...particles,
    curvature: range('curvature', 'specific', 140),
    twist: range('twist', 'specific', 150),
    waves: range('waves'),
    arches: range('arches'),
    trails: range('trails'),
  },
  Pulse: {
    ...visual(p.violet, p.pink, p.coral, p.background), ...particles,
    rotation: range('crownRotation', 'specific', 200),
    expansion: range('bladeExpansion', 'specific', 125, 70),
    waves: range('waves'),
    core: range('core'),
    filaments: range('filaments'),
  },
}

export type Universe = keyof typeof schema
export type Value = string | number | boolean
export type Control = ReturnType<typeof range | typeof color> | typeof schema.Galaxy.autoCamera
type Widen<T> = T extends number ? number : T extends boolean ? boolean : string
export type Settings<U extends Universe> = {
  readonly [K in keyof typeof schema[U]]: typeof schema[U][K] extends { initial: infer V extends Value } ? Widen<V> : never
}
export type VisualSettings = Settings<Universe>

export function record(input: unknown): Record<string, unknown> {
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
