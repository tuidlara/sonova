import { galaxy } from './config.ts'

export function randomSequence(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

// The same spiral is evaluated by the gas shader. Satellite strands branch
// from the two main arms instead of repeating a single rigid pinwheel.
export function spiral(radius: number) {
  const s = galaxy.structure
  return s.phase - s.winding * Math.log((radius + s.pitchOffset) / (0.75 * s.radius + s.pitchOffset))
}

export function particleData(count: number, field = false, seed = galaxy.seed) {
  const random = randomSequence(seed + Number(field))
  const scatter = () => (random() + random() + random() - 1.5) * 2
  const tau = Math.PI * 2
  const position = new Float32Array(count * 3)
  const traits = new Float32Array(count * 3)
  const radius = galaxy.structure.radius

  // Interleave populations so lowering the draw range preserves the composition.
  for (let i = 0; i < count * 3; i += 3) {
    let r, y, angle
    const population = random()
    if (field) {
      const distance = 8 + 54 * random()
      const latitude = random() * 2 - 1
      r = distance * Math.sqrt(1 - latitude * latitude)
      y = distance * latitude
      angle = random() * tau
    } else if (population < 0.105) {
      r = Math.abs(scatter()) * 0.88
      y = scatter() * 0.29 / (1 + r)
      angle = random() * tau
    } else {
      const diffuse = population < 0.27
      r = radius * (0.045 + 0.97 * random() ** 0.85)
      const side = random() < 0.5 ? 0 : Math.PI
      const lane = Math.floor(random() * 7)
      const split = lane < 2 ? 0.75 + 0.32 * Math.sin(r * 1.2 + side) : 0
      const filament = 0.19 * Math.sin(r * 2.2 + lane * 5 + side) + 0.07 * Math.sin(r * 5 + lane)
      const width = diffuse ? 1.45 : 0.052 + 0.24 * random() ** 2
      angle = spiral(r) + side + split + filament + scatter() * width
      y = scatter() * (diffuse ? 0.48 : 0.055 + r * 0.018)
      y += 0.09 * Math.sin(3 * angle + r) + 0.045 * Math.cos(5 * r + lane)
      r += scatter() * (diffuse ? 0.55 : 0.07)
    }
    position[i] = Math.cos(angle) * r
    position[i + 1] = y
    position[i + 2] = Math.sin(angle) * r
    traits[i] = random()
    traits[i + 1] = random()
    traits[i + 2] = random()
  }
  return { position, traits }
}
