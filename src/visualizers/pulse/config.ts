export const pulse = {
  palette: {
    background: '#080412', violet: '#803bff', pink: '#ff217b',
    coral: '#ff793e', pearl: '#fff2ff',
  },
  intensity: 1,
  sensitivity: { bass: 2, mid: 2.5, high: 4, energy: 1.9 },
  attack: { floor: 0.12, rise: 0.028, drop: 0.025, interval: 0.085 },
  speed: 1,
  // Each inner crown uses half the sectors of the outer one (even counts).
  geometry: { sectors: 12, threads: 9, particles: 5200 },
  waves: { count: 8, strength: 1, duration: 0.68 },
  bloom: 0.53,
  camera: {
    fov: 40, distance: 11.35, minZoom: 0.58, maxZoom: 1.45,
    pitch: 0.25, orbit: 0.065, drag: 4.5, damping: 8,
  },
  quality: { windowSeconds: 2, lowFps: 43, highFps: 57, minimum: 0.55, maxDpr: 1.65, pixelBudget: 2200000 },
}
