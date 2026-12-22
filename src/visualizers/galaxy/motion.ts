import type { AudioLevels } from '../../audio/audioTypes.ts'
import { galaxy } from './config.ts'

export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
export const damp = (v: number, target: number, rate: number, dt: number) =>
  v + (target - v) * (1 - Math.exp(-rate * dt))

function response(input: number, sensitivity: number) {
  const v = Math.max(0, input - 0.015) * sensitivity
  return Math.min(1, galaxy.audio.intensity * v / Math.sqrt(1 + v * v))
}

export class GalaxyMotion {
  bass = 0
  mid = 0
  high = 0
  energy = 0
  time = 0
  rotation = 0
  // Three overlapping wavefronts, packed as (radius, strength) for GLSL.
  readonly waves = new Float32Array(6)
  private cursor = 0
  private cooldown = 0
  private baseline = 0
  private armed = true

  update(input: AudioLevels, dt: number, reduced = false) {
    const { sensitivity, waveThreshold, waveInterval, waveSpeed } = galaxy.audio
    const low = response(input.bass, sensitivity.bass)
    this.bass = damp(this.bass, low, 24, dt)
    this.mid = damp(this.mid, response(input.mid, sensitivity.mid), 9, dt)
    this.high = damp(this.high, response(input.high, sensitivity.high), 22, dt)
    this.energy = damp(this.energy, response(input.energy, sensitivity.energy), 6, dt)
    const speed = galaxy.speed * (reduced ? 0.18 : 1)
    this.time += dt * speed * (1 + this.energy * 1.35)
    this.rotation += dt * speed * (0.032 + this.energy * 0.065 + this.mid * 0.04)

    // A sustained note expands the core, but only a new onset launches a wave.
    const rise = low - this.baseline
    this.baseline = damp(this.baseline, low, 4, dt)
    this.cooldown -= dt
    for (let i = 0; i < this.waves.length; i += 2) {
      this.waves[i] = Math.min(12, this.waves[i]! + dt * waveSpeed)
      this.waves[i + 1] = damp(this.waves[i + 1]!, 0, input.energy === 0 ? 9 : 1.35, dt)
    }
    if (rise < waveThreshold * 0.38) this.armed = true
    if (this.armed && this.cooldown <= 0 && rise > waveThreshold && low > 0.22) {
      this.waves[this.cursor] = 0
      this.waves[this.cursor + 1] = low * (reduced ? 0.25 : 1)
      this.cursor = (this.cursor + 2) % this.waves.length
      this.cooldown = waveInterval
      this.armed = false
    }
  }
}
