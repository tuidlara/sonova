import logo from '../../assets/symbol.svg'
import { Fullscreen } from '../controls/Fullscreen'
import { Icon } from '../ui/Icon'
import './header.css'

type HeaderProps = {
  brightness: number
  onBrightnessChange: (value: number) => void
  showPlayer: boolean
  onShowPlayerChange: (value: boolean) => void
}

export function Header({ brightness, onBrightnessChange, showPlayer, onShowPlayerChange }: HeaderProps) {
  return (
    <header>
      <h1><img src={logo} alt="" />SONOVA</h1>
      <button className="universe" popoverTarget="universes" aria-label="Universos: Ambiente">
        <Icon name="orbit" size={20} />
        <span>Ambiente</span>
        <Icon name="chevron" size={15} />
      </button>
      <section popover="auto" id="universes" aria-label="Universos">
        <h2>Universos</h2>
        <div className="current"><span>Ambiente</span><Icon name="check" size={17} /></div>
        {['Galaxy', 'Fluid', 'Tunnel', 'Pulse'].map(name => (
          <div className="upcoming" key={name}>{name}<small>Em breve</small></div>
        ))}
      </section>
      <nav aria-label="Exibição">
        <button className="icon-button" aria-label="Ajustes" title="Ajustes" popoverTarget="settings">
          <Icon name="settings" size={23} />
        </button>
        <section popover="auto" id="settings" aria-label="Ajustes">
          <h2>Ajustes</h2>
          <label htmlFor="brightness">Brilho do ambiente<output>{brightness}%</output></label>
          <input id="brightness" type="range" min="15" max="100" value={brightness}
            onChange={event => onBrightnessChange(event.target.valueAsNumber)} />
          <label>Mostrar player
            <input type="checkbox" checked={showPlayer}
              onChange={event => onShowPlayerChange(event.target.checked)} />
          </label>
        </section>
        <Fullscreen />
      </nav>
    </header>
  )
}
