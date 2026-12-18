'use client'

import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import styles from './CursorGlow.module.css'

/**
 * Lights off only: a soft warm light that drifts after the mouse across its section (the
 * parent must be `position: relative`). With no mouse it rests at `home` (fractions).
 */
export default function CursorGlow({ color = '#ff8a3c', size = '42vw', home = [0.25, 0.3] }) {
  const ref = useRef()
  const [hx, hy] = home

  useEffect(() => {
    const el = ref.current
    const parent = el.parentElement
    const pos = { x: hx, y: hy }
    const apply = () => {
      el.style.setProperty('--gx', `${(pos.x * 100).toFixed(2)}%`)
      el.style.setProperty('--gy', `${(pos.y * 100).toFixed(2)}%`)
    }
    apply()
    const toX = gsap.quickTo(pos, 'x', { duration: 1.4, ease: 'power3', onUpdate: apply })
    const toY = gsap.quickTo(pos, 'y', { duration: 1.4, ease: 'power3', onUpdate: apply })
    const move = (e) => {
      if (e.pointerType !== 'mouse') return
      const r = parent.getBoundingClientRect()
      toX((e.clientX - r.left) / r.width)
      toY((e.clientY - r.top) / r.height)
    }
    const rest = () => {
      toX(hx)
      toY(hy)
    }
    parent.addEventListener('pointermove', move)
    parent.addEventListener('pointerleave', rest)
    return () => {
      parent.removeEventListener('pointermove', move)
      parent.removeEventListener('pointerleave', rest)
    }
  }, [hx, hy])

  return <div ref={ref} className={styles.glow} style={{ '--glow': color, '--size': size }} aria-hidden="true" />
}
