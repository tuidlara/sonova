import type { PerspectiveCamera } from 'three'
import { CameraGestures } from '../shared/CameraGestures.ts'
import { clamp, damp } from '../shared/math.ts'
import { period, tunnel } from './config.ts'

const c = tunnel.camera

export class TunnelCamera extends CameraGestures {
  private x = 0
  private y = 0
  private targetX = 0
  private targetY = 0
  private zoom = 1

  protected drag(dx: number, dy: number) {
    this.targetX = clamp(this.targetX - dx * c.drag, -c.limit, c.limit)
    this.targetY = clamp(this.targetY + dy * c.drag, -c.limit, c.limit)
  }

  protected magnify(ratio: number) {
    this.zoom = clamp(this.zoom / ratio, c.minZoom, c.maxZoom)
    this.idle = 0
  }

  update(camera: PerspectiveCamera, travel: number, dt: number, reduced: boolean, automatic = true) {
    if (!this.pointers.size) this.idle += dt
    if (automatic && this.idle > 1.4) {
      this.targetX = damp(this.targetX, 0, 1.5, dt)
      this.targetY = damp(this.targetY, 0, 1.5, dt)
      this.zoom = damp(this.zoom, 1, 1.2, dt)
    }
    this.x = damp(this.x, this.targetX, c.damping, dt)
    this.y = damp(this.y, this.targetY, c.damping, dt)
    const phase = travel * 2 * Math.PI / period
    const sway = reduced ? 0 : 0.12
    const portrait = clamp(1 - camera.aspect, 0, 0.65)
    camera.position.set(this.x * 1.8 + sway * Math.sin(phase * 4),
      this.y * 1.8 + sway * Math.sin(phase * 3), 0)
    camera.rotation.set(this.y, -this.x * (1 - portrait), sway * 0.22 * Math.sin(phase * 2))
    camera.zoom = damp(camera.zoom, this.zoom * (1 - portrait * 0.53), c.damping, dt)
    camera.updateProjectionMatrix()
  }
}
