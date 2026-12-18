'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'

// WebGL can't render on the server; load the scenes in the browser only.
const PapersScene = dynamic(() => import('./PapersScene'), { ssr: false })
const CanScene = dynamic(() => import('./CanScene'), { ssr: false })

const layer = (zIndex) => ({ position: 'absolute', inset: 0, zIndex, pointerEvents: 'none' })

/** Papers render behind the hero headline (z 0 inside the hero). */
export function HeroBackLayer() {
  return (
    <div style={layer(0)} aria-hidden="true">
      <PapersScene />
    </div>
  )
}

/**
 * The can (and coffee beans): one viewport-sized canvas that stays on screen for the
 * whole hero → product scroll, above both sections, so the can can travel between them.
 */
export function StageCanLayer() {
  // Pause the can's scene while the whole stage is far off screen (the sections below),
  // and resume a full screen before it comes back, so waking it up is never visible.
  const box = useRef()
  const [near, setNear] = useState(true)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '100% 0px 100% 0px' })
    io.observe(box.current)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={box} style={layer(2)} aria-hidden="true">
      <div style={{ position: 'sticky', top: 0, height: '100svh' }}>
        <CanScene frameloop={near ? 'always' : 'never'} />
      </div>
    </div>
  )
}
