import { useRef, useSyncExternalStore } from 'react'
import type { AudioEngine } from '../../audio/AudioEngine'
import { Icon } from '../ui/Icon'
import './player.css'

const labels = {
  empty: 'Arraste um áudio aqui',
  loading: 'Carregando…',
  ready: 'Pronta para tocar',
  playing: 'Reproduzindo',
  paused: 'Em pausa',
  ended: 'Finalizada',
}

function clock(time: number) {
  return `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`
}

function fill(value: number) {
  return { backgroundSize: `${value * 100}% 4px, 100% 4px` }
}

export function Player({ engine }: { engine: AudioEngine }) {
  const fileInput = useRef<HTMLInputElement>(null)
  const { status, name, time, duration, volume, muted, error } =
    useSyncExternalStore(engine.subscribe, engine.getSnapshot)
  const playing = status === 'playing' || (status === 'loading' && duration > 0)
  const silent = muted || !volume
  const action = name ? 'Trocar áudio' : 'Importar áudio'

  return (
    <footer className="player" aria-label="Player de áudio" data-status={status}>
      {error && (
        <div className="player-error" role="alert">
          {error}
          <button aria-label="Fechar aviso" onClick={() => engine.clearError()}><Icon name="close" /></button>
        </div>
      )}
      <div className="track" role="status">
        <span className="artwork"><Icon name="wave" size={25} /></span>
        <div>
          <strong title={name}>{name || 'Nenhuma faixa'}</strong>
          <span className="track-state">{labels[status]}</span>
        </div>
      </div>
      <div className="transport">
        <button className="play" disabled={!duration} aria-label={playing ? 'Pausar' : 'Reproduzir'}
          onClick={() => playing ? engine.pause() : void engine.play()}>
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <span>{clock(time)}</span>
        <input type="range" min="0" max={duration || 1} step="0.01" value={time}
          className="position" disabled={!duration} aria-label="Progresso da faixa"
          aria-valuetext={`${clock(time)} de ${clock(duration)}`}
          style={fill(duration ? time / duration : 0)}
          onKeyDown={event => {
            if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
            event.preventDefault()
            engine.seek(time + (event.key === 'ArrowRight' ? 5 : -5))
          }}
          onChange={event => engine.seek(event.target.valueAsNumber)} />
        <span>{clock(duration)}</span>
      </div>
      <div className="volume">
        <button aria-label={silent ? 'Ativar som' : 'Silenciar'} onClick={() => engine.toggleMute()}>
          <Icon name={silent ? 'muted' : 'volume'} size={19} />
        </button>
        <input type="range" min="0" max="100" value={muted ? 0 : Math.round(volume * 100)}
          aria-label="Volume" aria-valuetext={`${muted ? 0 : Math.round(volume * 100)}%`}
          style={fill(muted ? 0 : volume)}
          onChange={event => engine.setVolume(event.target.valueAsNumber / 100)} />
      </div>
      <input type="file" ref={fileInput} hidden accept="audio/*,.mp3,.wav,.ogg,.oga,.opus,.m4a,.flac,.aac"
        onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) engine.load(file)
        }} />
      <button className="import" aria-label={action} title={action} onClick={() => fileInput.current?.click()}>
        <Icon name="upload" size={18} /><span>{action}</span>
      </button>
    </footer>
  )
}
