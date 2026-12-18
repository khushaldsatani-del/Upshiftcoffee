'use client'

import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { TESTIMONIALS } from '@/data/testimonials'
import { TEAMS as T } from '@/data/teams'
import styles from './Teams.module.css'

const EVERY = 6000 // ms per quote

/**
 * "Already upshifted.": near-black to deep red. The three names in a row (the current one
 * lit), its quote and role below, the portraits bottom-right. It moves on by itself every
 * few seconds; a name or portrait jumps straight to that quote.
 */
export default function TeamsQuotes() {
  const root = useRef()
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const t = TESTIMONIALS[i]

  useEffect(() => {
    if (paused) return
    const id = setTimeout(() => setI((n) => (n + 1) % TESTIMONIALS.length), EVERY)
    return () => clearTimeout(id)
  }, [i, paused])

  // white navbar while this dark section is under it
  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top+=24',
        end: 'bottom top+=24',
        onToggle: (s) => (document.documentElement.dataset.nav = s.isActive ? 'inverse' : ''),
      })
    },
    { scope: root },
  )

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.fromTo(
        root.current.querySelectorAll('[data-qword]'),
        { yPercent: 60, opacity: 0, filter: 'blur(6px)' },
        {
          yPercent: 0,
          opacity: 1,
          filter: 'blur(0px)',
          duration: 0.9,
          ease: 'expo.out',
          stagger: 0.018,
        },
      )
    },
    { dependencies: [i], scope: root },
  )

  return (
    <section
      ref={root}
      className={styles.quotes}
      aria-labelledby="quotes-title"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      <h2 id="quotes-title" className={styles.quotesTitle}>
        {T.quotesTitle}
      </h2>
      <div className={styles.quotesBottom}>
        <ol className={styles.names}>
          {TESTIMONIALS.map((q, k) => (
            <li key={q.name} data-on={k === i || undefined}>
              <button type="button" onClick={() => setI(k)} aria-current={k === i || undefined}>
                <small>{String(k + 1).padStart(2, '0')}</small> {q.name}
              </button>
            </li>
          ))}
        </ol>
        <blockquote className={styles.quote} aria-live="polite">
          <p>
            {t.quote.split(' ').map((w, k) => (
              <span key={`${i}-${k}`} data-qword className={styles.qword}>
                {w}{' '}
              </span>
            ))}
          </p>
          <footer>{t.role}</footer>
        </blockquote>
        <div className={styles.thumbs}>
          {TESTIMONIALS.map((q, k) => (
            <button
              key={q.name}
              type="button"
              data-on={k === i || undefined}
              onClick={() => setI(k)}
              aria-label={`Quote from ${q.name}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={q.mini} alt="" />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
