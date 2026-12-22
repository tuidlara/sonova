import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'

export default function SceneCanvas({ children }: { children: ReactNode }) {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 5], fov: 45 }}
      gl={{ alpha: true, antialias: true }}>
      {children}
    </Canvas>
  )
}
