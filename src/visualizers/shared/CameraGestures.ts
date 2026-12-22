import { clamp } from './math.ts'

export abstract class CameraGestures {
  protected idle = 0
  protected abstract magnify(ratio: number): void
  protected abstract drag(dx: number, dy: number): void
  protected readonly pointers = new Map<number, { x: number; y: number }>()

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
        this.drag((e.clientX - point.x) / canvas.clientWidth, (e.clientY - point.y) / canvas.clientHeight)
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

}
