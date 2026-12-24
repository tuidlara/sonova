import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, Vector2, Vector4, type BufferGeometry, type WebGLRenderer } from 'three'
import type { Settings } from '../../settings/schema'
import SceneCanvas from '../shared/SceneCanvas'
import { RenderBudget } from '../shared/RenderBudget'
import { applyLighting, VisualInput, type SceneProps } from '../shared/VisualInput'
import { ambient } from './config'
import { AmbientCamera } from './camera'
import { AmbientMotion } from './motion'
import { particleData } from './particles'
import { createFinish } from './finish'
import * as shaders from './shaders'

const emission = { blending: AdditiveBlending, transparent: true, depthTest: false, depthWrite: false }

function prepare(gl: WebGLRenderer) {
  const compact = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4
  const count = Math.floor(ambient.particles * (compact ? ambient.compactFraction : 1))
  const motion = new AmbientMotion()
  return {
    motion, count, data: particleData(count), input: new VisualInput(),
    camera: new AmbientCamera(), budget: new RenderBudget(ambient.quality),
    finish: createFinish(gl), reduced: matchMedia('(prefers-reduced-motion: reduce)'),
    steps: compact ? 144 : 224,
    uniforms: {
      uTide: { value: motion.tide }, uClock: { value: new Vector4() }, uFlow: { value: new Vector2() },
      uAudio: { value: new Vector4() }, uShape: { value: new Vector4() }, uDetail: { value: new Vector4() },
      uPrimary: { value: new Color() }, uSecondary: { value: new Color() }, uAccent: { value: new Color() },
    },
  }
}

function applySettings({ uniforms, finish }: ReturnType<typeof prepare>, s: Settings<'Ambiente'>) {
  applyLighting(finish.uniforms, s, ambient.bloom)
  uniforms.uPrimary.value.set(s.primary)
  uniforms.uSecondary.value.set(s.secondary)
  uniforms.uAccent.value.set(s.accent)
  uniforms.uShape.value.set(s.movement, s.height, s.ripples, s.depth).multiplyScalar(.01)
  uniforms.uDetail.value.set(s.shimmer, s.atmosphere, s.particleLight, 100).multiplyScalar(.01)
}

function Ambient({ settings, readLevels, onReady }: SceneProps) {
  const gl = useThree(state => state.gl)
  const state = useMemo(() => prepare(gl), [gl])
  const ready = useRef(false)
  const grains = useRef<BufferGeometry>(null)

  useEffect(() => {
    const unbind = state.camera.bind(gl.domElement)
    return () => {
      unbind()
      state.finish.dispose()
    }
  }, [state, gl])

  useFrame(({ scene, camera, size, viewport, setDpr }, delta) => {
    const { input, motion, uniforms, budget, finish } = state
    const s = settings.read('Ambiente')
    const dt = Math.min(.1, delta)
    const aspect = size.width / size.height
    const reduced = state.reduced.matches
    if (input.changed(s)) applySettings(state, s)
    const bands = input.sample(readLevels(), s, dt, reduced)
    motion.update(bands, dt, reduced, s.speed / 100 * (1 + .42 * input.intensity))
    uniforms.uShape.value.setY(s.height / 100 * (1 + .19 * input.intensity))
    state.camera.update(camera, aspect, input.advanceCamera(dt, s), dt, s.autoCamera && !reduced)

    if (ready.current) budget.observe(delta)
    const dpr = budget.resolution(size.width, size.height, devicePixelRatio)
    if (Math.abs(viewport.dpr - dpr) > .01) setDpr(dpr)
    grains.current?.setDrawRange(0, Math.floor(state.count * budget.scale * s.density / 100))
    uniforms.uDetail.value.setW(Math.sqrt(ambient.particles / (state.count * budget.scale)))
    uniforms.uAudio.value.set(motion.bass, motion.mid, motion.high, motion.energy)
    uniforms.uClock.value.set(motion.time, motion.phase, aspect, gl.domElement.height)
    uniforms.uFlow.value.set(motion.flow, -motion.returnFlow)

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
      <instancedMesh args={[undefined, undefined, 2]} frustumCulled={false}>
        <planeGeometry args={[1, 1, state.steps, 48]} />
        <shaderMaterial {...emission} side={DoubleSide} forceSinglePass uniforms={state.uniforms}
          vertexShader={shaders.veilVertex} fragmentShader={shaders.veilFragment} />
      </instancedMesh>
      <points frustumCulled={false}>
        <bufferGeometry ref={grains}>
          <bufferAttribute attach="attributes-position" args={[state.data.position, 3]} />
          <bufferAttribute attach="attributes-traits" args={[state.data.traits, 3]} />
        </bufferGeometry>
        <shaderMaterial {...emission} uniforms={state.uniforms}
          vertexShader={shaders.grainVertex} fragmentShader={shaders.grainFragment} />
      </points>
    </>
  )
}

export default function AmbientCanvas({ onFailure, ...props }: SceneProps & { onFailure: () => void }) {
  return (
    <SceneCanvas fov={ambient.camera.fov} onFailure={onFailure}>
      <Ambient {...props} />
    </SceneCanvas>
  )
}
