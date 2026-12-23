// Interleave the two sheets and free motes so every draw range samples
// the entire volume. The same deterministic prefix is used on small GPUs.
export function particleData(count: number) {
  const position = new Float32Array(count * 3)
  const traits = new Float32Array(count * 3)
  let seed = 7511
  const random = () => {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }

  for (let i = 0; i < count; i++) {
    const j = i * 3
    const layer = i % 24 === 0 ? 2 : i % 3 === 0 ? 1 : 0
    position[j] = (random() * 2 - 1) * 1.65
    position[j + 1] = random() * 2 - 1
    position[j + 2] = layer
    traits[j] = random()
    traits[j + 1] = random()
    traits[j + 2] = (random() + random() + random() - 1.5) * (layer === 2 ? 4 : 0.025)
  }
  return { position, traits }
}
