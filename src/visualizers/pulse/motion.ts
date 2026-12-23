import type { AudioLevels } from '../../audio/audioTypes.ts'
import { damp } from '../shared/math.ts'
import { pulse } from './config.ts'

function response(level: number, gain: number, exponent: number) {
  const x = Math.max(0, level - 0.015) * gain
  return Math.min(1, pulse.intensity * (1 - Math.exp(-(x ** exponent))))
}

export class PulseMotion {
  bass = 0
  mid = 0
  high = 0
  energy = 0
  time = 0
  rotation = 0
  impact = 0
  private impulse = 0
  private cursor = 0
  readonly waves = new Float32Array(pulse.waves.count * 2)

  strike(strength: number, age: number) {
    const amplitude = Math.min(1, strength * pulse.intensity)
    this.impulse = Math.max(this.impulse, amplitude * Math.exp(-age * 12))
    // Compensate for audio already elapsed between draws.
    this.impact = Math.max(this.impact, this.impulse * .55)
    this.waves[this.cursor] = age / pulse.waves.duration
    this.waves[this.cursor + 1] = amplitude * pulse.waves.strength
    this.cursor = (this.cursor + 2) % this.waves.length
  }

  update(levels: AudioLevels, dt: number, reduced = false, animationSpeed = 1, rotationSpeed = 1) {
    const s = pulse.sensitivity
    const gain = reduced ? 0.32 : 1
    this.bass = damp(this.bass, gain * response(levels.bass, s.bass, 1.65), 22, dt)
    this.mid = damp(this.mid, gain * response(levels.mid, s.mid, 1.4), 7, dt)
    this.high = damp(this.high, gain * response(levels.high, s.high, 1.8), 26, dt)
    this.energy = damp(this.energy, gain * response(levels.energy, s.energy, 1.3), 5, dt)
    const advance = dt * animationSpeed * pulse.speed * (reduced ? 0.15 : 1) * (1 + 2 * this.energy)

    this.time += advance
    this.rotation += advance * rotationSpeed

    for (let i = 0; i < this.waves.length; i += 2) {
      const age = Math.min(1, this.waves[i]! + dt / pulse.waves.duration)
      this.waves[i] = age
      if (age >= 1) this.waves[i + 1] = 0
      else if (!levels.energy) this.waves[i + 1] = this.waves[i + 1]! * Math.exp(-dt * 15)
    }
    this.impulse *= Math.exp(-dt * 12)
    this.impact = damp(this.impact, this.impulse, 44, dt)
  }
}
