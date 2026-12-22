import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, Vector3, Vector4, type BufferGeometry, type WebGLRenderer } from 'three'
import type { AudioLevels } from '../../audio/audioTypes'
import SceneCanvas from '../shared/SceneCanvas'
import { RenderBudget } from '../shared/RenderBudget'
import { PulseCamera } from './camera'
import { pulse } from './config'
import { createFinish } from './finish'
import { PulseMotion } from './motion'
import * as shaders from './shaders'

type Props = { readLevels: () => AudioLevels; onReady: () => void }
const emission = { transparent: true, depthWrite: false, blending: AdditiveBlending }

function prepare(gl: WebGLRenderer) {
  const { palette, geometry } = pulse
  const compact = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4
  const motion = new PulseMotion()
  const count = Math.floor(geometry.particles * (compact ? 0.55 : 1))
  const data = new Float32Array(count * 3)
  let seed = 137
  for (let i = 0; i < data.length; i++) {
    seed = seed * 16807 % 2147483647
    data[i] = seed / 2147483647
  }
  return {
    motion, count, data, camera: new PulseCamera(), budget: new RenderBudget(pulse.quality),
    finish: createFinish(gl), reduced: matchMedia('(prefers-reduced-motion: reduce)'),
    uniforms: {
      uClock: { value: new Vector3() }, uAudio: { value: new Vector4() },
      uWaves: { value: motion.waves },
      uViolet: { value: new Color(palette.violet) }, uPink: { value: new Color(palette.pink) },
      uCoral: { value: new Color(palette.coral) }, uPearl: { value: new Color(palette.pearl) },
    },
    paths: [
      { kind: 'FAN', count: geometry.sectors * geometry.threads, steps: compact ? 24 : 40 },
      { kind: 'RING', count: 9, steps: compact ? 192 : 384 },
      { kind: 'WAVE', count: pulse.waves.count * 3, steps: compact ? 96 : 160 },
    ],
  }
}

function Pulse({ readLevels, onReady }: Props) {
  const gl = useThree(state => state.gl)
  const state = useMemo(() => prepare(gl), [gl])
  const ready = useRef(false)
  const dust = useRef<BufferGeometry>(null)

  useEffect(() => {
    const unbind = state.camera.bind(gl.domElement)
    return () => {
      unbind()
      state.finish.dispose()
    }
  }, [state, gl])

  useFrame(({ camera, scene, viewport, size, setDpr }, delta) => {
    const { motion, budget, uniforms, finish } = state
    const dt = Math.min(delta, 0.1)
    const reduced = state.reduced.matches
    motion.update(readLevels(), dt, reduced)
    state.camera.update(camera, size.width / size.height, dt, reduced)

    if (ready.current) budget.observe(delta)
    const dpr = budget.resolution(size.width, size.height, devicePixelRatio)
    if (Math.abs(viewport.dpr - dpr) > 0.01) setDpr(dpr)
    dust.current?.setDrawRange(0, Math.floor(state.count * budget.scale))
    uniforms.uClock.value.set(motion.time, motion.impact, gl.domElement.height)
    uniforms.uAudio.value.set(motion.bass, motion.mid, motion.high, motion.energy)

    finish.target.setSize(gl.domElement.width, gl.domElement.height)
    gl.setRenderTarget(finish.target)
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    finish.quad.render(gl)
    if (!ready.current) {
      ready.current = true
      onReady()
    }
  }, 1)

  return (
    <>
      <instancedMesh args={[undefined, undefined, pulse.geometry.sectors * 3 + 1]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <shaderMaterial uniforms={state.uniforms} side={DoubleSide}
          vertexShader={shaders.facetVertex} fragmentShader={shaders.facetFragment} />
      </instancedMesh>
      {state.paths.map(({ kind, count, steps }) => (
        <instancedMesh key={kind} args={[undefined, undefined, count]} frustumCulled={false}>
          <planeGeometry args={[1, 1, steps, 1]} />
          <shaderMaterial {...emission} side={DoubleSide} forceSinglePass
            uniforms={state.uniforms} defines={{ [kind]: 1 }}
            vertexShader={shaders.lineVertex} fragmentShader={shaders.lineFragment} />
        </instancedMesh>
      ))}
      <points frustumCulled={false}>
        <bufferGeometry ref={dust}>
          <bufferAttribute attach="attributes-position" args={[state.data, 3]} />
        </bufferGeometry>
        <shaderMaterial {...emission} uniforms={state.uniforms}
          vertexShader={shaders.dustVertex} fragmentShader={shaders.dustFragment} />
      </points>
    </>
  )
}

export default function PulseCanvas({ onFailure, ...props }: Props & { onFailure: () => void }) {
  return (
    <SceneCanvas fov={pulse.camera.fov} onFailure={onFailure}>
      <Pulse {...props} />
    </SceneCanvas>
  )
}
