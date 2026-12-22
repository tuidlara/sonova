import { useEffect, useState } from 'react'

export function useAudioDrop(onFile: (file: File) => void) {
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    function over(event: DragEvent) {
      if (!event.dataTransfer?.types.includes('Files')) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
      setDragging(true)
    }

    function leave(event: DragEvent) {
      if (!event.relatedTarget) setDragging(false)
    }

    function drop(event: DragEvent) {
      setDragging(false)
      if (!event.dataTransfer?.types.includes('Files')) return
      event.preventDefault()
      const file = event.dataTransfer.files[0]
      if (file) onFile(file)
    }

    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', over)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  }, [onFile])

  return dragging
}
