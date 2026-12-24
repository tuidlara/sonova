import type { Camera } from 'three'
import { galaxy } from './config.ts'
import { clamp, damp } from '../shared/math.ts'
import { CameraGestures } from '../shared/CameraGestures.ts'

const settings = galaxy.camera

export class Orbit extends CameraGestures {
  private yaw = 0
  private tilt = settings.elevation
  private zoom = 1
  private targetYaw = 0
  private targetTilt = this.tilt
  private targetZoom = 1
  private drift = 1

  protected magnify(ratio: number) {
    this.targetZoom = clamp(this.targetZoom * ratio, settings.minZoom, settings.maxZoom)
    this.idle = 0
  }

  protected drag(dx: number, dy: number) {
    this.targetYaw -= dx * settings.dragSpeed
    this.targetTilt = clamp(this.targetTilt + dy * 2, -settings.maxElevation, settings.maxElevation)
  }

  update(camera: Camera, aspect: number, time: number, dt: number, reduced: boolean, cameraSpeed = 1) {
    if (!this.pointers.size) this.idle += dt
    const auto = this.idle > 1.5 && !reduced ? 1 : 0
    this.drift = damp(this.drift, auto, auto ? 0.8 : 5, dt)
    this.targetYaw += this.drift * dt * settings.orbitSpeed * cameraSpeed
    this.yaw = damp(this.yaw, this.targetYaw, settings.damping, dt)
    this.tilt = damp(this.tilt, this.targetTilt, settings.damping, dt)
    this.zoom = damp(this.zoom, this.targetZoom, settings.damping, dt)

    const portrait = clamp((1.15 - aspect) * 1.4, 0, 1)
    // Fade framing offsets near both poles so neither can push the orbit across one.
    const headroom = clamp(settings.maxElevation - Math.abs(this.tilt), 0, 1)
    const elevation = this.tilt + headroom * (this.drift * Math.sin(time * 0.14) * 0.045 + portrait * 0.13)
    const distance = settings.distance * this.zoom * (1 + portrait * 0.26)
    const horizontal = Math.cos(elevation) * distance
    camera.position.set(Math.sin(this.yaw) * horizontal, Math.sin(elevation) * distance,
      Math.cos(this.yaw) * horizontal)
    camera.lookAt(0, -0.37 - portrait * 0.37, 0)
    camera.rotateZ(settings.roll - portrait * 0.31)
  }
}
