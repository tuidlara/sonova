import { test } from 'node:test'
import assert from 'node:assert/strict'
import { VisualInput } from '../src/visualizers/shared/VisualInput.ts'
import { official } from '../src/settings/official.ts'

const settings = official.Galaxy[0].snapshot
const level = x => ({ energy: x, bass: .9 * x, mid: .7 * x, high: .35 * x })

test('startup and preset changes stay neutral, then a bass rise follows sensitivity', () => {
  const normal = new VisualInput(), muted = new VisualInput()
  for (let i = 0; i < 360; i++) {
    const mix = level(.5 * Math.min(1, i / 10))
    if (i >= 240) mix.bass = .95
    normal.sample(mix, settings, 1 / 60)
    muted.sample(mix, { ...settings, bass: i < 120 ? 200 : 0 }, 1 / 60)
    if (i < 240) assert.ok(normal.intensity < .05)
    assert.ok(muted.intensity < .05)
  }
  assert.ok(normal.intensity > .3)
})

test('movement builds over a phrase, settles on a plateau and recedes smoothly', () => {
  function run(fps) {
    const input = new VisualInput()
    const sample = x => input.sample(level(x), settings, 1 / fps)
    for (let i = 0; i < fps * 3; i++) sample(.2)
    assert.equal(input.intensity, 0)
    const values = []
    for (let i = 1; i <= fps * 6; i++) {
      sample(.2 + .08 * i / fps)
      if (i % fps === 0) values.push(input.intensity)
    }
    assert.ok(values[1] > values[0] && values[3] > values[1] && input.intensity > .7)
    for (let i = 0; i < fps * 30; i++) sample(.68)
    assert.ok(input.intensity < .01)
    for (let i = 0; i < fps * 3; i++) sample(1)
    const peak = input.intensity
    sample(.1)
    assert.ok(peak > .4 && input.intensity > peak * .95)
    for (let i = 0; i < fps * 6; i++) sample(.1)
    assert.ok(input.intensity < .01)
    return values
  }
  const reference = run(60)
  for (const fps of [30, 120]) {
    run(fps).forEach((v, i) => assert.ok(Math.abs(v - reference[i]) < .03))
  }
})

test('all presets retain the original band levels and can suppress extra movement', () => {
  for (const { snapshot } of Object.values(official).flat()) {
    const input = new VisualInput(), reduced = new VisualInput()
    for (let i = 0; i < 240; i++) {
      const levels = level(i < 60 ? .15 : .8)
      assert.deepEqual(input.sample(levels, snapshot, 1 / 60), reduced.sample(levels, snapshot, 1 / 60, true))
      assert.equal(reduced.intensity, 0)
      assert.ok(input.intensity >= 0 && input.intensity <= 1)
    }
    assert.ok(input.intensity > 0)
    for (const key of ['response', 'movement']) {
      input.sample(level(.8), { ...snapshot, [key]: 0 }, 1 / 60)
      assert.equal(input.intensity, 0)
    }
  }
})
