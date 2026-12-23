import { useLanguage } from '../../i18n/useLanguage'
import { useEffect, useRef } from 'react'
import type { AudioLevels } from '../../audio/audioTypes'

export default function AudioDebug({ readLevels }: { readLevels: () => AudioLevels }) {
  const { t, locale } = useLanguage()
  const label = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const format = new Intl.NumberFormat(locale, { minimumFractionDigits: 3 }).format
    const timer = window.setInterval(() => {
      const { bass, mid, high, energy } = readLevels()
      if (label.current) {
        label.current.textContent = `${t.bass} ${format(bass)}   ${t.mid} ${format(mid)}   ${t.high} ${format(high)}   ${t.energy} ${format(energy)}`
      }
    }, 100)
    return () => window.clearInterval(timer)
  }, [readLevels, t, locale])

  return <div ref={label} style={{
    position: 'fixed', top: 'calc(var(--edge) + 58px)', left: 'var(--inset)',
    font: '11px/1.6 monospace', color: 'var(--accent)', background: 'var(--glass)',
    padding: '4px 8px', borderRadius: 6, whiteSpace: 'pre-wrap', pointerEvents: 'none',
    maxWidth: 'calc(100% - 2 * var(--inset))',
  }} />
}
