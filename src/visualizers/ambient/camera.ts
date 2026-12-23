import type { Camera } from 'three'
import { CameraGestures } from '../shared/CameraGestures.ts'
import { clamp, damp } from '../shared/math.ts'
import { ambient } from './config.ts'

const c = ambient.camera

export class AmbientCamera extends CameraGestures {
  private yaw = 0
  private pitch = .065
  private zoom = 1
  private targetYaw = 0
  private targetPitch = this.pitch
  private targetZoom = 1
  private drift = 0

  protected drag(dx: number, dy: number) {
    this.targetYaw = clamp(this.targetYaw - dx * 1.2, -c.yaw, c.yaw)
    this.targetPitch = clamp(this.targetPitch + dy * .87, -c.pitch, c.pitch)
  }

  protected magnify(ratio: number) {
    this.targetZoom = clamp(this.targetZoom * ratio, c.minZoom, c.maxZoom)
    this.idle = 0
  }

  update(camera: Camera, aspect: number, time: number, dt: number, automatic: boolean) {
    if (!this.pointers.size) this.idle += dt
    this.drift = damp(this.drift, this.idle > 2 && automatic ? 1 : 0, 1.6, dt)
    const yaw = this.targetYaw + this.drift * .09 * Math.sin(time * .15)
    const pitch = this.targetPitch + this.drift * .065 * Math.sin(time * .11)
    this.yaw = damp(this.yaw, yaw * Math.min(1, aspect), c.damping, dt)
    this.pitch = damp(this.pitch, pitch, c.damping, dt)
    this.zoom = damp(this.zoom, this.targetZoom, c.damping, dt)
    const offset = -.25 - .21 * clamp(1 - aspect, 0, 1)
    camera.position.setFromSphericalCoords(c.distance * this.zoom, Math.PI / 2 - this.pitch, this.yaw)
    camera.position.y += offset
    camera.lookAt(0, offset, 0)
  }
}
