export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
export const damp = (v: number, target: number, rate: number, dt: number) =>
  v + (target - v) * (1 - Math.exp(-rate * dt))

