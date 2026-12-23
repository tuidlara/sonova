import { languages } from '../../i18n/catalog'
import { useLanguage } from '../../i18n/useLanguage'
import { useSyncExternalStore, type CSSProperties } from 'react'
import { schema, type Control, type Group, type Universe, type Value } from '../../settings/schema'
import type { VisualStore } from '../../settings/store'
import { Icon, type IconName } from '../ui/Icon'
import './settings.css'
import { PresetSection, PresetStatus } from './PresetSection'

export type PanelProps = {
  universe: Universe
  settings: VisualStore
  staticOnly: boolean
  showPlayer: boolean
  onShowPlayerChange: (value: boolean) => void
}

const sections: [Group, IconName][] = [
  ['appearance', 'palette'],
  ['audio', 'wave'],
  ['motion', 'motion'],
  ['particles', 'sparks'],
  ['specific', 'layers'],
]

function Field({ name, control, settings, universe, disabled }: Pick<PanelProps, 'settings' | 'universe'> & {
  name: string; control: Control; disabled: boolean
}) {
  const { t, percent } = useLanguage()
  // Only the field being edited needs to render while dragging.
  const value = useSyncExternalStore(settings.subscribe, () => {
    const values: Record<string, Value> = settings.read(universe)
    return values[name]!
  })
  const change = (v: Value) => settings.update(universe, { [name]: v })
  if (control.kind === 'color') {
    const hint = name === 'background' ? ' · ' + t.contrast : ''
    return (
      <label className="swatch" title={String(value).toUpperCase() + hint}>
        <input name={name} type="color" value={String(value)} onChange={e => change(e.target.value)} />
        {t[control.label]}
      </label>
    )
  }
  if (control.kind === 'toggle') {
    return (
      <label className="switch">{t[control.label]}
        <input name={name} type="checkbox" role="switch" checked={Boolean(value)}
          onChange={e => change(e.target.checked)} />
      </label>
    )
  }
  const { min, max } = control
  const fill = (Number(value) - min) / (max - min) * 100
  return (
    <div className="parameter">
      <label htmlFor={name}>{t[control.label]}</label>
      <output htmlFor={name}>{percent(Number(value) / 100)}</output>
      <input name={name} id={name} type="range" min={min} max={max} disabled={disabled}
        aria-valuetext={percent(Number(value) / 100)} value={Number(value)} style={{ '--fill': fill + '%' } as CSSProperties}
        onChange={e => change(e.target.valueAsNumber)} />
    </div>
  )
}

export function SettingsPanel({ universe, settings, staticOnly, showPlayer, onShowPlayerChange }: PanelProps) {
  const { t, locale, changeLanguage } = useLanguage()
  const controls: [string, Control][] = staticOnly
    ? [['brightness', schema.Ambiente.brightness]]
    : Object.entries(schema[universe])
  const changed = useSyncExternalStore(settings.subscribe, () => {
    const values: Record<string, Value> = settings.read(universe)
    if (!staticOnly && settings.presets.selected(universe).kind === 'custom') return true
    return controls.some(([name, control]) => values[name] !== control.initial)
  })
  const automatic = useSyncExternalStore(settings.subscribe, () =>
    settings.read(universe).autoCamera)
  return (
    <section popover="auto" id="settings" aria-label={t.settings}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.currentTarget.hidePopover()
        }
      }}>
      <div className="panel-title">
        <div className="panel-heading">
          <h2>{t.customize}</h2>
          {!staticOnly && <PresetStatus settings={settings} universe={universe} />}
        </div>
        <span><Icon name="orbit" size={15} />{universe}</span>
        <button aria-label={t.closeSettings} popoverTarget="settings" popoverTargetAction="hide">
          <Icon name="close" size={18} />
        </button>
      </div>
      <div className="panel-body" key={universe}>
        <label className="language">
          {t.language}
          <select value={locale} onChange={event => changeLanguage(event.target.value)}>
            {Object.entries(languages).map(([code, name]) => (
              <option key={code} value={code} lang={code}>{name}</option>
            ))}
          </select>
        </label>
        {!staticOnly && <PresetSection settings={settings} universe={universe} />}
        {sections.map(([group, icon]) => {
          const fields = controls.filter(([, c]) => c.group === group)
          if (!fields.length) return null
          return (
            <details key={group} open={group === 'appearance'} onToggle={event => {
              const section = event.currentTarget
              if (section.open && group !== 'appearance') {
                section.scrollIntoView({ block: 'nearest' })
              }
            }}>
              <summary><Icon name={icon} size={18} />{t[group === 'specific' ? universe : group]}
                <Icon name="chevron" size={16} />
              </summary>
              <div className="fields">
                {fields.map(([name, control]) => (
                  <Field key={name} name={name} control={control} universe={universe} settings={settings}
                    disabled={name === 'cameraSpeed' && !automatic} />
                ))}
                {group === 'motion' && <small>{t.reduced}</small>}
              </div>
            </details>
          )
        })}
      </div>
      <div className="panel-actions">
        <label className="switch">{t.showPlayer}
          <input type="checkbox" role="switch" checked={showPlayer}
            onChange={e => onShowPlayerChange(e.target.checked)} />
        </label>
        <button className="restore" disabled={!changed} title={t.restoreHint(universe)}
          onClick={() => staticOnly ? settings.update(universe, { brightness: 100 }) : settings.reset(universe)}>
          <Icon name="restore" size={16} />{t.restore}
        </button>
      </div>
    </section>
  )
}
