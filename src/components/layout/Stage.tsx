import { useLanguage } from '../../i18n/useLanguage'
import { Component, lazy, Suspense, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { TakeImpact } from '../../audio/BassOnsets'
import type { AudioLevels } from '../../audio/audioTypes'
import type { Universe } from '../../settings/schema'
import type { VisualStore } from '../../settings/store'
import artwork from '../../assets/ambient.webp'

const scenes = {
  Ambiente: lazy(() => import('../../visualizers/ambient/AmbientCanvas')),
  Galaxy: lazy(() => import('../../visualizers/galaxy/GalaxyCanvas')),
  Fluid: lazy(() => import('../../visualizers/fluid/FluidCanvas')),
  Tunnel: lazy(() => import('../../visualizers/tunnel/TunnelCanvas')),
  Pulse: lazy(() => import('../../visualizers/pulse/PulseCanvas')),
}

type Props = {
  universe: Universe
  settings: VisualStore
  readLevels: () => AudioLevels
  takeImpact: TakeImpact
  onFailure: () => void
}

class SceneBoundary extends Component<{ children: ReactNode; onFailure: () => void }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFailure() }
  render() { return this.state.failed ? null : this.props.children }
}

const noImpact = () => undefined

function SceneLayer({ universe, name, readLevels, takeImpact, settings, onFailure }: Props & { name: keyof typeof scenes }) {
  const { t } = useLanguage()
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
              <Scene settings={settings} readLevels={readLevels} takeImpact={active ? takeImpact : noImpact}
                onReady={() => setReady(true)} onFailure={fail} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}
      {active && !ready && name !== 'Ambiente' && <div role="status" className="scene-loading">{t.scene(name)}</div>}
    </>
  )
}

function Artwork({ settings }: Pick<Props, 'settings'>) {
  const brightness = useSyncExternalStore(settings.subscribe, () => settings.read('Ambiente').brightness)
  return <img src={artwork} alt="" fetchPriority="high" style={{ filter: brightness === 100 ? 'none' : `brightness(${brightness}%)` }} />
}

export function Stage({ staticOnly, ...props }: Props & { staticOnly: boolean }) {
  return (
    <div className="stage">
      <Artwork settings={props.settings} />
      {!staticOnly && <SceneLayer name="Ambiente" {...props} />}
      <SceneLayer name="Galaxy" {...props} />
      <SceneLayer name="Fluid" {...props} />
      <SceneLayer name="Tunnel" {...props} />
      <SceneLayer name="Pulse" {...props} />
    </div>
  )
}
