import { ambient } from '../visualizers/ambient/config.ts'
import { galaxy } from '../visualizers/galaxy/config.ts'
import { fluid } from '../visualizers/fluid/config.ts'
import { tunnel } from '../visualizers/tunnel/config.ts'
import { pulse } from '../visualizers/pulse/config.ts'

export type Group = 'appearance' | 'audio' | 'motion' | 'particles' | 'specific'

function range(label: string, group: Group = 'specific', max = 180, min = 0) {
  return { label, group, initial: 100, min, max, kind: 'range' } as const
}

function color(label: string, initial: string) {
  return { label, initial, group: 'appearance', kind: 'color' } as const
}

function visual(primary: string, secondary: string, accent: string, background: string) {
  return {
    primary: color('Primária', primary),
    secondary: color('Secundária', secondary),
    accent: color('Destaque', accent),
    background: color('Fundo', background),
    brightness: range('Brilho da cena', 'appearance', 150, 15),
    bloom: range('Bloom', 'appearance', 200),
    response: range('Resposta musical', 'audio'),
    bass: range('Graves', 'audio', 200),
    mid: range('Médios', 'audio', 200),
    high: range('Agudos', 'audio', 200),
    speed: range('Velocidade', 'motion', 200, 10),
    movement: range('Amplitude', 'motion', 150),
    autoCamera: { kind: 'toggle', initial: true, group: 'motion', label: 'Câmera automática' } as const,
    cameraSpeed: range('Velocidade da câmera', 'motion', 200, 10),
  }
}

const particles = {
  density: range('Densidade', 'particles', 100),
  particleLight: range('Brilho das partículas', 'particles', 200),
}

const a = ambient.palette, g = galaxy.palette, f = fluid.palette, t = tunnel.palette, p = pulse.palette

export const schema = {
  Ambiente: {
    ...visual(a.violet, a.blue, a.pink, a.background), ...particles,
    height: range('Altura das ondas', 'specific', 145, 35),
    ripples: range('Ondulações'),
    depth: range('Profundidade das camadas', 'specific', 145, 40),
    shimmer: range('Cintilação'),
    atmosphere: range('Névoa luminosa'),
  },
  Galaxy: {
    ...visual(g.inner, g.outer, g.gas, g.background), ...particles,
    rotation: range('Rotação do disco', 'specific', 200),
    core: range('Luz do núcleo'),
    nebula: range('Nebulosas'),
    expansion: range('Expansão do disco', 'specific', 125, 65),
  },
  Fluid: {
    ...visual(f.cyan, f.violet, f.pearl, f.background),
    // A completely flat surface loses the reflections that define Fluid.
    movement: range('Amplitude', 'motion', 150, 35),
    turbulence: range('Ondulação', 'specific', 150),
    reflection: range('Reflexos'),
    iridescence: range('Iridescência'),
    detail: range('Tramas da superfície'),
  },
  Tunnel: {
    ...visual(t.blue, t.violet, t.magenta, t.background), ...particles,
    curvature: range('Curvatura', 'specific', 140),
    twist: range('Torção', 'specific', 150),
    waves: range('Ondas de energia'),
    arches: range('Luz dos arcos'),
    trails: range('Rastros de luz'),
  },
  Pulse: {
    ...visual(p.violet, p.pink, p.coral, p.background), ...particles,
    rotation: range('Rotação das coroas', 'specific', 200),
    expansion: range('Expansão das lâminas', 'specific', 125, 70),
    waves: range('Ondas de energia'),
    core: range('Luz do núcleo'),
    filaments: range('Filamentos'),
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
