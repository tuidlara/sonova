export const tunnel = {
  palette: {
    background: '#030315', horizon: '#809bff', blue: '#247fff', violet: '#7735ff',
    magenta: '#ff228d', amber: '#ff9639', ice: '#d4f6ff',
  },
  speed: 1.65,
  intensity: 1,
  sensitivity: { bass: 2.2, mid: 2.45, high: 4, energy: 1.9 },
  curvature: 1,
  twist: 1,
  bloom: 0.35,
  fronts: 12,
  geometry: { sides: 192, steps: 288, arches: 16, particles: 3800 },
  camera: { fov: 76, limit: 0.18, drag: 0.62, minZoom: 0.84, maxZoom: 1.17, damping: 5 },
  quality: { maxDpr: 1.5, pixelBudget: 2000000, lowFps: 42, highFps: 57, minimum: 0.48, windowSeconds: 2.5 },
}

// Every longitudinal harmonic closes over three recycling spans.
export const span = 64
export const period = 3 * span
