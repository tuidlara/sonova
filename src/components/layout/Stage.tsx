import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import type { AudioLevels } from '../../audio/audioTypes'
import artwork from '../../assets/ambient.webp'

const scenes = {
  Galaxy: lazy(() => import('../../visualizers/galaxy/GalaxyCanvas')),
  Fluid: lazy(() => import('../../visualizers/fluid/FluidCanvas')),
  Tunnel: lazy(() => import('../../visualizers/tunnel/TunnelCanvas')),
  Pulse: lazy(() => import('../../visualizers/pulse/PulseCanvas')),
}

export type Universe = 'Ambiente' | keyof typeof scenes

type Props = {
  universe: Universe
  brightness: number
  readLevels: () => AudioLevels
  onFailure: () => void
}

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFailure() }
  render() { return this.state.failed ? null : this.props.children }
}

function SceneLayer({ universe, name, readLevels, onFailure }: Omit<Props, 'brightness'> & { name: keyof typeof scenes }) {
  const Scene = scenes[name]
  const active = universe === name
  const [ready, setReady] = useState(false)
  const visible = ready && active
  function fail() {
    setReady(false)
    if (active) onFailure()
  }

  useEffect(() => {
    if (active || !ready) return
    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800
    const timer = window.setTimeout(() => setReady(false), delay)
    return () => window.clearTimeout(timer)
  }, [active, ready])

  return (
    <>
      {(active || ready) && (
        <div aria-hidden="true" className={visible ? 'scene is-visible' : 'scene'}>
          <SceneBoundary onFailure={fail}>
            <Suspense fallback={null}>
              <Scene readLevels={readLevels} onReady={() => setReady(true)} onFailure={fail} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}
      {active && !ready && <div role="status" className="scene-loading">Carregando {name}</div>}
    </>
  )
}

export function Stage({ brightness, ...props }: Props) {
  return (
    <div className="stage" style={{ opacity: brightness / 100 }}>
      <img src={artwork} alt="" fetchPriority="high" />
      <SceneLayer name="Galaxy" {...props} />
      <SceneLayer name="Fluid" {...props} />
      <SceneLayer name="Tunnel" {...props} />
      <SceneLayer name="Pulse" {...props} />
    </div>
  )
}
