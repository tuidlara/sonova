import type { Color, Vector2 } from 'three'
import type { TakeImpact } from '../../audio/BassOnsets.ts'
import type { AudioLevels } from '../../audio/audioTypes.ts'
import type { VisualSettings } from '../../settings/schema.ts'
import type { VisualStore } from '../../settings/store.ts'
import { clamp, damp } from './math.ts'

export type SceneProps = {
  settings: VisualStore
  readLevels: () => AudioLevels
  takeImpact: TakeImpact
  onReady: () => void
}

// One scratch envelope per scene, never mutate the analyzer's stable view.
export class VisualInput {
  private readonly levels = { bass: 0, mid: 0, high: 0, energy: 0 }
  private readonly average = { ...this.levels }
  private readonly history = { ...this.levels }
  private historyAge = 0
  private lift = 0
  intensity = 0
  private last?: VisualSettings
  cameraTime = 0

  changed(settings: VisualSettings) {
    if (this.last === settings) return false
    this.last = settings
    return true
  }

  // Give small changes in a dense mix more contrast. Track the raw band so
  // preset changes never look like musical accents. Sustained levels settle
  // back to their original gain, and silence clears the reference.
  private contrast(band: keyof AudioLevels, level: number, weight: number, amount: number) {
    const previous = this.average[band]
    const mean = level === 0 || previous === 0 ? level : previous + (level - previous) * weight
    this.average[band] = mean
    const change = level - mean
    return level * (1 + amount * change / (.1 + Math.abs(change)))
  }

  // Compare the short envelope with a six-second reference for each band.
  // Both track raw levels so editing a preset cannot manufacture a crescendo.
  private rise(band: keyof AudioLevels, weight: number) {
    const current = this.average[band]
    const previous = this.history[band] || current
    const mean = previous + (current - previous) * weight
    this.history[band] = mean
    return (current - mean) / (.085 + .24 * mean)
  }

  sample(input: AudioLevels, s: VisualSettings, dt: number, reduced = false): AudioLevels {
    const weight = 1 - Math.exp(-3 * dt)
    const gain = s.response / 100
    const v = this.levels
    v.bass = Math.min(1, this.contrast('bass', input.bass, weight, 0.26) * gain * (s.bass / 100))
    v.mid = Math.min(1, this.contrast('mid', input.mid, weight, 0.22) * gain * (s.mid / 100))
    v.high = Math.min(1, this.contrast('high', input.high, weight, 0.16) * gain * (s.high / 100))
    v.energy = Math.min(1, this.contrast('energy', input.energy, weight, 0.17) * gain)

    // Seed from the playing mix instead of treating startup silence as a quiet verse.
    this.historyAge = input.energy > 0 ? Math.min(1, this.historyAge + dt) : 0
    const slow = this.historyAge < 1 ? 1 : 1 - Math.exp(-dt / 6)
    const rise = .45 * this.rise('energy', slow)
      + .3 * this.rise('bass', slow) * s.bass / 100
      + .18 * this.rise('mid', slow) * s.mid / 100
      + .07 * this.rise('high', slow) * s.high / 100
    const target = clamp(rise - .08, 0, 1) * Math.min(1, this.average.energy * 2)
    this.lift = damp(this.lift, target, target > this.lift ? 1.6 : .85, dt)
    this.intensity = reduced ? 0 : Math.min(1, this.lift * gain) * Math.min(1, s.movement / 100)
    return v
  }

  // Gain shapes only the representation of a detected attack. Always drain
  // the queue, including when sensitivity is zero, so edits cannot replay it.
  deliver(take: TakeImpact, target: { strike: (strength: number, age: number) => void },
    s: VisualSettings, reduced: boolean) {
    const gain = s.response * s.bass / 10000
    for (let hit = take(); hit; hit = take()) {
      if (gain > 0) target.strike(Math.min(1, hit.strength * gain) * (reduced ? .18 : 1), hit.age)
    }
  }

  // Integrate increments, not elapsed time times a changing multiplier.
  advanceCamera(delta: number, s: VisualSettings) {
    if (s.autoCamera) this.cameraTime += delta * (s.cameraSpeed / 100)
    return this.cameraTime
  }
}

type Lighting = {
  uBackground: { value: Color }
  uLighting: { value: Vector2 }
}

export function applyLighting(uniforms: Lighting, s: VisualSettings, bloom: number) {
  // Additive light needs headroom. Keep dark colors exact, compress bright
  // backgrounds without shifting their hue or washing out the controls.
  const bg = uniforms.uBackground.value.set(s.background)
  const peak = Math.max(bg.r, bg.g, bg.b)
  if (peak > .04) bg.multiplyScalar((.04 + .085 * (1 - Math.exp(-9 * (peak - .04)))) / peak)
  // R3F shallow-copies each uniform descriptor. Mutate the shared vector,
  // not a scalar on the original descriptor.
  uniforms.uLighting.value.set(s.brightness / 100, bloom * (s.bloom / 100))
}
