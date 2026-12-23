import assert from 'node:assert/strict'
import { File, resolveObjectURL } from 'node:buffer'
import { test } from 'node:test'
import { AudioEngine } from '../src/audio/AudioEngine.ts'

// Test orchestration independently of the browser's decoder. Use real Blob URLs.
function setup(t) {
  const frames = new Map()
  const media = {
    paused: true,
    duration: 12,
    readyState: 1,
    currentTime: 0,
    play() { this.paused = false; this.onplaying() },
    pause() { this.paused = true },
    removeAttribute() { this.src = '' },
    load() { this.currentTime = 0 },
  }
  const node = {
    connect: t.mock.fn(target => target),
    disconnect: t.mock.fn(),
    gain: {
      setTargetAtTime: t.mock.fn(),
      setValueAtTime: t.mock.fn(),
      cancelScheduledValues: t.mock.fn(),
    },
    frequencyBinCount: 2048,
    getFloatFrequencyData(data) { data.fill(-Infinity) },
  }
  const history = {
    ...node,
    getFloatTimeDomainData: t.mock.fn(data => data.fill(0)),
  }
  let analyzers = 0
  const context = {
    sampleRate: 48000,
    currentTime: 0,
    createAnalyser: () => analyzers++ ? history : node,
    createGain: () => node,
    createMediaElementSource: t.mock.fn(() => node),
    resume: t.mock.fn(),
    suspend: t.mock.fn(),
    close: t.mock.fn(),
  }
  let id = 0
  const engine = new AudioEngine()
  const globals = {
    Audio: class { constructor() { return media } },
    AudioContext: class { constructor() { return context } },
    requestAnimationFrame(callback) { frames.set(++id, callback); return id },
    cancelAnimationFrame(key) { frames.delete(key) },
  }
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    globalThis[key] = value
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original)
      else delete globalThis[key]
    })
  }
  const load = name => {
    engine.load(new File(['audio'], name, { type: 'audio/wav' }))
    media.onloadedmetadata()
  }
  return { engine, media, context, node, history, frames, load }
}

test('starts only on play, reuses a single graph and revokes replaced URLs', async t => {
  const { engine, media, context, node, frames, load } = setup(t)
  load('first.wav')
  const first = media.src
  assert.ok(resolveObjectURL(first))
  assert.equal(context.createMediaElementSource.mock.callCount(), 0)
  await engine.play()
  const notify = t.mock.fn()
  const unsubscribe = engine.subscribe(notify)
  const [key, callback] = frames.entries().next().value
  frames.delete(key)
  callback(globalThis.performance.now() + 20)
  assert.equal(notify.mock.callCount(), 0)
  engine.pause()
  assert.equal(frames.size, 0)
  assert.equal(context.suspend.mock.callCount(), 1)
  unsubscribe()
  await engine.play()
  load('next.wav')
  assert.equal(resolveObjectURL(first), undefined)
  assert.equal(frames.size, 0)
  assert.equal(engine.getSnapshot().status, 'ready')
  await engine.play()
  assert.equal(context.createMediaElementSource.mock.callCount(), 1)
  assert.equal(node.connect.mock.callCount(), 4)
  const second = media.src
  engine.dispose()
  assert.equal(resolveObjectURL(second), undefined)
  assert.equal(context.close.mock.callCount(), 1)
  assert.equal(node.disconnect.mock.callCount(), 4)
  assert.equal(frames.size, 0)
})

test('clamps seeks and volume, restores mute, handles replay and invalid files', async t => {
  const { engine, node, media, load } = setup(t)
  load('track.wav')
  engine.seek(80)
  assert.equal(media.currentTime, 12)
  engine.seek(-1)
  assert.equal(media.currentTime, 0)
  engine.setVolume(2)
  assert.equal(engine.getSnapshot().volume, 1)
  engine.setVolume(.35)
  engine.toggleMute()
  await engine.play()
  assert.equal(node.gain.setValueAtTime.mock.calls[0].arguments[0], 0)
  engine.toggleMute()
  assert.equal(node.gain.setTargetAtTime.mock.calls[0].arguments[0], .35)
  media.ended = true
  media.onended()
  assert.equal(engine.getSnapshot().status, 'ended')
  engine.seek(3)
  assert.equal(engine.getSnapshot().status, 'paused')
  engine.load(new File([], 'empty.wav'))
  assert.ok(engine.getSnapshot().error)
  assert.equal(engine.getSnapshot().name, 'track.wav')
  const url = media.src
  media.error = {}
  media.onerror()
  assert.equal(resolveObjectURL(url), undefined)
  assert.equal(engine.getSnapshot().status, 'empty')
  assert.ok(engine.getSnapshot().error)
  engine.dispose()
})

test('ignores stale play failures, but reports a current rejection and permits retry', async t => {
  const { engine, media, load } = setup(t)
  load('old.wav')
  const play = media.play
  media.play = () => Promise.reject(new Error('blocked'))
  const pending = engine.play()
  load('new.wav')
  await pending
  assert.equal(engine.getSnapshot().error, null)
  await engine.play()
  assert.equal(engine.getSnapshot().status, 'paused')
  assert.ok(engine.getSnapshot().error)
  media.play = play
  await engine.play()
  assert.equal(engine.getSnapshot().error, null)
  assert.equal(engine.getSnapshot().status, 'playing')
  engine.dispose()
})

test('impacts are clocked before gain, sampled once and cleared by playback discontinuities', async t => {
  const { engine, media, context, history, frames, load } = setup(t)
  load('first.wav')
  await engine.play()
  engine.setVolume(.18)
  engine.toggleMute()
  assert.equal(history.fftSize, 8192)
  history.getFloatTimeDomainData.mock.mockImplementation(data => {
    data.fill(0)
    for (let i = 0; i < 2400; i++) {
      const time = i / 48000
      data[data.length - 2400 + i] = Math.exp(-24 * time) *
        Math.sin(2 * Math.PI * (48 * time + 2.4 * (1 - Math.exp(-53 * time))))
    }
  })
  const frame = () => {
    const [id, callback] = frames.entries().next().value
    frames.delete(id)
    callback(globalThis.performance.now() + context.currentTime * 1000)
  }
  context.currentTime = .12
  // A visual frame can precede the normal analyzer callback.
  assert.ok(engine.takeImpact().strength > 0)
  frame()
  assert.equal(engine.takeImpact(), undefined)
  assert.equal(history.getFloatTimeDomainData.mock.callCount(), 1)
  assert.equal(engine.getSnapshot().muted, true)
  context.currentTime += .12
  frame()
  engine.seek(5)
  assert.equal(engine.takeImpact(), undefined)
  media.seeking = true
  context.currentTime += .12
  frame()
  assert.equal(engine.takeImpact(), undefined)
  media.seeking = false
  media.onseeked()
  context.currentTime += .12
  frame()
  engine.pause()
  assert.equal(engine.takeImpact(), undefined)
  await engine.play()
  assert.equal(engine.takeImpact(), undefined)
  context.currentTime += .12
  assert.ok(engine.takeImpact())
  context.currentTime += .12
  frame()
  load('second.wav')
  assert.equal(engine.takeImpact(), undefined)
  await engine.play()
  assert.equal(engine.takeImpact(), undefined)
  context.currentTime += .12
  frame()
  engine.discardImpacts()
  assert.equal(engine.takeImpact(), undefined)
  engine.dispose()
  assert.equal(engine.takeImpact(), undefined)
  assert.equal(media.onseeked, null)
})
