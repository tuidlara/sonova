import { clamp } from './math.ts'

type Quality = {
  windowSeconds: number; lowFps: number; highFps: number
  minimum: number; maxDpr: number; pixelBudget: number
}

export class RenderBudget {
  scale = 1
  private frames = 0
  private elapsed = 0
  private readonly quality: Quality

  constructor(quality: Quality) { this.quality = quality }

  // Hysteresis prevents oscillating between resolutions near the target.
  observe(delta: number) {
    if (delta <= 0 || delta >= 0.5) return
    this.frames++
    this.elapsed += delta
    if (this.elapsed < this.quality.windowSeconds) return
    const fps = this.frames / this.elapsed
    const { lowFps, highFps, minimum } = this.quality
    const step = fps < lowFps ? -0.2 : fps > highFps ? 0.1 : 0
    // Apply whole percentage steps so recovery reaches exactly 1 before
    // Three.js floors the drawing buffer dimensions.
    this.scale = clamp(Math.round((this.scale + step) * 100) / 100, minimum, 1)
    this.elapsed = this.frames = 0
  }

  resolution(width: number, height: number, deviceRatio: number) {
    const { maxDpr, pixelBudget } = this.quality
    return Math.min(maxDpr, deviceRatio, Math.sqrt(pixelBudget / (width * height))) * Math.sqrt(this.scale)
  }
}
