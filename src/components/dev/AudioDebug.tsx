import { useEffect, useRef } from 'react'
import type { AudioLevels } from '../../audio/audioTypes'

export default function AudioDebug({ readLevels }: { readLevels: () => AudioLevels }) {
  const label = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = window.setInterval(() => {
      const { bass, mid, high, energy } = readLevels()
      if (label.current) {
        label.current.textContent = `bass ${bass.toFixed(3)}   mid ${mid.toFixed(3)}   high ${high.toFixed(3)}   energy ${energy.toFixed(3)}`
      }
    }, 100)
    return () => window.clearInterval(timer)
  }, [readLevels])

  return <div ref={label} style={{
    position: 'fixed', top: 'calc(var(--edge) + 58px)', left: 'var(--inset)',
    font: '11px/1.6 monospace', color: 'var(--accent)', background: 'var(--glass)',
    padding: '4px 8px', borderRadius: 6, whiteSpace: 'pre-wrap', pointerEvents: 'none',
    maxWidth: 'calc(100% - 2 * var(--inset))',
  }} />
}
