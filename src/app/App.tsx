import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { AudioEngine } from '../audio/AudioEngine'
import { Header } from '../components/layout/Header'
import { Stage } from '../components/layout/Stage'
import { Player } from '../components/player/Player'
import { useAudioDrop } from '../hooks/useAudioDrop'

const AudioDebug = import.meta.env.DEV && new URLSearchParams(location.search).has('audioDebug')
  ? lazy(() => import('../components/dev/AudioDebug'))
  : null

export function App() {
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
      <Header brightness={brightness} onBrightnessChange={setBrightness}
        showPlayer={showPlayer} onShowPlayerChange={setShowPlayer} />
      <main aria-label="Ambiente visual">
        <Stage brightness={brightness} />
        {dragging && <div className="drop-zone">Solte o áudio aqui</div>}
        {AudioDebug && <Suspense fallback={null}><AudioDebug readLevels={engine.readLevels} /></Suspense>}
      </main>
      {showPlayer && <Player engine={engine} />}
    </>
  )
}
