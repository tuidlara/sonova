import { Icon } from '../ui/Icon'
import './player.css'

export function Player() {
  return (
    <footer className="player" aria-label="Player de áudio" aria-describedby="player-status">
      <div className="track">
        <span className="artwork"><Icon name="wave" size={25} /></span>
        <div>
          <strong>Nenhuma faixa</strong>
          <span id="player-status">Player em breve</span>
        </div>
      </div>
      <div className="transport">
        <button className="play" disabled aria-label="Reproduzir"><Icon name="play" /></button>
        <span>0:00</span>
        <progress value="0" aria-label="Progresso da faixa" />
        <span>0:00</span>
      </div>
      <button className="import" disabled>
        <Icon name="upload" size={18} />Importar áudio
      </button>
    </footer>
  )
}
