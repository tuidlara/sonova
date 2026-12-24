export const galaxy = {
  seed: 7219,
  palette: {
    background: '#040312',
    outer: '#398bff',
    inner: '#9451ff',
    gas: '#ff398b',
    core: '#ffdfef',
  },
  structure: { radius: 8, winding: 4.65, pitchOffset: 1.4, phase: -0.35 },
  particles: { disk: 128000, field: 15000, mobileFraction: 0.62 },
  speed: 1,
  bloom: 0.46,
  audio: {
    intensity: 1,
    sensitivity: { bass: 2.25, mid: 2.5, high: 3.6, energy: 1.9 },
    waveSpeed: 6.8,
    waveThreshold: 0.13,
    waveInterval: 0.27,
  },
  camera: {
    fov: 36, distance: 13.8, elevation: 0.49, roll: -0.22,
    // Keep a horizontal component so lookAt never aligns with the up axis.
    maxElevation: Math.PI / 2 - 0.02,
    minZoom: 0.76, maxZoom: 1.41,
    orbitSpeed: 0.024, dragSpeed: 3.6, damping: 6,
  },
  quality: { maxDpr: 1.6, pixelBudget: 2600000, lowFps: 42, highFps: 57, minimum: 0.55, windowSeconds: 2.5 },
}
