'use client'

import { useEffect, useState } from 'react'

/**
 * True once the visitor has scrolled (or after `fallback` ms, or straight away if the page
 * opened scrolled). For things below the hero that are heavy to download, like the other
 * flavours' 3D models: someone who only sees the hero never loads them.
 */
export function useFirstScroll(fallback = 8000) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (armed) return
    const arm = () => setArmed(true)
    if (window.scrollY > 0) {
      const t = setTimeout(arm, 0)
      return () => clearTimeout(t)
    }
    window.addEventListener('scroll', arm, { once: true, passive: true })
    const t = setTimeout(arm, fallback)
    return () => {
      window.removeEventListener('scroll', arm)
      clearTimeout(t)
    }
  }, [armed, fallback])
  return armed
}
