import { useLanguage } from '../../i18n/useLanguage'
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { official, type PresetUniverse } from '../../settings/official'
import { nameLimit, type CustomPreset, type Preset, type PresetAction } from '../../settings/presets'
import type { VisualStore } from '../../settings/store'
import { Icon } from '../ui/Icon'
import './presets.css'

type Props = { settings: VisualStore; universe: PresetUniverse }
type PresetResult = ReturnType<VisualStore['presets']['manage']>
type Form = { type: 'create' } | { type: 'rename' | 'update' | 'delete'; item: CustomPreset }
type Editor = Form | { type: 'menu'; item: CustomPreset }

export function PresetStatus({ settings, universe }: Props) {
  const { t } = useLanguage()
  const { presets, subscribe } = settings
  const current = useSyncExternalStore(subscribe, () => presets.selected(universe))
  const modified = useSyncExternalStore(subscribe, () => presets.modified(universe))
  return (
    <div className="preset-status" role="status">
      <b title={current.name}>{current.name}</b>{modified && <em>{t.modified}</em>}
    </div>
  )
}

function PresetButton({ item, active, apply }: {
  item: Preset; active: boolean; apply: () => void
}) {
  const s = item.snapshot
  const palette = {
    '--first': s.primary, '--second': s.secondary, '--third': s.accent, '--base': s.background,
  } as CSSProperties
  return (
    <button className="preset-choice" aria-pressed={active} title={item.name} onClick={apply}>
      <i aria-hidden="true" style={palette} />
      <b>{item.name}</b>
      {active && <Icon name="check" size={15} />}
    </button>
  )
}

function EditorForm({ editor, cancel, submit }: {
  editor: Form
  cancel: () => void
  submit: (action: PresetAction) => PresetResult
}) {
  const { t } = useLanguage()
  const { type } = editor
  const [name, setName] = useState(type === 'rename' ? editor.item.name : '')
  const [error, setError] = useState<PresetResult>(null)
  const form = useRef<HTMLFormElement>(null)
  const naming = type === 'create' || type === 'rename'
  const action = t[type]

  useEffect(() => {
    const input = form.current?.querySelector('input')
    input?.focus()
    input?.select()
    if (!input) form.current?.querySelector('button')?.focus()
    form.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  return (
    <form ref={form} className="preset-form" onSubmit={event => {
      event.preventDefault()
      const problem = type === 'create' ? submit({ type, name })
        : type === 'rename' ? submit({ type, name, id: editor.item.id })
        : submit({ type, id: editor.item.id })
      if (problem) {
        setError(problem)
        form.current?.querySelector('input')?.focus()
      }
    }}>
      {naming ? (
        <label>{t.presetName}
          <input type="text" autoComplete="off" maxLength={nameLimit} value={name}
            aria-invalid={!!error} aria-describedby={error ? 'preset-error' : undefined}
            onChange={event => { setName(event.target.value); setError(null) }} />
        </label>
      ) : (
        <p id="preset-confirm">{type === 'delete' ? t.confirmDelete(editor.item.name)
          : t.confirmUpdate(editor.item.name)}</p>
      )}
      {error && <p role="alert" id="preset-error">{t[error]}</p>}
      <div>
        <button type="button" aria-describedby={naming ? undefined : 'preset-confirm'} onClick={cancel}>{t.cancel}</button>
        <button type="submit" aria-describedby={naming ? undefined : 'preset-confirm'}
          className={type === 'delete' ? 'danger' : ''}>{action}</button>
      </div>
    </form>
  )
}

export function PresetSection({ settings, universe }: Props) {
  const { t } = useLanguage()
  const { presets, subscribe } = settings
  const current = useSyncExternalStore(subscribe, () => presets.selected(universe))
  const items = useSyncExternalStore(subscribe, presets.items).filter(p => p.universe === universe)
  const failed = useSyncExternalStore(subscribe, presets.storageFailed)
  const [editor, setEditor] = useState<Editor | null>(null)
  const section = useRef<HTMLDetailsElement>(null)
  const origin = useRef<HTMLButtonElement | null>(null)
  const save = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const panel = section.current?.closest('[popover]')
    const close = () => { setEditor(null) }
    panel?.addEventListener('beforetoggle', close)
    return () => panel?.removeEventListener('beforetoggle', close)
  }, [])

  function cancel() {
    setEditor(null)
    origin.current?.focus()
  }

  function submit(action: PresetAction) {
    const error = presets.manage(universe, action)
    if (!error) {
      if (action.type === 'delete') origin.current = save.current
      cancel()
    }
    return error
  }

  function choice(item: Preset) {
    return <PresetButton key={item.id} item={item} active={current.id === item.id}
      apply={() => { setEditor(null); presets.apply(universe, item.id) }} />
  }

  return (
    <details open className="presets" ref={section} data-universe={universe}
      onToggle={e => { if (!e.currentTarget.open) setEditor(null) }}
      onKeyDown={e => {
        if (editor && e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          cancel()
        }
      }}>
      <summary><Icon name="presets" size={18} />{t.presets}<Icon name="chevron" size={16} /></summary>
      <div className="preset-tools">
        <strong>{t.official}</strong>
        <button ref={save} aria-expanded={editor?.type === 'create'} onClick={event => {
          origin.current = event.currentTarget
          setEditor(editor?.type === 'create' ? null : { type: 'create' })
        }}><Icon name="plus" size={15} />{t.saveCurrent}</button>
      </div>
      {failed && <p role="alert">{t.storage}</p>}
      {editor?.type === 'create' && <EditorForm editor={editor} cancel={cancel} submit={submit} />}
      <div className="official-presets">{official[universe].map(choice)}</div>
      {!!items.length && <strong>{t.mine}</strong>}
      {items.map(item => {
        const open = editor && 'item' in editor && editor.item === item
        return (
          <div className="custom-preset" key={item.id}>
            {choice(item)}
            <button className="manage" aria-label={t.manage(item.name)} aria-expanded={!!open}
              onClick={event => {
                origin.current = event.currentTarget
                setEditor(open ? null : { type: 'menu', item })
              }}>
              <Icon name="more" size={18} />
            </button>
            {open && (editor.type === 'menu' ? (
              <div className="preset-menu" role="group" aria-label={t.options(item.name)}
                ref={node => { node?.scrollIntoView({ block: 'nearest' }) }}>
                <button onClick={() => setEditor({ type: 'rename', item })}>{t.rename}</button>
                <button onClick={() => setEditor({ type: 'update', item })}>{t.update}</button>
                <button className="danger" onClick={() => setEditor({ type: 'delete', item })}>{t.delete}</button>
              </div>
            ) : <EditorForm editor={editor} submit={submit} cancel={cancel} />)}
          </div>
        )
      })}
    </details>
  )
}
