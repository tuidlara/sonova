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

function SceneLayer({ universe, name, readLevels, takeImpact, settings, onFailure }: Props & { name: Universe }) {
  const { t } = useLanguage()
  const Scene = scenes[name]
  const active = universe === name
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(false)

  // WebGL callbacks may arrive after another scene has been selected.
  // Keep their results local to this keyed layer.
  useEffect(() => {
    if (active && failed) onFailure()
  }, [active, failed, onFailure])

  useEffect(() => {
    if (ready || !active) return
    const timer = window.setTimeout(() => setLoading(true), 300)
    return () => window.clearTimeout(timer)
  }, [active, ready])

  const fail = () => setFailed(true)
  return (
    <>
      <div aria-hidden="true" className={ready && active ? 'scene is-visible' : 'scene'}>
        <SceneBoundary onFailure={fail}>
          <Suspense fallback={null}>
            <Scene settings={settings} readLevels={readLevels} takeImpact={active ? takeImpact : noImpact}
              onReady={() => setReady(true)} onFailure={fail} />
          </Suspense>
        </SceneBoundary>
      </div>
      {active && loading && !ready && <div role="status" className="scene-loading">{t.scene(name)}</div>}
    </>
  )
}

function SceneSwitch(props: Props) {
  const { universe } = props
  const [mounted, setMounted] = useState(universe)

  // Coalesce rapid selections during fade-out. Only mount the latest
  // destination, then let its first rendered frame trigger the fade-in.
  useEffect(() => {
    if (mounted === universe) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => setMounted(universe), reduced ? 80 : 220)
    return () => window.clearTimeout(timer)
  }, [mounted, universe])

  return <SceneLayer key={mounted} name={mounted} {...props} />
}

function Artwork({ settings }: Pick<Props, 'settings'>) {
  const brightness = useSyncExternalStore(settings.subscribe, () => settings.read('Ambiente').brightness)
  return <img src={artwork} alt="" fetchPriority="high" style={{ filter: brightness === 100 ? 'none' : `brightness(${brightness}%)` }} />
}

export function Stage({ staticOnly, ...props }: Props & { staticOnly: boolean }) {
  return (
    <div className="stage">
      {staticOnly ? <Artwork settings={props.settings} /> : <SceneSwitch {...props} />}
    </div>
  )
}
