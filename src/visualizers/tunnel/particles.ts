import { span } from './config.ts'

// Shuffle depth, radius and brightness independently so shortening the draw
// range reduces density without clearing a section of the passage.
export function particleData(count: number) {
  const data = new Float32Array(count * 3)
  let seed = 6137
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < data.length; i += 3) {
    data[i] = random() * Math.PI * 2
    data[i + 1] = 0.34 + 2.18 * Math.sqrt(random())
    data[i + 2] = span * random()
  }
  return data
}
