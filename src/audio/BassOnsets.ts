// PCM clock, not the render clock. Downsample to ~4 kHz; the only bands
// needed here are below 650 Hz. A 32 ms Hann window advances every ~5 ms.
const size = 128
const hop = 20
const windowGain = Math.sqrt(size * size * 3 / 16)
const window = Float32Array.from({ length: size }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / size))
const coefficients = Float32Array.from({ length: 20 }, (_, i) => 2 * Math.cos(2 * Math.PI * (i + 1) / size))

export type Impact = Readonly<{ strength: number; age: number }>
export type TakeImpact = () => Impact | undefined

export class BassOnsets {
  private readonly rate: number
  private readonly stride: number
  private readonly samples = new Float32Array(size)
  private readonly frame = new Float32Array(size)
  private readonly low = new Float32Array(9)
  private readonly body = new Float32Array(13)
  private readonly edge = new Float32Array(9)
  private readonly events = Array.from({ length: 4 }, () => ({ time: 0, strength: 0, age: 0 }))
  private written = 0
  private read = 0
  private sum = 0
  private previous = 0
  private partial = 0
  private position = 0
  private untilHop = hop
  private floor = 0
  private peak = 0
  private recent = 0
  private armed = true
  private last = -Infinity
  private cursor = 0
  private warmUntil = 0

  constructor(sampleRate: number) {
    this.rate = sampleRate
    this.stride = Math.max(1, Math.round(sampleRate / 4000))
  }

  // Rebase the history after discontinuities. A seek into a loud passage
  // shouldn't turn the cut itself into a bass attack.
  reset(time: number, warm = false) {
    this.cursor = Math.round(time * this.rate)
    this.warmUntil = time + (warm ? .055 : 0)
    this.sum = this.previous = this.partial = this.position = 0
    this.untilHop = hop
    this.floor = this.peak = this.recent = 0
    this.armed = true
    this.last = -Infinity
    this.written = this.read = 0
    this.samples.fill(0)
    this.low.fill(0)
    this.body.fill(0)
    this.edge.fill(0)
  }

  // The analyser returns overlapping snapshots ending at context.currentTime.
  // Feed only new samples, including all intermediate hops on slow frames.
  update(pcm: Float32Array, time: number) {
    const end = Math.round(time * this.rate)
    if (end === this.cursor) return
    if (end < this.cursor || end - this.cursor > pcm.length) {
      this.reset(time, true)
      return
    }
    for (let i = pcm.length - (end - this.cursor); i < pcm.length; i++) {
      this.cursor++
      this.sum += pcm[i]!
      if (++this.partial < this.stride) continue
      this.samples[this.position] = (this.sum + this.previous) / (2 * this.stride)
      this.position = (this.position + 1) % size
      this.previous = this.sum
      this.partial = this.sum = 0
      if (--this.untilHop === 0) {
        this.untilHop = hop
        this.analyze(this.cursor / this.rate)
      }
    }
  }

  private analyze(time: number) {
    for (let i = 0; i < size; i++) this.frame[i] = this.samples[(i + this.position) % size]! * window[i]!
    // Goertzel power in three adjacent groups: bass (~31–94 Hz),
    // punch (~125–250 Hz) and the leading edge (~281–625 Hz).
    let low = 0, body = 0, edge = 0
    for (let k = 0; k < coefficients.length; k++) {
      const c = coefficients[k]!
      let p = 0, q = 0
      for (let i = 0; i < size; i++) {
        const next = this.frame[i]! + c * q - p
        p = q
        q = next
      }
      const power = q * q + p * p - c * q * p
      if (k < 3) low += power
      else if (k < 8) body += power
      else edge += power
    }
    this.measure(time, Math.sqrt(low) / windowGain, Math.sqrt(body) / windowGain, Math.sqrt(edge) / windowGain)
  }

  private measure(time: number, low: number, body: number, edge: number) {
    this.low.copyWithin(1, 0)
    this.body.copyWithin(1, 0)
    this.edge.copyWithin(1, 0)
    this.low[0] = low
    this.body[0] = body
    this.edge[0] = edge
    const rise = low - this.low[5]!
    this.floor += .012 * (low - this.floor)
    this.recent = Math.max(low, .997 * this.recent)
    this.peak = Math.max(low, this.peak)
    if (low < .69 * this.peak || rise < -.035 * this.recent) {
      this.armed = true
      this.peak = low
    }

    // Require a steep front on both 10 and 25 ms scales, above both
    // the local bed and a slowly decaying reference for the mix.
    if (time < this.warmUntil || !this.armed || time - this.last < .07 ||
        low < .032 || low < .43 * this.recent || rise < .02 + .4 * this.low[5]! + .32 * this.floor ||
        low - this.low[2]! < .02 + .1 * low) return

    // Pure bass modulation alone is not percussion. Allow the initial
    // knock to lead the low body, but reject mid-dominated notes.
    if (low < .92 * body || low < .85 * edge) return
    const knock = leadingPeak(this.body)
    const snap = leadingPeak(this.edge)
    // A longer pitch sweep can already fill the punch band 40 ms ago.
    // Compare against 60 ms only for a strong knock rising out of a bass trough.
    const reference = Math.min(this.body[5]!, this.body[8]!)
    const longSweep = this.low[8]! < .15 * low && knock > .5 * low
    const baseline = longSweep ? Math.min(reference, this.body[12]!) : reference
    const swept = knock > body + .13 * low && knock > .2 * low &&
      knock > .009 + 1.45 * baseline
    const struck = snap > .014 + 2 * this.edge[5]! && snap > .22 * low && low > 1.45 * body
    if (!swept && !struck) return

    this.last = time
    this.armed = false
    this.peak = low
    const event = this.events[this.written++ % this.events.length]!
    event.time = time
    event.strength = Math.min(1, .22 + .54 * rise / this.recent + .52 * low)
    this.read = Math.max(this.read, this.written - this.events.length)
  }

  discard(time: number) {
    this.read = this.written
    this.warmUntil = Math.max(this.warmUntil, time)
  }

  // Single consumer: the active scene, never an outgoing fade or diagnostics.
  take(time: number): Impact | undefined {
    while (this.read < this.written) {
      const event = this.events[this.read++ % this.events.length]!
      event.age = Math.max(0, time - event.time)
      if (event.age <= .15) return event
    }
  }
}

function leadingPeak(band: Float32Array) {
  return Math.max(band[0]!, band[1]!, band[2]!, band[3]!)
}
