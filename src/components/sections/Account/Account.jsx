'use client'

import { useRef, useState } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import CursorGlow from '@/components/ui/CursorGlow/CursorGlow'
import styles from './Account.module.css'

const TITLE = 'Account'

/**
 * Account, kept minimal: the title, one line of serif, and sign in / create account.
 * (No accounts backend yet: sending only says accounts are coming.)
 */
export default function Account() {
  const root = useRef()
  const [mode, setMode] = useState('signin')
  const [sent, setSent] = useState(false)

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap
        .timeline({ delay: 0.15 })
        .from(root.current.querySelectorAll('[data-char]'), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.035 })
        .from(root.current.querySelectorAll('[data-rise]'), { y: 24, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.06 }, 0.3)
    },
    { scope: root },
  )

  const submit = (e) => {
    e.preventDefault()
    setSent(true) // TODO: connect accounts once the shop backend exists
  }

  return (
    <section ref={root} className={styles.page} aria-labelledby="account-title">
      <CursorGlow home={[0.3, 0.55]} />
      <h1 id="account-title" className={styles.title} aria-label={TITLE}>
        {[...TITLE].map((ch, k) => (
          <span key={k} className={styles.mask} aria-hidden="true">
            <span data-char className={styles.char}>
              {ch}
            </span>
          </span>
        ))}
      </h1>

      <div className={styles.grid}>
        <p data-rise className={styles.lead}>
          Reorder in a tap, track your deliveries, and taste new flavours first.
        </p>

        <div className={styles.panel}>
          <div data-rise className={styles.tabs} role="tablist">
            {[
              ['signin', 'Sign in'],
              ['create', 'Create account'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={mode === key}
                className={styles.tab}
                onClick={() => {
                  setMode(key)
                  setSent(false)
                }}
              >
                {label}
              </button>
            ))}
            <span className={styles.tabLine} data-at={mode} aria-hidden="true" />
          </div>

          {sent ? (
            <p className={styles.thanks} role="status">
              Accounts open soon. We’ll let you know the moment yours is ready.
            </p>
          ) : (
            <form key={mode} className={styles.form} onSubmit={submit}>
              {mode === 'create' && (
                <label className={styles.field}>
                  <span className="visually-hidden">Name</span>
                  <input name="name" required autoComplete="name" placeholder="NAME" />
                </label>
              )}
              <label className={styles.field}>
                <span className="visually-hidden">Email</span>
                <input name="email" type="email" required autoComplete="email" placeholder="EMAIL" />
              </label>
              <label className={styles.field}>
                <span className="visually-hidden">Password</span>
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
                  placeholder="PASSWORD"
                />
              </label>
              <div className={styles.actions}>
                <button type="submit" className={styles.submit}>
                  {mode === 'create' ? 'Create account' : 'Sign in'}
                </button>
                {mode === 'signin' && (
                  <button type="button" className={styles.link} onClick={() => setMode('create')}>
                    New here? Create an account
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
