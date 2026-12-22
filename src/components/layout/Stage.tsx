import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import type { AudioLevels } from '../../audio/audioTypes'
import artwork from '../../assets/ambient.webp'

const GalaxyCanvas = lazy(() => import('../../visualizers/galaxy/GalaxyCanvas'))

export type Universe = 'Ambiente' | 'Galaxy'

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

export function Stage({ universe, brightness, readLevels, onFailure }: Props) {
  const active = universe === 'Galaxy'
  const [ready, setReady] = useState(false)
  const visible = ready && active
  function fail() {
    setReady(false)
    onFailure()
  }

  useEffect(() => {
    if (active || !ready) return
    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800
    const timer = window.setTimeout(() => setReady(false), delay)
    return () => window.clearTimeout(timer)
  }, [active, ready])

  return (
    <>
      <div className="stage" style={{ opacity: brightness / 100 }} aria-hidden="true">
        <img src={artwork} alt="" fetchPriority="high" />
        {(active || ready) && (
          <div className={visible ? 'scene is-visible' : 'scene'}>
            <SceneBoundary onFailure={fail}>
              <Suspense fallback={null}>
                <GalaxyCanvas readLevels={readLevels} onReady={() => setReady(true)} onFailure={fail} />
              </Suspense>
            </SceneBoundary>
          </div>
        )}
      </div>
      {active && !ready && <div role="status" className="scene-loading">Carregando Galaxy</div>}
    </>
  )
}
