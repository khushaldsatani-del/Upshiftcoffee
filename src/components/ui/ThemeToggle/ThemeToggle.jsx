'use client'

import { useEffect, useRef } from 'react'
import { THEME_KEY, useTheme } from '@/store/useTheme'
import styles from './ThemeToggle.module.css'

/**
 * Navbar switch for "lights off" mode: a pill with a bulb. The choice is remembered (the
 * layout applies it before the page paints, so a refresh never flashes the other mode).
 */
export default function ThemeToggle({ className = '' }) {
  const dark = useTheme((s) => s.dark)
  const toggle = useTheme((s) => s.toggle)
  const restored = useRef(false)

  useEffect(() => {
    // first run: bring back the saved choice (instantly, no power-on flicker)
    if (!restored.current) {
      restored.current = true
      let saved = null
      try {
        saved = localStorage.getItem(THEME_KEY)
      } catch {}
      if (saved === 'dark' && !dark) {
        useTheme.setState({ dark: true, switchedAt: -1e9 })
        return
      }
    }
    const root = document.documentElement
    root.dataset.theme = dark ? 'dark' : 'light'
    root.style.colorScheme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
    } catch {}
  }, [dark])

  return (
    <button
      type="button"
      className={`${styles.toggle} ${className}`}
      aria-pressed={dark}
      aria-label={dark ? 'Turn the lights on' : 'Turn the lights off'}
      onClick={toggle}
    >
      <span className={styles.bulb} aria-hidden="true" />
      <span className={styles.label}>{dark ? 'Lights on' : 'Lights off'}</span>
    </button>
  )
}
