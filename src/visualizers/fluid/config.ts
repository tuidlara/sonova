export const fluid = {
  palette: {
    background: '#030511', deep: '#064464', cyan: '#23f6ee',
    violet: '#864aff', pearl: '#fff2fc',
  },
  intensity: 1,
  sensitivity: { bass: 1.8, mid: 2.2, high: 3.6, energy: 1.65 },
  speed: 0.32,
  turbulence: 1,
  bloom: 0.18,
  camera: {
    fov: 42, distance: 6, minZoom: 0.78, maxZoom: 1.23,
    yaw: 0.4, pitch: 0.34, damping: 5, drift: 0.13, dragSpeed: 1.25,
  },
  quality: { maxDpr: 1.6, pixelBudget: 2200000, lowFps: 43, highFps: 57, minimum: 0.38, windowSeconds: 2 },
}
