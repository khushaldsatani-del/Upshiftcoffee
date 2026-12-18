'use client'

import { useRef, useState } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { TEAMS as T } from '@/data/teams'
import CursorGlow from '@/components/ui/CursorGlow/CursorGlow'
import styles from './Teams.module.css'

const FIELDS = [
  ['first', 'First Name', 'text', 'given-name', 1],
  ['last', 'Last Name', 'text', 'family-name', 1],
  ['company', 'Company Name', 'text', 'organization', 2],
  ['phone', 'Phone Number', 'tel', 'tel', 1],
  ['email', 'Email', 'email', 'email', 1],
]

/**
 * The quote request: a small label left; on the right the title, a line of serif, the
 * contact fields (label inside each row, on a hairline), then "Business type" with two
 * dropdowns, and Send. (No backend yet: sending only thanks the visitor.)
 */
export default function TeamsForm() {
  const root = useRef()
  const [sent, setSent] = useState(false)

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.from(root.current.querySelectorAll('[data-rise]'), {
        y: 24,
        opacity: 0,
        duration: 1,
        ease: 'expo.out',
        stagger: 0.06,
        scrollTrigger: { trigger: root.current, start: 'top 75%' },
      })
    },
    { scope: root },
  )

  const submit = (e) => {
    e.preventDefault()
    setSent(true) // TODO: send to the sales inbox once a form service is chosen
  }

  return (
    <section ref={root} className={styles.formSection} aria-labelledby="quote-title">
      <CursorGlow home={[0.6, 0.2]} />
      <p className={styles.label}>{T.label}</p>
      <div className={styles.formCol}>
        <h2 data-rise id="quote-title" className={styles.formTitle}>
          {T.formTitle}
        </h2>
        <p data-rise className={styles.formLead}>
          {T.formLead}
        </p>
        {sent ? (
          <p className={styles.thanks} role="status">
            Thank you. We’ll be in touch with your quote.
          </p>
        ) : (
          <form className={styles.form} onSubmit={submit}>
            <div className={styles.fields}>
              {FIELDS.map(([name, label, type, auto, span]) => (
                <label
                  key={name}
                  data-rise
                  className={styles.field}
                  style={{ gridColumn: `span ${span}` }}
                >
                  <span>{label}*</span>
                  <input name={name} type={type} required autoComplete={auto} />
                </label>
              ))}
            </div>
            <h3 data-rise className={styles.subTitle}>
              Business
              <br />
              type
            </h3>
            <div className={styles.selects}>
              <Select
                name="workplace"
                label="What type of workplace is this?"
                options={T.workplaces}
              />
              <Select name="size" label="How many people work here?" options={T.sizes} />
            </div>
            <button data-rise type="submit" className={styles.send}>
              Request a quote
            </button>
          </form>
        )}
      </div>
    </section>
  )
}

function Select({ name, label, options }) {
  return (
    <label data-rise className={styles.select}>
      <span className="visually-hidden">{label}</span>
      <select name={name} required defaultValue="">
        <option value="" disabled>
          {label}*
        </option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <svg viewBox="0 0 12 8" aria-hidden="true">
        <path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    </label>
  )
}
