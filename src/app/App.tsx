import { useState } from 'react'
import { Header } from '../components/layout/Header'
import { Stage } from '../components/layout/Stage'
import { Player } from '../components/player/Player'

export function App() {
  const [brightness, setBrightness] = useState(100)
  const [showPlayer, setShowPlayer] = useState(true)

  return (
    <>
      <Header brightness={brightness} onBrightnessChange={setBrightness}
        showPlayer={showPlayer} onShowPlayerChange={setShowPlayer} />
      <main aria-label="Ambiente visual">
        <Stage brightness={brightness} />
      </main>
      {showPlayer && <Player />}
    </>
  )
}
