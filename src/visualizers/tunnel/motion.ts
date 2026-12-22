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
  private baseline = 0
  private boost = 0
  private cooldown = 0
  private armed = true
  private cursor = 0
  // Four independent incoming fronts, each packed as (depth, amplitude).
  readonly fronts = new Float32Array(8)

  update(levels: AudioLevels, dt: number, reduced = false, animationSpeed = 1) {
    const s = tunnel.sensitivity
    const low = response(levels.bass, s.bass)
    this.bass = damp(this.bass, low, 14, dt)
    this.mid = damp(this.mid, response(levels.mid, s.mid), 4, dt)
    this.high = damp(this.high, response(levels.high, s.high), 19, dt)
    this.energy = damp(this.energy, response(levels.energy, s.energy), 4.5, dt)

    const rise = low - this.baseline
    this.baseline = damp(this.baseline, low, 5, dt)
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.boost = damp(this.boost, 0, 4, dt)
    // A long, loud note can outlast the cooldown. Wait for its onset to
    // settle before accepting another, rather than issuing a second pulse.
    if (rise < 0.05) this.armed = true
    if (this.armed && rise > 0.13 && low > 0.2 && !this.cooldown) {
      this.armed = false
      this.boost = Math.min(1, rise * 2.4)
      this.fronts[this.cursor] = 21
      this.fronts[this.cursor + 1] = this.boost * (reduced ? 0.18 : 1)
      this.cursor = (this.cursor + 2) % this.fronts.length
      this.cooldown = 0.32
    }

    const pace = animationSpeed * (reduced ? 0.16 : 1)
    const target = tunnel.speed * pace * (1 + this.energy * 2.1 + this.boost * 1.4)
    this.speed = damp(this.speed, target, 4, dt)
    this.travel = (this.travel + dt * this.speed) % period
    this.flow = (this.flow + dt * pace * (0.8 + this.mid * 1.3 + this.energy)) % span
    for (let i = 0; i < this.fronts.length; i += 2) {
      this.fronts[i] = Math.max(-4, this.fronts[i]! - dt * (19 + this.speed))
      if (this.fronts[i] === -4) this.fronts[i + 1] = 0
      else if (!levels.energy) this.fronts[i + 1] = this.fronts[i + 1]! * Math.exp(-dt * 10)
    }
  }
}
