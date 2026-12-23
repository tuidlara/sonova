import type { AudioLevels } from '../../audio/audioTypes.ts'
import { damp } from '../shared/math.ts'
import { fluid } from './config.ts'

function response(level: number, gain: number) {
  const x = Math.max(0, level - 0.012) * gain
  return Math.min(1, fluid.intensity * x * x / (0.52 + x * x))
}

export class FluidMotion {
  bass = 0
  mid = 0
  high = 0
  energy = 0
  time = 0
  private source = 0
  private baseline = 0
  private elapsed = 0
  // A short delay line: each successive strip of liquid feels the same
  // pressure change a little later, including irregular and overlapping hits.
  readonly pressure = new Float32Array(32)

  update(input: AudioLevels, dt: number, reduced = false, animationSpeed = 1, rawBass = input.bass) {
    const s = fluid.sensitivity
    this.bass = damp(this.bass, response(input.bass, s.bass), 17, dt)
    this.mid = damp(this.mid, response(input.mid, s.mid), 6, dt)
    this.high = damp(this.high, response(input.high, s.high), 21, dt)
    this.energy = damp(this.energy, response(input.energy, s.energy), 5, dt)
    this.time += dt * animationSpeed * fluid.speed * (1 + 2.4 * this.energy) * (reduced ? 0.18 : 1)

    // Keep the pressure history independent of changes to the visual gain.
    this.source = damp(this.source, response(rawBass, s.bass), 17, dt)
    this.baseline = damp(this.baseline, this.source, 3, dt)
    this.elapsed += dt
    while (this.elapsed >= 1 / 30) {
      this.elapsed -= 1 / 30
      this.pressure.copyWithin(1, 0)
      const amount = Math.max(0, this.source - this.baseline - 0.035)
      this.pressure[0] = (reduced ? 0.25 : 1) * amount * this.bass / Math.max(this.source, .035)
    }
  }

  get phase() { return this.elapsed * 30 }
}
