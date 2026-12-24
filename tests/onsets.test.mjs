import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BassOnsets } from '../src/audio/BassOnsets.ts'
import { VisualInput } from '../src/visualizers/shared/VisualInput.ts'
import { createSettings } from '../src/settings/store.ts'
import { normalize } from '../src/settings/schema.ts'
import { official } from '../src/settings/official.ts'
import { PulseMotion } from '../src/visualizers/pulse/motion.ts'
import { TunnelMotion } from '../src/visualizers/tunnel/motion.ts'
import { GalaxyMotion } from '../src/visualizers/galaxy/motion.ts'
import { FluidMotion } from '../src/visualizers/fluid/motion.ts'
import { AmbientMotion } from '../src/visualizers/ambient/motion.ts'

const sine = cycles => Math.sin(2 * Math.PI * cycles)
const pcm = (seconds, value, rate = 48000) =>
  Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => value(i / rate))
// Damped pitch sweep with known onset. Fixtures never enter the player.
const kick = t => t < 0 || t > .26 ? 0 : Math.exp(-24 * t) * sine(48 * t + 2.4 * (1 - Math.exp(-53 * t)))

function scan(samples, rate = 48000, fps = 60) {
  const d = new BassOnsets(rate)
  const times = []
  const size = 2 ** Math.ceil(Math.log2(.16 * rate))
  for (let i = 0; i < samples.length;) {
    i = Math.min(samples.length, i + Math.round(rate / fps))
    const snapshot = samples.subarray(Math.max(0, i - size), i)
    d.update(snapshot, i / rate)
    d.update(snapshot, i / rate) // Two consumers may request the same render quantum.
    let event
    while ((event = d.take(i / rate))) {
      times.push(Math.round((i / rate - event.age) * 1000))
      assert.ok(event.strength > 0 && event.strength <= 1)
    }
  }
  return times
}

test('85–250 ms pairs survive overlap and 15/30/60/120 FPS at common sample rates', () => {
  const gaps = [85, 100, 120, 150, 180, 200, 250]
  const expected = gaps.flatMap((gap, i) => [i * 1000 + 200, i * 1000 + 200 + gap])
  for (const rate of [44100, 48000, 96000]) {
    const track = pcm(gaps.length, t => .8 * kick(t % 1 - .2) +
      .55 * kick(t % 1 - .2 - gaps[Math.floor(t)] / 1000), rate)
    const reference = scan(track, rate)
    assert.equal(reference.length, expected.length)
    reference.forEach((time, i) => assert.ok(time >= expected[i] && time <= expected[i] + 45))
    for (const fps of [15, 30, 120]) assert.deepEqual(scan(track, rate, fps), reference)
  }
})

test('a long punch can lead the sub-bass without retriggering over a sustained bed', () => {
  // Band envelopes at 5 ms intervals. The punch is already strong 40 ms
  // before the bass takes over, but quiet 60 ms before it.
  const punch = [.04, .08, .15, .27, .29, .31, .32, .33, .35, .36, .35, .33, .24]
  const bass = [.03, .03, .03, .03, .03, .04, .06, .12, .2, .23, .25, .32, .45]
  for (const bed of [.03, .14]) {
    const d = new BassOnsets(48000)
    for (let i = 0; i < 50; i++) d.measure(i * .005, bed, .04, .02)
    d.discard(.25)
    for (let i = 0; i < punch.length; i++) {
      d.measure(.25 + i * .005, Math.max(bed, bass[i]), punch[i], .02)
    }
    assert.equal(!!d.take(.31), bed === .03)
    assert.equal(d.take(.31), undefined)
  }
})

test('single kick, short rebound and a roll of alternating strengths', () => {
  assert.equal(scan(pcm(1, t => kick(t - .1))).length, 1)
  assert.equal(scan(pcm(1, t => kick(t - .1) + .65 * kick(t - .14))).length, 1)
  const times = scan(pcm(2, t => (Math.floor(t / .125) % 2 ? .55 : .8) * kick(t % .125)))
  assert.equal(times.length, 16)
  for (let i = 1; i < times.length; i++) assert.ok(Math.abs(times[i] - times[i - 1] - 125) <= 10)
})

test('no repeated attacks from sustained notes, beating partials, melodic bass or crescendos', () => {
  const notes = [55, 73, 82, 98, 65]
  for (const signal of [
    () => 0,
    t => .35 * sine(63 * t) * Math.min(1, t / .25),
    t => .33 * sine(67 * t) * (.78 + .22 * sine(3 * t)) * Math.min(1, t / .2),
    t => .2 * (sine(55 * t) + sine(58 * t)) * Math.min(1, t / .3),
    t => .34 * sine((t % .5) * notes[Math.floor(t * 2) % 5]) * Math.min(1, (t % .5) / .075, (.5 - t % .5) / .09),
    t => .6 * sine(68 * t) * t / 10,
    t => .3 * (sine(700 * t) + sine(6000 * t)) * (t % .25 < .12 ? 1 : 0),
  ]) assert.deepEqual(scan(pcm(10, signal)), [])
  let seed = 7, noise = 0
  assert.deepEqual(scan(pcm(5, () => {
    seed = seed * 16807 % 2147483647
    noise = .987 * noise + .013 * (seed / 2147483647 - .5)
    return noise * .5
  })), [])
})

test('a handoff delivers each timestamp once, with two distinct ages in a single frame', () => {
  const detector = new BassOnsets(48000), input = new VisualInput()
  const tunnel = new TunnelMotion(), pulse = new PulseMotion()
  detector.update(pcm(.16, t => .8 * kick(t - .015) + .7 * kick(t - .1)), .16)
  const take = () => detector.take(.16)
  input.deliver(take, tunnel, normalize('Tunnel', {}), false)
  input.deliver(take, pulse, normalize('Pulse', {}), false)
  assert.ok(tunnel.fronts[1] > 0 && tunnel.fronts[3] > 0)
  assert.ok(tunnel.fronts[2] - tunnel.fronts[0] > 1.45)
  assert.ok(pulse.waves.every(v => v === 0))
  assert.equal(take(), undefined)
})

test('seek, pause, stale snapshots and selection do not replay pending attacks', () => {
  const d = new BassOnsets(48000)
  const sound = pcm(.15, t => kick(t - .05))
  d.update(sound, .15)
  d.reset(.15, true)
  assert.equal(d.take(.15), undefined)
  d.update(pcm(.15, t => .6 * sine(74 * t)), .3)
  assert.equal(d.take(.3), undefined)
  d.update(sound, .45)
  d.discard(.45)
  assert.equal(d.take(.45), undefined)
  d.update(sound, .6)
  assert.equal(d.take(1), undefined)
  d.update(sound, 10)
  assert.equal(d.take(10), undefined)
})

test('preset and extreme gain changes cannot create impacts on a constant signal', () => {
  const source = Object.freeze({ bass: .24, mid: .22, high: .12, energy: .33 })
  const input = new VisualInput(), p = new PulseMotion(), t = new TunnelMotion()
  const g = new GalaxyMotion(), f = new FluidMotion(), a = new AmbientMotion()
  const take = () => undefined
  for (let i = 0; i < 600; i++) {
    const s = i < 300 ? normalize('Galaxy', {}) : i % 2 ?
      { ...official.Pulse[i % 4].snapshot, response: 180, bass: 200 } :
      { ...official.Tunnel[i % 4].snapshot, bass: 0 }
    const dt = 1 / 60
    const levels = input.sample(source, s, dt)
    p.update(levels, dt)
    t.update(levels, dt)
    input.deliver(take, p, s, false)
    input.deliver(take, t, s, false)
    g.update(levels, dt, false, 1, 1, source.bass)
    f.update(levels, dt, false, 1, source.bass)
    a.update(levels, dt)
  }
  assert.ok(p.waves.every((v, i) => i % 2 === 0 || v === 0))
  assert.ok(t.fronts.every((v, i) => i % 2 === 0 || v === 0))
  assert.ok(g.waves.every((v, i) => i % 2 === 0 || v < .001))
  assert.ok(f.pressure.every(v => v === 0))
  assert.ok(a.tide.every(v => v >= 0 && v <= 1))
  const hits = [{ strength: .9, age: 0 }]
  input.deliver(() => hits.pop(), p, normalize('Pulse', { bass: 0 }), false)
  assert.equal(hits.length, 0)
  assert.equal(p.impact, 0)
})

test('visual contrast leaves Galaxy wave timing and Fluid pressure timing intact', () => {
  const input = new VisualInput()
  const settings = normalize('Galaxy', {})
  const galaxy = new GalaxyMotion(), referenceGalaxy = new GalaxyMotion()
  const fluid = new FluidMotion(), referenceFluid = new FluidMotion()
  const dt = 1 / 60
  let changed = false
  for (const bass of [.54, .74, .54, .74, .12, .68]) {
    for (let i = 0; i < 15; i++) {
      const raw = { bass, mid: .43, high: .3, energy: .67 }
      const visual = input.sample(raw, settings, dt)
      galaxy.update(visual, dt, false, 1, 1, raw.bass)
      referenceGalaxy.update(raw, dt)
      fluid.update(visual, dt, false, 1, raw.bass)
      referenceFluid.update(raw, dt)
      changed ||= Math.abs(galaxy.bass - referenceGalaxy.bass) > .01
      for (let j = 0; j < galaxy.waves.length; j += 2) {
        assert.equal(galaxy.waves[j], referenceGalaxy.waves[j])
      }
      assert.equal(fluid.pressure[0] > 0, referenceFluid.pressure[0] > 0)
    }
  }
  assert.ok(changed)
  assert.ok(galaxy.waves[3] > 0)
})

test('a stored preset changes amplitude, never the number or timing of events', () => {
  const store = createSettings()
  const input = new VisualInput()
  for (const name of ['Pulse', 'Tunnel']) {
    store.update(name, { response: 40, bass: 75, waves: 175 })
    store.presets.manage(name, { type: 'create', name: 'Teste de resposta' })
    const items = [...official[name], store.presets.selected(name)]
    for (const item of items) {
      const target = []
      const events = [{ strength: .5, age: .04 }]
      const take = () => events.shift()
      const sink = { strike: (strength, age) => target.push([strength, age]) }
      store.presets.apply(name, item.id)
      const s = store.read(name)
      input.deliver(take, sink, s, false)
      store.reset(name)
      input.deliver(take, sink, store.read(name), false)
      assert.deepEqual(target, [[.5 * (s.bass * s.response / 10000), .04]])
    }
  }
  store.flush()
})
