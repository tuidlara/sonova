import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AudioAnalyzer } from '../src/audio/AudioAnalyzer.ts'

const fftSize = 4096
const quiet = { bass: 0, mid: 0, high: 0, energy: 0 }
const empty = () => new Float32Array(fftSize / 2).fill(-Infinity)

test('uses Hz rather than fixed bins and clamps bands to Nyquist', () => {
  for (const rate of [16000, 44100, 48000, 96000]) {
    for (const [hz, band] of [[100, 'bass'], [1000, 'mid'], [6000, 'high']]) {
      const analyzer = new AudioAnalyzer(rate, fftSize)
      const spectrum = empty()
      spectrum[Math.round(hz * fftSize / rate)] = -22
      analyzer.update(spectrum, 1)
      const result = analyzer.levels
      assert.ok(result[band] > 0 && result[band] < 1)
      assert.deepEqual(result, { ...quiet, [band]: result.energy, energy: result.energy })
    }
  }
})

test('combines power from multiple bins and normalizes extreme levels', () => {
  const analyzer = new AudioAnalyzer(48000, fftSize)
  const spectrum = empty()
  spectrum[6] = -30
  analyzer.update(spectrum, 2)
  const single = analyzer.levels.bass
  spectrum[8] = spectrum[300] = -30
  analyzer.update(spectrum, 2)
  assert.ok(analyzer.levels.bass > single)
  assert.ok(analyzer.levels.energy > analyzer.levels.bass)
  spectrum.fill(0)
  analyzer.update(spectrum, 2)
  for (const v of Object.values(analyzer.levels)) assert.ok(v > .99 && v <= 1)
})

test('silence, noise floor, out-of-band content and reset return stable zeros', () => {
  const analyzer = new AudioAnalyzer(48000, fftSize)
  const view = analyzer.levels
  const spectrum = empty().fill(-110)
  spectrum[0] = spectrum[2000] = 0
  analyzer.update(spectrum, 1)
  assert.deepEqual(view, quiet)
  spectrum[10] = -12
  analyzer.update(spectrum, 1)
  assert.ok(view.bass > 0)
  analyzer.update(empty(), 2)
  assert.deepEqual(view, quiet)
  analyzer.update(spectrum, 1)
  analyzer.reset()
  assert.equal(view, analyzer.levels)
  assert.deepEqual(view, quiet)
})

test('attack is faster than release; envelopes are independent of frame rate', () => {
  const spectrum = empty()
  spectrum[12] = -20
  const a = new AudioAnalyzer(48000, fftSize)
  const b = new AudioAnalyzer(48000, fftSize)
  for (let i = 0; i < 6; i++) a.update(spectrum, 1 / 60)
  b.update(spectrum, .1)
  const attack = b.levels.energy
  assert.ok(Math.abs(a.levels.energy - attack) < 1e-6)
  b.update(spectrum, 2)
  const peak = b.levels.energy
  b.update(empty(), .1)
  assert.ok(attack < peak && attack > peak * .9)
  assert.ok(b.levels.energy < peak && b.levels.energy > peak * .5)
})
