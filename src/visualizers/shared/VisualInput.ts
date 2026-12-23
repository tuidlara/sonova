import type { Color, Vector2 } from 'three'
import type { TakeImpact } from '../../audio/BassOnsets.ts'
import type { AudioLevels } from '../../audio/audioTypes.ts'
import type { VisualSettings } from '../../settings/schema.ts'
import type { VisualStore } from '../../settings/store.ts'

export type SceneProps = {
  settings: VisualStore
  readLevels: () => AudioLevels
  takeImpact: TakeImpact
  onReady: () => void
}

// One scratch envelope per scene, never mutate the analyzer's stable view.
export class VisualInput {
  private levels = { bass: 0, mid: 0, high: 0, energy: 0 }
  private last?: VisualSettings
  cameraTime = 0

  changed(settings: VisualSettings) {
    if (this.last === settings) return false
    this.last = settings
    return true
  }

  sample(input: AudioLevels, s: VisualSettings): AudioLevels {
    const gain = s.response / 100
    const v = this.levels
    v.bass = Math.min(1, input.bass * gain * (s.bass / 100))
    v.mid = Math.min(1, input.mid * gain * (s.mid / 100))
    v.high = Math.min(1, input.high * gain * (s.high / 100))
    v.energy = Math.min(1, input.energy * gain)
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
