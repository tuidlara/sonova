import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending, Color, DoubleSide, PerspectiveCamera, Vector2, Vector4,
  type BufferGeometry, type WebGLRenderer,
} from 'three'
import type { Settings } from '../../settings/schema'
import { applyLighting, VisualInput, type SceneProps as Props } from '../shared/VisualInput'
import SceneCanvas from '../shared/SceneCanvas'
import { RenderBudget } from '../shared/RenderBudget'
import { TunnelCamera } from './camera'
import { period, tunnel } from './config'
import { createFinish } from './finish'
import { TunnelMotion } from './motion'
import { particleData } from './particles'
import * as shaders from './shaders'

function prepare(gl: WebGLRenderer) {
  const { geometry, palette } = tunnel
  const compact = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4
  const motion = new TunnelMotion()
  const count = Math.round(geometry.particles * (compact ? 0.55 : 1))
  const uniforms = {
    uStyle: { value: new Vector4() }, uExtras: { value: new Vector2() },
    uFlight: { value: new Vector4() }, uAudio: { value: new Vector4() },
    uShape: { value: new Vector2(tunnel.curvature, tunnel.twist) },
    uFronts: { value: motion.fronts }, uHorizon: { value: new Color(palette.horizon) },
    uBlue: { value: new Color(palette.blue) }, uViolet: { value: new Color(palette.violet) },
    uPink: { value: new Color(palette.magenta) }, uAmber: { value: new Color(palette.amber) },
    uIce: { value: new Color(palette.ice) },
  }
  return {
    input: new VisualInput(),
    uniforms, motion, camera: new TunnelCamera(), budget: new RenderBudget(tunnel.quality),
    finish: createFinish(gl), reduced: matchMedia('(prefers-reduced-motion: reduce)'),
    count, data: particleData(count),
    sides: Math.round(geometry.sides * (compact ? 0.67 : 1)),
    steps: Math.round(geometry.steps * (compact ? 0.67 : 1)),
  }
}

// Keep the original horizon's lift relative to the main tunnel light.
const horizonLift = new Color(tunnel.palette.horizon).sub(new Color(tunnel.palette.blue))

function applySettings({ uniforms, finish }: ReturnType<typeof prepare>, s: Settings<'Tunnel'>) {
  applyLighting(finish.uniforms, s, tunnel.bloom)
  uniforms.uBlue.value.set(s.primary)
  uniforms.uHorizon.value.copy(uniforms.uBlue.value).add(horizonLift)
  uniforms.uViolet.value.set(s.secondary)
  uniforms.uPink.value.set(s.accent)
  uniforms.uShape.value.set(tunnel.curvature * s.curvature / 100, tunnel.twist * s.twist / 100)
  uniforms.uStyle.value.set(s.movement, s.waves, s.arches, s.trails).multiplyScalar(.01)
  uniforms.uExtras.value.setX(s.particleLight / 100)
}

function Tunnel({ settings, readLevels, takeImpact, onReady }: Props) {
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
    const s = settings.read('Tunnel')
    const input = state.input
    if (input.changed(s)) applySettings(state, s)
    const previous = motion.travel
    const bands = input.sample(readLevels(), s, dt, reduced)
    const lift = input.intensity
    motion.update(bands, dt, reduced, s.speed / 100 * (1 + .3 * lift))
    uniforms.uShape.value.setX(tunnel.curvature * s.curvature / 100 * (1 + .18 * lift))
    uniforms.uStyle.value.setX(s.movement / 100 * (1 + .22 * lift))
    input.deliver(takeImpact, motion, s, reduced)
    const distance = motion.travel - previous
    const phase = input.advanceCamera(distance < 0 ? distance + period : distance, s)
    if (camera instanceof PerspectiveCamera) state.camera.update(camera, phase, dt, reduced, s.autoCamera)

    if (ready.current) budget.observe(delta)
    const dpr = budget.resolution(size.width, size.height, devicePixelRatio)
    if (Math.abs(viewport.dpr - dpr) > 0.01) setDpr(dpr)
    dust.current?.setDrawRange(0, Math.floor(state.count * budget.scale * (s.density / 100)))
    uniforms.uFlight.value.set(motion.travel, motion.flow, gl.domElement.height, motion.speed)
    uniforms.uAudio.value.set(motion.bass, motion.mid, motion.high, motion.energy)
      .multiplyScalar(reduced ? 0.3 : 1)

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
      <primitive attach="background" object={state.uniforms.uHorizon.value} />
      <mesh frustumCulled={false}>
        <planeGeometry args={[1, 1, state.sides, state.steps]} />
        <shaderMaterial uniforms={state.uniforms} side={DoubleSide}
          vertexShader={shaders.shellVertex} fragmentShader={shaders.shellFragment} />
      </mesh>
      <instancedMesh renderOrder={-1} args={[undefined, undefined, tunnel.geometry.arches]} frustumCulled={false}>
        <planeGeometry args={[1, 1, state.sides, 6]} />
        <shaderMaterial uniforms={state.uniforms} side={DoubleSide} defines={{ ARCH: 1 }}
          vertexShader={shaders.shellVertex} fragmentShader={shaders.shellFragment} />
      </instancedMesh>
      <points frustumCulled={false}>
        <bufferGeometry ref={dust}>
          <bufferAttribute attach="attributes-position" args={[state.data, 3]} />
        </bufferGeometry>
        <shaderMaterial transparent blending={AdditiveBlending} depthWrite={false}
          uniforms={state.uniforms} vertexShader={shaders.dustVertex} fragmentShader={shaders.dustFragment} />
      </points>
    </>
  )
}

export default function TunnelCanvas({ onFailure, ...props }: Props & { onFailure: () => void }) {
  return (
    <SceneCanvas fov={tunnel.camera.fov} onFailure={onFailure}>
      <Tunnel {...props} />
    </SceneCanvas>
  )
}
