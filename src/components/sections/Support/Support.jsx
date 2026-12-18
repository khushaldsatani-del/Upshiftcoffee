'use client'

import { useRef, useState } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { SOCIALS, SUPPORT_LINE } from '@/data/contact'
import CursorGlow from '@/components/ui/CursorGlow/CursorGlow'
import styles from './Support.module.css'

const TITLE = 'Stay in touch'

/**
 * Support: "Stay in touch" on a near-black to deep red page. A serif line on the left; on
 * the right, the socials and support columns, then the form: three big single-line fields
 * on hairlines, a message box, the T&C tick and Submit. (No form service is connected yet:
 * sending only thanks the visitor.)
 */
export default function Support() {
  const root = useRef()
  const [sent, setSent] = useState(false)

  useGSAP(
    () => {
      // white navbar on the dark page
      const html = document.documentElement
      html.dataset.nav = 'inverse'
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap
          .timeline({ delay: 0.15 })
          .from(root.current.querySelectorAll('[data-char]'), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.025 })
          .from(root.current.querySelectorAll('[data-rise]'), { y: 24, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07 }, 0.3)
          .from(root.current.querySelectorAll('[data-rule]'), { scaleX: 0, duration: 1.3, ease: 'expo.inOut', stagger: 0.08 }, 0.45)
      }
      return () => (html.dataset.nav = '')
    },
    { scope: root },
  )

  const submit = (e) => {
    e.preventDefault()
    setSent(true) // TODO: send to the support inbox once a form service is chosen
  }

  return (
    <section ref={root} className={styles.page} aria-labelledby="support-title">
      <CursorGlow color="#ff3b30" home={[0.7, 0.7]} />
      <h1 id="support-title" className={styles.title} aria-label={TITLE}>
        {TITLE.split(' ').map((word, w) => (
          <span key={w} className={styles.word} aria-hidden="true">
            {[...word].map((ch, k) => (
              <span key={k} data-char className={styles.char}>
                {ch}
              </span>
            ))}
          </span>
        ))}
      </h1>

      <div className={styles.grid}>
        <p data-rise className={styles.lead}>
          New flavours, limited
          <br />
          releases and restocks.
        </p>

        <div className={styles.side}>
          <div className={styles.cols}>
            <div data-rise>
              <h2 className={styles.colTitle}>Socials</h2>
              <ul className={styles.links}>
                {SOCIALS.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} target="_blank" rel="noreferrer">
                      {s.label} <span aria-hidden="true">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div data-rise>
              <h2 className={styles.colTitle}>Support</h2>
              <p className={styles.small}>{SUPPORT_LINE}</p>
            </div>
          </div>

          {sent ? (
            <p className={styles.thanks} role="status">
              Thank you, we’ll be in touch soon.
            </p>
          ) : (
            <form className={styles.form} onSubmit={submit}>
              {[
                ['first', 'First name', 'text', 'given-name'],
                ['last', 'Last name', 'text', 'family-name'],
                ['email', 'Email', 'email', 'email'],
              ].map(([name, label, type, auto]) => (
                <label key={name} className={styles.field}>
                  <span className={styles.hidden}>{label}</span>
                  <input data-rise name={name} type={type} required autoComplete={auto} placeholder={label.toUpperCase()} />
                  <span data-rule className={styles.rule} aria-hidden="true" />
                </label>
              ))}
              <label className={`${styles.field} ${styles.message}`}>
                <span className={styles.hidden}>Message</span>
                <textarea data-rise name="message" required placeholder="Message" rows={4} />
                <span data-rule className={styles.rule} aria-hidden="true" />
              </label>
              <label data-rise className={styles.tick}>
                <input type="checkbox" name="terms" required />
                <span>I accept the T&amp;C</span>
              </label>
              <button data-rise type="submit" className={styles.submit}>
                Submit
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
