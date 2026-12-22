import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { AudioEngine } from '../audio/AudioEngine'
import { Header } from '../components/layout/Header'
import { Stage, type Universe } from '../components/layout/Stage'
import { Player } from '../components/player/Player'
import { useAudioDrop } from '../hooks/useAudioDrop'

const AudioDebug = import.meta.env.DEV && new URLSearchParams(location.search).has('audioDebug')
  ? lazy(() => import('../components/dev/AudioDebug'))
  : null

export function App() {
  const [universe, setUniverse] = useState<Universe>('Ambiente')
  const [sceneError, setSceneError] = useState(false)
  const [brightness, setBrightness] = useState(100)
  const [showPlayer, setShowPlayer] = useState(true)
  const [engine] = useState(() => new AudioEngine())
  useEffect(() => () => engine.dispose(), [engine])

  const dragging = useAudioDrop(useCallback((file: File) => {
    setShowPlayer(true)
    engine.load(file)
  }, [engine]))

  return (
    <>
      <Header universe={universe} onSelect={value => { setSceneError(false); setUniverse(value) }}
        brightness={brightness} onBrightnessChange={setBrightness}
        showPlayer={showPlayer} onShowPlayerChange={setShowPlayer} />
      <main aria-label={universe}>
        <Stage universe={universe} brightness={brightness} readLevels={engine.readLevels}
          onFailure={() => { setUniverse('Ambiente'); setSceneError(true) }} />
        {sceneError && (
          <div className="notice" role="alert">
            Não foi possível abrir este universo. Verifique o suporte a WebGL 2.
            <button onClick={() => setSceneError(false)}>Fechar</button>
          </div>
        )}
        {dragging && <div className="drop-zone">Solte o áudio aqui</div>}
        {AudioDebug && <Suspense fallback={null}><AudioDebug readLevels={engine.readLevels} /></Suspense>}
      </main>
      {showPlayer && <Player engine={engine} />}
    </>
  )
}
