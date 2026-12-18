'use client'

import { useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import Sunburst from '@/components/ui/Sunburst/Sunburst'
import styles from './Credits.module.css'

const NAME = ['Khushal', 'Satani']
const EMAIL = 'khushalsatani007@gmail.com'
const ROLES = ['Designer', 'Developer']

/**
 * The site's credit. The name is set huge as an outline; wherever the mouse goes, a lens
 * fills it in (coffee brown with the lights on, neon once they're off). With no mouse the
 * lens drifts across by itself. Below: the email as a magnetic button (mail it, or copy it).
 */
export default function Credits() {
  const root = useRef()
  const name = useRef()
  const mail = useRef()
  const [copied, setCopied] = useState(false)

  useGSAP(
    () => {
      const el = name.current
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const lens = { x: 0.2, y: 0.5 }
      const apply = () => {
        el.style.setProperty('--lx', `${(lens.x * 100).toFixed(2)}%`)
        el.style.setProperty('--ly', `${(lens.y * 100).toFixed(2)}%`)
      }
      apply()
      const toX = gsap.quickTo(lens, 'x', { duration: 0.9, ease: 'power3', onUpdate: apply })
      const toY = gsap.quickTo(lens, 'y', { duration: 0.9, ease: 'power3', onUpdate: apply })

      // drifting by itself when nobody's pointing
      let mouse = false
      const drift = (t) => {
        if (mouse || reduce) return
        toX(0.5 + Math.sin(t * 0.45) * 0.42)
        toY(0.5 + Math.sin(t * 0.9 + 1) * 0.35)
      }
      gsap.ticker.add(drift)

      const move = (e) => {
        if (e.pointerType !== 'mouse') return
        mouse = true
        const r = el.getBoundingClientRect()
        toX((e.clientX - r.left) / r.width)
        toY((e.clientY - r.top) / r.height)
        // the email button leans toward the cursor
        const b = mail.current.getBoundingClientRect()
        const dx = e.clientX - (b.left + b.width / 2)
        const dy = e.clientY - (b.top + b.height / 2)
        const near = Math.hypot(dx, dy) < 220
        gsap.to(mail.current, {
          x: near ? dx * 0.22 : 0,
          y: near ? dy * 0.3 : 0,
          duration: 0.6,
          ease: 'power3',
          overwrite: 'auto',
        })
      }
      const leave = () => {
        mouse = false
        gsap.to(mail.current, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' })
      }
      const sec = root.current
      sec.addEventListener('pointermove', move)
      sec.addEventListener('pointerleave', leave)

      if (!reduce) {
        gsap.from(sec.querySelectorAll('[data-letter]'), {
          yPercent: 110,
          rotate: 6,
          duration: 1.2,
          ease: 'expo.out',
          stagger: 0.03,
          scrollTrigger: { trigger: sec, start: 'top 70%' },
        })
      }

      // the navbar takes this section's colours
      ScrollTrigger.create({
        trigger: sec,
        start: 'top top+=24',
        onEnter: () => (document.documentElement.dataset.nav = ''),
        onLeaveBack: () => (document.documentElement.dataset.nav = 'inverse'),
      })

      return () => {
        gsap.ticker.remove(drift)
        sec.removeEventListener('pointermove', move)
        sec.removeEventListener('pointerleave', leave)
      }
    },
    { scope: root },
  )

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.location.href = `mailto:${EMAIL}`
    }
  }

  const letters = () =>
    NAME.map((word) => (
      <span key={word} className={styles.word}>
        {[...word].map((ch, i) => (
          <span key={i} className={styles.mask}>
            <span data-letter className={styles.letter}>
              {ch}
            </span>
          </span>
        ))}
      </span>
    ))

  return (
    <section ref={root} className={styles.credits} aria-labelledby="credits-title">
      <div className={styles.top}>
        <p className={styles.kicker}>
          <Sunburst size={14} /> Website designed &amp; developed by
        </p>
        <p className={styles.roles}>
          {ROLES.map((r, i) => (
            <span key={r}>
              <small>0{i + 1}</small> {r}
            </span>
          ))}
        </p>
      </div>

      <h2 id="credits-title" ref={name} className={styles.name} aria-label={NAME.join(' ')}>
        <span className={styles.outline} aria-hidden="true">
          {letters()}
        </span>
        <span className={styles.fill} aria-hidden="true">
          {letters()}
        </span>
      </h2>

      <div className={styles.contact}>
        <a ref={mail} href={`mailto:${EMAIL}`} className={styles.mail}>
          <span className={styles.mailText}>{EMAIL}</span>
          <span className={styles.arrow} aria-hidden="true">
            ↗
          </span>
        </a>
        <button type="button" className={styles.copy} onClick={copy}>
          <span aria-live="polite">{copied ? 'Copied ✓' : 'Copy email'}</span>
        </button>
      </div>
    </section>
  )
}
