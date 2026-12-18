'use client'

import { useRef, useState } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import Sunburst from '@/components/ui/Sunburst/Sunburst'
import styles from './Newsletter.module.css'

/**
 * "Subscribe and save": a thin band with the sunburst, then the sign-up: a serif title,
 * one line of copy, and a big single-line email field with Submit, on a rule that draws
 * itself in. (No mailing service is connected yet: submitting just thanks the visitor.)
 */
export default function Newsletter({ band = true }) {
  const root = useRef()
  const [sent, setSent] = useState(false)

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 80%' } })
      const mark = root.current.querySelector('[data-mark]')
      if (mark)
        tl.from(
          mark,
          { rotate: -180, scale: 0.3, opacity: 0, duration: 1.2, ease: 'back.out(1.8)' },
          0,
        )
      tl.from(
        root.current.querySelectorAll('[data-rise]'),
        { yPercent: 60, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08 },
        0.15,
      ).from(
        root.current.querySelector('[data-rule]'),
        { scaleX: 0, duration: 1.4, ease: 'expo.inOut' },
        0.25,
      )
    },
    { scope: root },
  )

  const submit = (e) => {
    e.preventDefault()
    setSent(true) // TODO: send to the mailing list once a provider is chosen
  }

  return (
    <section ref={root} className={styles.section} aria-labelledby="news-title">
      {/* (the product pages leave out the band with the sunburst) */}
      {band && (
        <div className={styles.band}>
          <span data-mark className={styles.mark}>
            <Sunburst size={28} />
          </span>
        </div>
      )}
      <div className={styles.panel}>
        <h2 id="news-title" data-rise className={styles.title}>
          Subscribe and save
        </h2>
        <p data-rise className={styles.sub}>
          New flavours, limited releases and restocks
        </p>
        <div className={styles.field}>
          {sent ? (
            <p className={styles.thanks} role="status">
              Thank you, you’re on the list.
            </p>
          ) : (
            <form className={styles.form} onSubmit={submit}>
              <label htmlFor="news-email" className={styles.hidden}>
                Email address
              </label>
              <input
                id="news-email"
                data-rise
                className={styles.input}
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="YOUR EMAIL ADDRESS"
              />
              <button data-rise type="submit" className={styles.submit}>
                Submit
              </button>
            </form>
          )}
          <span data-rule className={styles.rule} aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
