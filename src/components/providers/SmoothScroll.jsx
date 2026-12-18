'use client'

import { useEffect, useRef } from 'react'
import { ReactLenis } from 'lenis/react'
import { gsap, ScrollTrigger } from '@/lib/gsap'

/**
 * Lenis smooth scrolling for the whole page, driven by GSAP's ticker so that
 * ScrollTrigger animations stay in sync with the smoothed scroll position.
 */
export default function SmoothScroll({ children }) {
  const lenisRef = useRef(null)

  useEffect(() => {
    const update = (time) => lenisRef.current?.lenis?.raf(time * 1000)
    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)
    return () => gsap.ticker.remove(update)
  }, [])

  return (
    <ReactLenis
      root
      ref={lenisRef}
      options={{ autoRaf: false, lerp: 0.085, wheelMultiplier: 0.9 }}
      onScroll={() => ScrollTrigger.update()}
    >
      {children}
    </ReactLenis>
  )
}
