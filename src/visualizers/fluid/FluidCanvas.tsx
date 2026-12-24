import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, DoubleSide, Vector2, Vector4 } from 'three'
import type { Settings } from '../../settings/schema'
import { applyLighting, VisualInput, type SceneProps as Props } from '../shared/VisualInput'
import SceneCanvas from '../shared/SceneCanvas'
import { RenderBudget } from '../shared/RenderBudget'
import { FluidCamera } from './camera'
import { fluid } from './config'
import { FluidMotion } from './motion'
import { vertexShader, fragmentShader } from './shaders'

function prepare() {
  const motion = new FluidMotion()
  const p = fluid.palette
  const compact = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4
  return {
    input: new VisualInput(),
    motion, camera: new FluidCamera(), budget: new RenderBudget(fluid.quality),
    reduced: matchMedia('(prefers-reduced-motion: reduce)'),
    segments: compact ? 208 : 336,
    uniforms: {
      uStyle: { value: new Vector4() }, uLighting: { value: new Vector2() },
      uClock: { value: new Vector2() }, uAudio: { value: new Vector4() },
      uPressure: { value: motion.pressure },
      uExtras: { value: new Vector2() },
      uBackground: { value: new Color(p.background) }, uDeep: { value: new Color(p.deep) },
      uCyan: { value: new Color(p.cyan) }, uViolet: { value: new Color(p.violet) },
      uPearl: { value: new Color(p.pearl) },
    },
  }
}

function applySettings({ uniforms }: ReturnType<typeof prepare>, s: Settings<'Fluid'>) {
  applyLighting(uniforms, s, fluid.bloom)
  uniforms.uCyan.value.set(s.primary)
  uniforms.uViolet.value.set(s.secondary)
  uniforms.uPearl.value.set(s.accent)
  uniforms.uExtras.value.setX(fluid.turbulence * s.turbulence / 100)
  uniforms.uStyle.value.set(s.movement, s.reflection, s.iridescence, s.detail).multiplyScalar(.01)
}

function Fluid({ settings, readLevels, onReady }: Props) {
  const gl = useThree(state => state.gl)
  const state = useMemo(() => prepare(), [])
  const ready = useRef(false)
  useEffect(() => state.camera.bind(gl.domElement), [gl, state])

  useFrame(({ camera, scene, size, setDpr, viewport }, delta) => {
    const { motion, uniforms, budget } = state
    const dt = Math.min(delta, 0.1)
    const reduced = state.reduced.matches
    const s = settings.read('Fluid')
    const input = state.input
    if (input.changed(s)) applySettings(state, s)
    const previous = motion.time
    const levels = readLevels()
    const bands = input.sample(levels, s, dt, reduced)
    const speed = s.speed / 100 * (1 + .32 * input.intensity)
    motion.update(bands, dt, reduced, speed, levels.bass)
    uniforms.uStyle.value.setX(s.movement / 100 * (1 + .13 * input.intensity))
    const phase = input.advanceCamera((motion.time - previous) / speed, s)
    state.camera.update(camera, size.width / size.height, phase, dt, reduced || !s.autoCamera)
    uniforms.uAudio.value.set(motion.bass, motion.mid, motion.high, motion.energy)
      .multiplyScalar(reduced ? 0.35 : 1)
    uniforms.uClock.value.set(motion.time, motion.phase)

    if (ready.current) budget.observe(delta)
    const dpr = budget.resolution(size.width, size.height, devicePixelRatio)
    if (Math.abs(viewport.dpr - dpr) > 0.01) setDpr(dpr)
    gl.render(scene, camera)
    if (!ready.current) {
      ready.current = true
      onReady()
    }
  }, 1)

  return (
    <>
      <primitive attach="background" object={state.uniforms.uBackground.value} />
      <mesh frustumCulled={false}>
        <planeGeometry args={[2, 2, state.segments, state.segments]} />
        <shaderMaterial side={DoubleSide} uniforms={state.uniforms}
          vertexShader={vertexShader} fragmentShader={fragmentShader} />
      </mesh>
    </>
  )
}

export default function FluidCanvas({ onFailure, ...props }: Props & { onFailure: () => void }) {
  return (
    <SceneCanvas antialias depth fov={fluid.camera.fov} onFailure={onFailure}>
      <Fluid {...props} />
    </SceneCanvas>
  )
}
