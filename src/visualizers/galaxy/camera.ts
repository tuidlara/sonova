import type { Camera } from 'three'
import { galaxy } from './config.ts'
import { clamp, damp } from './motion.ts'

const settings = galaxy.camera

export class Orbit {
  private yaw = 0
  private tilt = settings.elevation
  private zoom = 1
  private targetYaw = 0
  private targetTilt = this.tilt
  private targetZoom = 1
  private idle = 0
  private drift = 1
  private readonly pointers = new Map<number, { x: number; y: number }>()

  private magnify(ratio: number) {
    this.targetZoom = clamp(this.targetZoom * ratio, settings.minZoom, settings.maxZoom)
    this.idle = 0
  }

  bind(canvas: HTMLCanvasElement) {
    const fingers = this.pointers
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || fingers.size === 2) return
      canvas.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      this.idle = 0
    }
    const move = (e: PointerEvent) => {
      const point = fingers.get(e.pointerId)
      if (!point) return
      if (fingers.size === 2) {
        for (const other of fingers.values()) {
          if (point === other) continue
          const before = Math.hypot(point.x - other.x, point.y - other.y)
          const after = Math.hypot(e.clientX - other.x, e.clientY - other.y)
          if (before > 1 && after > 1) this.magnify(before / after)
        }
      } else {
        this.targetYaw -= (e.clientX - point.x) * settings.dragSpeed / canvas.clientWidth
        this.targetTilt = clamp(this.targetTilt + (e.clientY - point.y) * 2 / canvas.clientHeight,
          settings.minElevation, settings.maxElevation)
      }
      point.x = e.clientX
      point.y = e.clientY
    }
    const up = (e: PointerEvent) => fingers.delete(e.pointerId)
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1)
      this.magnify(Math.exp(clamp(delta * 0.001, -0.16, 0.16)))
    }
    const controller = new AbortController()
    const options = { signal: controller.signal }
    canvas.addEventListener('pointerdown', down, options)
    canvas.addEventListener('pointermove', move, options)
    canvas.addEventListener('lostpointercapture', up, options)
    canvas.addEventListener('wheel', wheel, { ...options, passive: false })
    return () => {
      controller.abort()
      fingers.clear()
    }
  }

  update(camera: Camera, aspect: number, time: number, dt: number, reduced: boolean) {
    if (!this.pointers.size) this.idle += dt
    const auto = this.idle > 1.5 && !reduced ? 1 : 0
    this.drift = damp(this.drift, auto, auto ? 0.8 : 5, dt)
    this.targetYaw += this.drift * dt * settings.orbitSpeed
    this.yaw = damp(this.yaw, this.targetYaw, settings.damping, dt)
    this.tilt = damp(this.tilt, this.targetTilt, settings.damping, dt)
    this.zoom = damp(this.zoom, this.targetZoom, settings.damping, dt)

    const portrait = clamp((1.15 - aspect) * 1.4, 0, 1)
    const elevation = this.tilt + this.drift * Math.sin(time * 0.14) * 0.045 + portrait * 0.13
    const distance = settings.distance * this.zoom * (1 + portrait * 0.26)
    const horizontal = Math.cos(elevation) * distance
    camera.position.set(Math.sin(this.yaw) * horizontal, Math.sin(elevation) * distance,
      Math.cos(this.yaw) * horizontal)
    camera.lookAt(0, -0.37 - portrait * 0.37, 0)
    camera.rotateZ(settings.roll - portrait * 0.31)
  }
}
