import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Bottom edge of the stacked app chrome.
 * Uses the lowest `[data-app-nav]` so board + Go-inside toolbars both push the hang down.
 */
export function useAppNavAnchor() {
  const location = useLocation()
  const [top, setTop] = useState(56)

  useEffect(() => {
    let frame = 0
    let ros: ResizeObserver[] = []
    let debounce: number | undefined

    const measure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const navs = document.querySelectorAll<HTMLElement>('[data-app-nav]')
        if (!navs.length) {
          setTop(56)
          return
        }
        let bottom = 0
        navs.forEach((nav) => {
          const rect = nav.getBoundingClientRect()
          if (rect.height > 0) bottom = Math.max(bottom, rect.bottom)
        })
        setTop(Math.max(40, Math.round(bottom)))
      })
    }

    const attach = () => {
      ros.forEach((r) => r.disconnect())
      ros = []
      document.querySelectorAll<HTMLElement>('[data-app-nav]').forEach((nav) => {
        const ro = new ResizeObserver(measure)
        ro.observe(nav)
        ros.push(ro)
      })
      measure()
    }

    const scheduleAttach = () => {
      window.clearTimeout(debounce)
      debounce = window.setTimeout(attach, 40)
    }

    attach()
    const t1 = window.setTimeout(attach, 80)
    const t2 = window.setTimeout(attach, 240)

    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)

    const mo = new MutationObserver(scheduleAttach)
    mo.observe(document.body, { childList: true, subtree: true })

    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(debounce)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
      mo.disconnect()
      ros.forEach((r) => r.disconnect())
    }
  }, [location.pathname, location.key])

  return top
}
