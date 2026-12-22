import type { Universe } from '../../settings/schema'
import { SettingsPanel, type PanelProps } from '../controls/SettingsPanel'
import logo from '../../assets/symbol.svg'
import { Fullscreen } from '../controls/Fullscreen'
import { Icon } from '../ui/Icon'
import './header.css'

type HeaderProps = PanelProps & {
  onSelect: (value: Universe) => void
}

export function Header({ universe, onSelect, ...panel }: HeaderProps) {
  return (
    <header>
      <h1><img src={logo} alt="" />SONOVA</h1>
      <button className="universe" popoverTarget="universes" aria-label={`Universos: ${universe}`}>
        <Icon name="orbit" size={20} />
        <span>{universe}</span>
        <Icon name="chevron" size={15} />
      </button>
      <section popover="auto" id="universes" aria-label="Universos">
        <h2>Universos</h2>
        {(['Ambiente', 'Galaxy', 'Fluid', 'Tunnel', 'Pulse'] as const).map(name => (
          <button key={name} className="universe-option" aria-pressed={name === universe}
            popoverTarget="universes" popoverTargetAction="hide" onClick={() => onSelect(name)}>
            {name}{name === universe && <Icon name="check" size={17} />}
          </button>
        ))}
      </section>
      <nav aria-label="Exibição">
        <button className="icon-button" aria-label="Ajustes" title="Ajustes" popoverTarget="settings">
          <Icon name="settings" size={23} />
        </button>
        <SettingsPanel universe={universe} {...panel} />
        <Fullscreen />
      </nav>
    </header>
  )
}
