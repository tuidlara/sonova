import type { AudioLevels } from '../../audio/audioTypes.ts'
import { damp } from '../shared/math.ts'

function response(level: number, gain: number) {
  const x = Math.max(0, level - .018) * gain
  return x * x / (1 + x * x)
}

export class AmbientMotion {
  time = 0
  flow = 0
  returnFlow = 0
  bass = 0
  mid = 0
  high = 0
  energy = 0
  private elapsed = 0
  readonly tide = new Float32Array(24)

  update(input: AudioLevels, dt: number, reduced = false, speed = 1) {
    const scale = reduced ? .3 : 1
    this.bass = damp(this.bass, scale * response(input.bass, 2.35), 18, dt)
    this.mid = damp(this.mid, scale * response(input.mid, 2.8), 7, dt)
    this.high = damp(this.high, scale * response(input.high, 4.6), 18, dt)
    this.energy = damp(this.energy, scale * response(input.energy, 2.1), 4, dt)
    const step = dt * speed * (reduced ? .1 : .58)
    const drive = this.energy * this.energy
    this.time += step * (1 + 2.25 * drive)
    // Distance in sheet coordinates. Wrap only across the faded margins.
    this.flow = (this.flow + step * (.014 + .064 * this.mid + .16 * drive)) % 3.3
    this.returnFlow = (this.returnFlow + step * (.009 + .045 * this.mid + .07 * drive)) % 3.3

    // Advect the measured envelope across the sheets, not a beat trigger.
    // Sample in real seconds, independently of animation speed and FPS.
    this.elapsed += dt
    while (this.elapsed >= .04) {
      this.elapsed -= .04
      this.tide.copyWithin(1, 0)
      this.tide[0] = this.bass
    }
  }

  get phase() { return this.elapsed / .04 }
}
