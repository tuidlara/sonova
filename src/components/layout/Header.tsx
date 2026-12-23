import { useLanguage } from '../../i18n/useLanguage'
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
  const { t } = useLanguage()
  return (
    <header>
      <h1><img src={logo} alt="" />SONOVA</h1>
      <button className="universe" popoverTarget="universes" aria-label={`${t.universes}: ${universe}`}>
        <Icon name="orbit" size={20} />
        <span>{universe}</span>
        <Icon name="chevron" size={15} />
      </button>
      <section popover="auto" id="universes" aria-label={t.universes}>
        <h2>{t.universes}</h2>
        {(['Ambiente', 'Galaxy', 'Fluid', 'Tunnel', 'Pulse'] as const).map(name => (
          <button key={name} className="universe-option" aria-pressed={name === universe}
            popoverTarget="universes" popoverTargetAction="hide" onClick={() => onSelect(name)}>
            {name}{name === universe && <Icon name="check" size={17} />}
          </button>
        ))}
      </section>
      <nav aria-label={t.display}>
        <button className="icon-button" aria-label={t.settings} title={t.settings} popoverTarget="settings">
          <Icon name="settings" size={23} />
        </button>
        <SettingsPanel universe={universe} {...panel} />
        <Fullscreen />
      </nav>
    </header>
  )
}
