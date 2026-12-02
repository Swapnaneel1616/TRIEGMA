import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { getPaletteWidth, setPaletteWidth } from '@/lib/storage/workspaces'

const MIN = 220
const MAX = 480

export function usePaletteResize() {
  const [width, setWidth] = useState(() => getPaletteWidth(300))
  const dragging = useRef(false)

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return
      const next = Math.min(MAX, Math.max(MIN, e.clientX))
      setWidth(next)
    }
    const onUp = () => {
      if (!dragging.current) return
      dragging.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      setWidth((w) => {
        setPaletteWidth(w)
        return w
      })
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  const startResize = useCallback((e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    dragging.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }, [])

  return { width, startResize, setWidth }
}
