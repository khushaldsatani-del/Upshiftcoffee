'use client'

import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import CursorGlow from '@/components/ui/CursorGlow/CursorGlow'
import styles from './PolicyPage.module.css'

/**
 * A plain text page (delivery and returns, and the like): the title in one huge line, its
 * letters rising in, then the text in serif.
 */
export default function PolicyPage({ title, body, children }) {
  const root = useRef()

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap
        .timeline({ delay: 0.15 })
        .from(root.current.querySelectorAll('[data-char]'), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.022 })
        .from(root.current.querySelectorAll('[data-rise]'), { y: 24, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.1 }, 0.35)
    },
    { scope: root },
  )

  return (
    <section ref={root} className={styles.page} aria-labelledby="policy-title">
      <CursorGlow />
      <h1 id="policy-title" className={styles.title} aria-label={title}>
        {title.split(' ').map((word, w) => (
          <span key={w} className={styles.word} aria-hidden="true">
            {[...word].map((ch, k) => (
              <span key={k} data-char className={styles.char}>
                {ch}
              </span>
            ))}
          </span>
        ))}
      </h1>
      <div className={styles.body}>
        {body.map((p, i) => (
          <p key={i} data-rise>
            {p}
          </p>
        ))}
        {children && <div data-rise>{children}</div>}
      </div>
    </section>
  )
}
