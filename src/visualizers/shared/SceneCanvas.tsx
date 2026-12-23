import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'

type Props = { children: ReactNode; fov: number; onFailure: () => void; antialias?: boolean }

export default function SceneCanvas({ children, fov, onFailure, antialias = false }: Props) {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 5], fov }}
      gl={{ alpha: false, antialias, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement
        canvas.addEventListener('webglcontextlost', () => {
          if (canvas.isConnected) onFailure()
        }, { once: true })
        gl.debug.onShaderError = (context, program, vertex, fragment) => {
          console.error(context.getProgramInfoLog(program),
            context.getShaderInfoLog(vertex), context.getShaderInfoLog(fragment))
          onFailure()
        }
      }}>
      {children}
    </Canvas>
  )
}
