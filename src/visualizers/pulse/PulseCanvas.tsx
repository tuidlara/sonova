import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, Vector3, Vector4, type BufferGeometry, type WebGLRenderer } from 'three'
import type { Settings } from '../../settings/schema'
import { applyLighting, VisualInput, type SceneProps as Props } from '../shared/VisualInput'
import SceneCanvas from '../shared/SceneCanvas'
import { RenderBudget } from '../shared/RenderBudget'
import { PulseCamera } from './camera'
import { pulse } from './config'
import { createFinish } from './finish'
import { PulseMotion } from './motion'
import * as shaders from './shaders'

const emission = { transparent: true, depthWrite: false, blending: AdditiveBlending }

function prepare(gl: WebGLRenderer) {
  const { palette, geometry } = pulse
  const compact = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4
  const motion = new PulseMotion()
  const clock = new Vector3()
  const count = Math.floor(geometry.particles * (compact ? 0.55 : 1))
  const data = new Float32Array(count * 3)
  let seed = 137
  for (let i = 0; i < data.length; i++) {
    seed = seed * 16807 % 2147483647
    data[i] = seed / 2147483647
  }
  return {
    input: new VisualInput(),
    motion, count, data, camera: new PulseCamera(), budget: new RenderBudget(pulse.quality),
    finish: createFinish(gl, clock), reduced: matchMedia('(prefers-reduced-motion: reduce)'),
    uniforms: {
      uStyle: { value: new Vector4() }, uExtras: { value: new Vector3() },
      uClock: { value: clock }, uAudio: { value: new Vector4() },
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

function applySettings({ uniforms, finish }: ReturnType<typeof prepare>, s: Settings<'Pulse'>) {
  applyLighting(finish.uniforms, s, pulse.bloom)
  uniforms.uViolet.value.set(s.primary)
  uniforms.uPink.value.set(s.secondary)
  uniforms.uCoral.value.set(s.accent)
  finish.uniforms.uViolet.value.copy(uniforms.uViolet.value)
  finish.uniforms.uPink.value.copy(uniforms.uPink.value)
  uniforms.uStyle.value.set(s.movement, s.expansion, s.waves, s.filaments).multiplyScalar(.01)
  uniforms.uExtras.value.setY(s.core / 100)
  uniforms.uExtras.value.setX(s.particleLight / 100)
}

function Pulse({ settings, readLevels, takeImpact, onReady }: Props) {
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
    const s = settings.read('Pulse')
    const input = state.input
    if (input.changed(s)) applySettings(state, s)
    const bands = input.sample(readLevels(), s, dt, reduced)
    const lift = input.intensity
    motion.update(bands, dt, reduced, s.speed / 100, s.rotation / 100 * (1 + .32 * lift))
    uniforms.uStyle.value.setX(s.movement / 100 * (1 + .23 * lift))
      .setY(s.expansion / 100 * (1 + .11 * lift * motion.bass))
    input.deliver(takeImpact, motion, s, reduced)
    uniforms.uExtras.value.setZ(motion.rotation)
    state.camera.update(camera, size.width / size.height, dt, reduced || !s.autoCamera, s.cameraSpeed / 100)

    if (ready.current) budget.observe(delta)
    const dpr = budget.resolution(size.width, size.height, devicePixelRatio)
    if (Math.abs(viewport.dpr - dpr) > 0.01) setDpr(dpr)
    dust.current?.setDrawRange(0, Math.floor(state.count * budget.scale * (s.density / 100)))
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
