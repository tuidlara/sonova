import { useLanguage } from '../../i18n/useLanguage'
import { useEffect, useState } from 'react'
import { Icon } from '../ui/Icon'

export function Fullscreen() {
  const { t } = useLanguage()
  const [active, setActive] = useState(Boolean(document.fullscreenElement))
  const [error, setError] = useState(false)

  useEffect(() => {
    const sync = () => {
      setActive(Boolean(document.fullscreenElement))
      setError(false)
    }
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  if (!document.fullscreenEnabled) return null

  async function toggle() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setError(true)
    }
  }

  const label = active ? t.exitFullscreen : t.fullscreen
  return (
    <>
      <button className="icon-button" title={label} aria-label={label} onClick={toggle}>
        <Icon name={active ? 'shrink' : 'expand'} size={23} />
      </button>
      {error && (
        <div className="notice" role="alert">
          {t.fullscreenError}
          <button onClick={() => setError(false)}>{t.close}</button>
        </div>
      )}
    </>
  )
}
