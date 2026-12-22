import type { AudioLevels } from '../../audio/audioTypes.ts'
import { damp } from '../shared/math.ts'
import { pulse } from './config.ts'

function response(level: number, gain: number, exponent: number) {
  const x = Math.max(0, level - 0.015) * gain
  return Math.min(1, pulse.intensity * (1 - Math.exp(-(x ** exponent))))
}

// readLevels already has a 35 ms attack / 160 ms release. Track the local
// valley before visual damping or compression can erase a second attack.
class BassAttack {
  private previous = 0
  private peak = 0
  private floor = 0
  private armed = true
  private elapsed = Infinity

  sample(bass: number, dt: number) {
    const a = pulse.attack
    const rising = bass > this.previous
    this.previous = bass
    this.elapsed = bass === 0 ? Infinity : this.elapsed + dt
    this.peak = Math.max(this.peak, bass)
    if (!this.armed && this.peak - bass >= a.drop + 0.03 * this.peak) {
      this.armed = true
      this.floor = bass
    }
    const rise = bass - this.floor
    // A leaky minimum rejects slow crescendos but follows a dip immediately.
    this.floor = Math.min(bass, damp(this.floor, bass, 12, dt))
    if (!rising || !this.armed || this.elapsed < a.interval || bass < a.floor || rise < a.rise + 0.035 * bass) return 0
    this.armed = false
    this.peak = bass
    this.elapsed = 0
    return Math.min(1, 0.26 + 0.65 * bass + 1.3 * rise)
  }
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
  private detector = new BassAttack()
  readonly waves = new Float32Array(pulse.waves.count * 2)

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

    const hit = this.detector.sample(levels.bass * s.bass / 2, dt)
    for (let i = 0; i < this.waves.length; i += 2) {
      const age = Math.min(1, this.waves[i]! + dt / pulse.waves.duration)
      this.waves[i] = age
      if (age >= 1) this.waves[i + 1] = 0
      else if (!levels.energy) this.waves[i + 1] = this.waves[i + 1]! * Math.exp(-dt * 15)
    }
    this.impulse *= Math.exp(-dt * 12)
    if (hit) {
      this.impulse = Math.min(1, hit * pulse.intensity) * gain
      this.waves[this.cursor] = 0
      this.waves[this.cursor + 1] = this.impulse * pulse.waves.strength
      this.cursor = (this.cursor + 2) % this.waves.length
    }
    this.impact = damp(this.impact, this.impulse, 44, dt)
  }
}
