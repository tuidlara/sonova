import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending, Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter,
  RepeatWrapping, RGFormat, Vector3, Vector4, type BufferGeometry, type WebGLRenderer,
} from 'three'
import type { AudioLevels } from '../../audio/audioTypes'
import { galaxy } from './config'
import { Orbit } from './camera'
import { createFinish } from './finish'
import { GalaxyMotion } from './motion'
import { RenderBudget } from './quality'
import { particleData, randomSequence } from './particles'
import * as shaders from './shaders'

const emission = {
  transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending,
}

function noiseTexture() {
  const random = randomSequence(galaxy.seed)
  const data = new Uint8Array(256 * 256 * 2)
  for (let i = 0; i < data.length; i++) data[i] = Math.floor(random() * 256)
  const texture = new DataTexture(data, 256, 256, RGFormat)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

function prepare(gl: WebGLRenderer) {
  const { palette, structure, particles } = galaxy
  const compact = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4
  const density = compact ? particles.mobileFraction : 1
  const motion = new GalaxyMotion()
  const noise = noiseTexture()
  const finish = createFinish(gl)
  const audio = new Vector4()
  const clock = new Vector4()
  const uniforms = {
    uAudio: { value: audio }, uClock: { value: clock },
    uWaves: { value: motion.waves }, uRadius: { value: structure.radius },
    uInner: { value: new Color(palette.inner) }, uOuter: { value: new Color(palette.outer) },
    uCore: { value: new Color(palette.core) }, uGas: { value: new Color(palette.gas) },
    uNoise: { value: noise },
    uSpiral: { value: new Vector3(structure.winding, structure.pitchOffset, structure.phase) },
  }
  return {
    uniforms, audio, clock, motion, density, noise, finish, orbit: new Orbit(), budget: new RenderBudget(),
    disk: particleData(Math.round(particles.disk * density)),
    field: particleData(Math.round(particles.field * density), true),
    reduced: matchMedia('(prefers-reduced-motion: reduce)'),
  }
}

type Props = { readLevels: () => AudioLevels; onReady: () => void }

export default function Galaxy({ readLevels, onReady }: Props) {
  const gl = useThree(state => state.gl)
  const g = useMemo(() => prepare(gl), [gl])
  const ready = useRef(false)
  const disk = useRef<BufferGeometry>(null)
  const field = useRef<BufferGeometry>(null)

  useEffect(() => {
    const unbind = g.orbit.bind(gl.domElement)
    return () => {
      unbind()
      g.noise.dispose()
      g.finish.dispose()
    }
  }, [gl, g])

  useFrame(({ camera, scene, size, setDpr, viewport }, delta) => {
    const dt = Math.min(delta, 0.1)
    const reduced = g.reduced.matches
    const m = g.motion
    m.update(readLevels(), dt, reduced)
    g.orbit.update(camera, size.width / size.height, m.time, dt, reduced)

    if (ready.current) g.budget.observe(delta)
    const dpr = g.budget.resolution(size.width, size.height, devicePixelRatio)
    if (Math.abs(viewport.dpr - dpr) > 0.01) setDpr(dpr)
    const count = g.budget.scale * g.density
    disk.current?.setDrawRange(0, Math.floor(galaxy.particles.disk * count))
    field.current?.setDrawRange(0, Math.floor(galaxy.particles.field * count))
    g.audio.set(m.bass, m.mid, m.high, m.energy)
    g.clock.set(m.time, m.rotation, gl.domElement.height, count)
    const { target, quad } = g.finish
    target.setSize(gl.domElement.width, gl.domElement.height)
    gl.setRenderTarget(target)
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    quad.render(gl)
    if (!ready.current) {
      ready.current = true
      onReady()
    }
  }, 1)

  return (
    <>
      {[g.disk, g.field].map((data, i) => (
        <points key={i} frustumCulled={false}>
          <bufferGeometry ref={i ? field : disk}>
            <bufferAttribute attach="attributes-position" args={[data.position, 3]} />
            <bufferAttribute attach="attributes-traits" args={[data.traits, 3]} />
          </bufferGeometry>
          <shaderMaterial {...emission} uniforms={g.uniforms} defines={i ? { FIELD: 1 } : {}}
            vertexShader={shaders.starVertex} fragmentShader={shaders.starFragment} />
        </points>
      ))}
      {[-1, 0, 1].map(layer => (
        <mesh key={layer} frustumCulled={false}>
          <planeGeometry args={[galaxy.structure.radius * 2.4, galaxy.structure.radius * 2.4, 112, 112]} />
          <shaderMaterial {...emission} side={DoubleSide} forceSinglePass
            defines={{ OCTAVES: layer === 0 ? 6 : 3 }}
            uniforms={{ ...g.uniforms, uLayer: { value: layer } }}
            vertexShader={shaders.nebulaVertex} fragmentShader={shaders.nebulaFragment} />
        </mesh>
      ))}
      <mesh>
        <planeGeometry args={[8, 8]} />
        <shaderMaterial {...emission} uniforms={g.uniforms}
          vertexShader={shaders.coreVertex} fragmentShader={shaders.coreFragment} />
      </mesh>
    </>
  )
}
