import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, DoubleSide, Vector2, Vector4 } from 'three'
import type { AudioLevels } from '../../audio/audioTypes'
import SceneCanvas from '../shared/SceneCanvas'
import { RenderBudget } from '../shared/RenderBudget'
import { FluidCamera } from './camera'
import { fluid } from './config'
import { FluidMotion } from './motion'
import { vertexShader, fragmentShader } from './shaders'

type Props = { readLevels: () => AudioLevels; onReady: () => void }

function prepare() {
  const motion = new FluidMotion()
  const p = fluid.palette
  const compact = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4
  return {
    motion, camera: new FluidCamera(), budget: new RenderBudget(fluid.quality),
    reduced: matchMedia('(prefers-reduced-motion: reduce)'),
    segments: compact ? 168 : 240,
    uniforms: {
      uClock: { value: new Vector2() }, uAudio: { value: new Vector4() },
      uPressure: { value: motion.pressure },
      uTurbulence: { value: fluid.turbulence }, uBloom: { value: fluid.bloom },
      uBackground: { value: new Color(p.background) }, uDeep: { value: new Color(p.deep) },
      uCyan: { value: new Color(p.cyan) }, uViolet: { value: new Color(p.violet) },
      uPearl: { value: new Color(p.pearl) },
    },
  }
}

function Fluid({ readLevels, onReady }: Props) {
  const gl = useThree(state => state.gl)
  const state = useMemo(() => prepare(), [])
  const ready = useRef(false)
  useEffect(() => state.camera.bind(gl.domElement), [gl, state])

  useFrame(({ camera, scene, size, setDpr, viewport }, delta) => {
    const { motion, uniforms, budget } = state
    const dt = Math.min(delta, 0.1)
    const reduced = state.reduced.matches
    motion.update(readLevels(), dt, reduced)
    state.camera.update(camera, size.width / size.height, motion.time, dt, reduced)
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
      <color attach="background" args={[fluid.palette.background]} />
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
    <SceneCanvas fov={fluid.camera.fov} onFailure={onFailure}>
      <Fluid {...props} />
    </SceneCanvas>
  )
}
