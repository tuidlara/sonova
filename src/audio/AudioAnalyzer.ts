import type { AudioLevels } from './audioTypes.ts'

const defaultBands = { low: 20, mid: 250, high: 4000, upper: 20000 }

// Sum linear power, not decibels. Blackman window mean square = 0.3046;
// compensate for the window and the missing negative-frequency half.
function level(power: number) {
  const rms = Math.sqrt(power * 2 / 0.3046)
  return rms < 0.0001 ? 0 : Math.min(1, Math.sqrt(rms))
}

function follow(previous: number, target: number, seconds: number) {
  const tau = target > previous ? 0.035 : 0.16
  const next = target + (previous - target) * Math.exp(-seconds / tau)
  return next < 0.001 ? 0 : next
}

export class AudioAnalyzer {
  private readonly values = { bass: 0, mid: 0, high: 0, energy: 0 }
  // Stable view for render loops. Values are updated in place, without React.
  readonly levels: AudioLevels = this.values
  private readonly bins: number[]

  constructor(sampleRate: number, fftSize: number, bands = defaultBands) {
    this.bins = [bands.low, bands.mid, bands.high, bands.upper].map(
      hz => Math.min(fftSize / 2, Math.ceil(hz * fftSize / sampleRate)),
    )
  }

  private power(spectrum: Float32Array, band: number) {
    let sum = 0
    for (let i = this.bins[band]!; i < this.bins[band + 1]!; i++) {
      const db = spectrum[i]!
      if (db > -100) sum += 10 ** (db / 10)
    }
    return sum
  }

  update(spectrum: Float32Array, seconds: number) {
    const bass = this.power(spectrum, 0)
    const mid = this.power(spectrum, 1)
    const high = this.power(spectrum, 2)
    const v = this.values
    v.bass = follow(v.bass, level(bass), seconds)
    v.mid = follow(v.mid, level(mid), seconds)
    v.high = follow(v.high, level(high), seconds)
    v.energy = follow(v.energy, level(bass + mid + high), seconds)
  }

  reset() {
    this.values.bass = this.values.mid = this.values.high = this.values.energy = 0
  }
}
