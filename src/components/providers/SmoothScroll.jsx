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
      // syncTouch: on phones the page is scrolled from the same frame loop that draws the
      // 3D can, instead of natively on the browser's own scroll thread. Without it the page
      // moves first and the can catches up a frame or more later, so it trails behind its
      // section (and slips out of its card) while you swipe.
      options={{ autoRaf: false, lerp: 0.085, wheelMultiplier: 0.9, syncTouch: true, syncTouchLerp: 0.1, touchInertiaExponent: 1.7 }}
      onScroll={() => ScrollTrigger.update()}
    >
      {children}
    </ReactLenis>
  )
}
