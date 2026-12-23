import type { AudioLevels } from '../../audio/audioTypes.ts'
import { damp } from '../shared/math.ts'
import { period, span, tunnel } from './config.ts'

function response(level: number, sensitivity: number) {
  const x = Math.max(0, level - 0.015) * sensitivity
  return Math.min(1, tunnel.intensity * x * x / (0.6 + x * x))
}

export class TunnelMotion {
  travel = 0
  flow = 0
  speed = tunnel.speed
  bass = 0
  mid = 0
  high = 0
  energy = 0
  private boost = 0
  private cursor = 0
  // Packed (depth, amplitude). Leave room for fast rolls in flight.
  readonly fronts = new Float32Array(tunnel.fronts * 2)

  strike(strength: number, age: number) {
    this.boost = Math.max(this.boost, strength * Math.exp(-age * 4))
    this.fronts[this.cursor] = 21 - age * (19 + this.speed)
    this.fronts[this.cursor + 1] = strength
    this.cursor = (this.cursor + 2) % this.fronts.length
  }

  update(levels: AudioLevels, dt: number, reduced = false, animationSpeed = 1) {
    const s = tunnel.sensitivity
    const low = response(levels.bass, s.bass)
    this.bass = damp(this.bass, low, 14, dt)
    this.mid = damp(this.mid, response(levels.mid, s.mid), 6, dt)
    this.high = damp(this.high, response(levels.high, s.high), 19, dt)
    this.energy = damp(this.energy, response(levels.energy, s.energy), 4.5, dt)

    this.boost = damp(this.boost, 0, 4, dt)
    const pace = animationSpeed * (reduced ? 0.16 : 1)
    const target = tunnel.speed * pace * (1 + this.energy * 1.25 + this.bass * .85 + this.boost * 1.2)
    this.speed = damp(this.speed, target, 7, dt)
    this.travel = (this.travel + dt * this.speed) % period
    this.flow = (this.flow + dt * pace * (0.8 + this.mid * 1.3 + this.energy)) % span
    for (let i = 0; i < this.fronts.length; i += 2) {
      this.fronts[i] = Math.max(-4, this.fronts[i]! - dt * (19 + this.speed))
      if (this.fronts[i] === -4) this.fronts[i + 1] = 0
      else if (!levels.energy) this.fronts[i + 1] = this.fronts[i + 1]! * Math.exp(-dt * 10)
    }
  }
}
