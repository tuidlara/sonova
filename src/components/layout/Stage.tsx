import { lazy, Suspense, type ReactNode } from 'react'
import artwork from '../../assets/ambient.webp'

const SceneCanvas = lazy(() => import('../../visualizers/shared/SceneCanvas'))

export function Stage({ children, brightness }: { children?: ReactNode; brightness: number }) {
  return (
    <div className="stage" aria-hidden="true">
      <img src={artwork} alt="" fetchPriority="high" style={{ opacity: brightness / 100 }} />
      {children && (
        <Suspense fallback={null}>
          <SceneCanvas>{children}</SceneCanvas>
        </Suspense>
      )}
    </div>
  )
}
