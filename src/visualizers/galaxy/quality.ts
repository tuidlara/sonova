import { galaxy } from './config.ts'
import { clamp } from './motion.ts'

export class RenderBudget {
  scale = 1
  private frames = 0
  private elapsed = 0

  // Hysteresis prevents oscillating between resolutions near the target.
  observe(delta: number) {
    if (delta <= 0 || delta >= 0.5) return
    this.frames++
    this.elapsed += delta
    if (this.elapsed < galaxy.quality.windowSeconds) return
    const fps = this.frames / this.elapsed
    const { lowFps, highFps, minimum } = galaxy.quality
    const step = fps < lowFps ? -0.2 : fps > highFps ? 0.1 : 0
    this.scale = clamp(this.scale + step, minimum, 1)
    this.elapsed = this.frames = 0
  }

  resolution(width: number, height: number, deviceRatio: number) {
    const { maxDpr, pixelBudget } = galaxy.quality
    // Reduce the area rather than both axes by the population factor:
    // small stars stay sharp on lower tiers.
    return Math.min(maxDpr, deviceRatio, Math.sqrt(pixelBudget / (width * height))) * Math.sqrt(this.scale)
  }
}
