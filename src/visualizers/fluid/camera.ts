import type { Camera } from 'three'
import { CameraGestures } from '../shared/CameraGestures.ts'
import { clamp, damp } from '../shared/math.ts'
import { fluid } from './config.ts'

const c = fluid.camera

export class FluidCamera extends CameraGestures {
  private x = 0
  private y = 0
  private zoom = 1
  private targetX = 0
  private targetY = 0
  private targetZoom = 1
  private drift = 0

  protected drag(dx: number, dy: number) {
    this.targetX = clamp(this.targetX - dx * c.dragSpeed, -c.yaw, c.yaw)
    this.targetY = clamp(this.targetY + dy * c.dragSpeed, -c.pitch, c.pitch)
  }

  protected magnify(ratio: number) {
    this.targetZoom = clamp(this.targetZoom * ratio, c.minZoom, c.maxZoom)
    this.idle = 0
  }

  update(camera: Camera, aspect: number, time: number, dt: number, reduced: boolean) {
    if (!this.pointers.size) this.idle += dt
    this.drift = damp(this.drift, this.idle > 2 && !reduced ? c.drift : 0, 1.2, dt)
    const yaw = this.targetX + this.drift * Math.sin(time * 0.51)
    const pitch = this.targetY + this.drift * Math.sin(time * 0.37 + 1)
    this.x = damp(this.x, yaw, c.damping, dt)
    this.y = damp(this.y, pitch, c.damping, dt)
    this.zoom = damp(this.zoom, this.targetZoom, c.damping, dt)
    const distance = c.distance * this.zoom
    camera.position.set(this.x * distance, this.y * distance, distance)
    camera.lookAt(0, 0, 0)
    camera.rotateZ(-0.28 - 0.66 * clamp(1.25 - aspect, 0, 1) + this.x * 0.4)
  }
}
