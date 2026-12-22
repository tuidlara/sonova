import type { Camera } from 'three'
import { CameraGestures } from '../shared/CameraGestures.ts'
import { clamp, damp } from '../shared/math.ts'
import { pulse } from './config.ts'

const c = pulse.camera

export class PulseCamera extends CameraGestures {
  private yaw = 0
  private pitch = c.pitch
  private zoom = 1
  private targetYaw = 0
  private targetPitch = c.pitch
  private targetZoom = 1
  private drift = 0
  private phase = 0

  protected drag(dx: number, dy: number) {
    this.targetYaw -= dx * c.drag
    this.targetPitch = clamp(this.targetPitch + dy * c.drag, -1.32, 1.32)
  }

  protected magnify(ratio: number) {
    this.targetZoom = clamp(this.targetZoom * ratio, c.minZoom, c.maxZoom)
    this.idle = 0
  }

  update(camera: Camera, aspect: number, dt: number, reduced: boolean, cameraSpeed = 1) {
    if (!this.pointers.size) this.idle += dt
    this.drift = damp(this.drift, !reduced && this.idle > 2 ? 1 : 0, 2, dt)
    this.phase += this.drift * dt * c.orbit * cameraSpeed
    this.targetYaw += this.drift * dt * c.orbit * cameraSpeed
    this.yaw = damp(this.yaw, this.targetYaw, c.damping, dt)
    this.pitch = damp(this.pitch, this.targetPitch + 0.12 * Math.sin(this.phase * 1.7), c.damping, dt)
    this.zoom = damp(this.zoom, this.targetZoom, c.damping, dt)
    const r = c.distance * this.zoom / Math.min(1, aspect * 1.12)
    camera.position.setFromSphericalCoords(r, Math.PI / 2 - this.pitch, this.yaw)
    camera.lookAt(0, -0.16, 0)
    camera.rotateZ(-0.13)
  }
}
