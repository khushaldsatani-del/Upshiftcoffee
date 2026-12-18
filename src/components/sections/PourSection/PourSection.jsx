'use client'

import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { useTheme } from '@/store/useTheme'
import FlowImage from './FlowImage'
import { INGREDIENTS } from '@/data/ingredients'
import styles from './PourSection.module.css'


/**
 * "Functional ingredients": the Original Black pour photo, alive. The coffee keeps
 * running from the can into the glass, the surface churns where it lands, and the
 * stream sways away from the cursor (see FlowImage). Headline top-left, ingredients
 * bottom-right, like the reference.
 */
export default function PourSection() {
  const root = useRef()
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setInView(true), { threshold: 0.3 })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  // In here the mouse becomes a dot with a little note: "Click — lights off / on". A click
  // anywhere in the section (except its links) flips the lights.
  const tip = useRef()
  const dark = useTheme((s) => s.dark)
  const toggle = useTheme((s) => s.toggle)
  useGSAP(
    () => {
      const el = root.current
      const t = tip.current
      gsap.set(t, { xPercent: 0, yPercent: 0, scale: 0, autoAlpha: 0 })
      const x = gsap.quickTo(t, 'x', { duration: 0.35, ease: 'power3' })
      const y = gsap.quickTo(t, 'y', { duration: 0.35, ease: 'power3' })
      let shown = false
      const show = (on) => {
        if (on === shown) return
        shown = on
        el.dataset.tip = on ? 'on' : ''
        gsap.to(t, { scale: on ? 1 : 0.6, autoAlpha: on ? 1 : 0, duration: on ? 0.45 : 0.25, ease: on ? 'back.out(2)' : 'power2.in', overwrite: 'auto' })
      }
      const move = (e) => {
        if (e.pointerType !== 'mouse') return
        if (!shown) gsap.set(t, { x: e.clientX, y: e.clientY })
        x(e.clientX)
        y(e.clientY)
        show(!e.target.closest('a, button'))
      }
      const leave = () => show(false)
      const click = (e) => {
        if (e.pointerType !== 'mouse' || e.target.closest('a, button')) return
        toggle()
        gsap.fromTo(t.querySelector('[data-pulse]'), { scale: 0.6, opacity: 0.9 }, { scale: 3, opacity: 0, duration: 0.7, ease: 'expo.out' })
      }
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', leave)
      el.addEventListener('click', click)
      return () => {
        el.removeEventListener('pointermove', move)
        el.removeEventListener('pointerleave', leave)
        el.removeEventListener('click', click)
      }
    },
    { scope: root, dependencies: [toggle] },
  )

  // white navbar while this dark section is under it
  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top+=24',
        end: 'bottom top+=24',
        onToggle: (self) => {
          document.documentElement.dataset.nav = self.isActive ? 'inverse' : ''
        },
      })
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      id="ingredients"
      className={styles.section}
      data-in={inView || undefined}
      aria-labelledby="ingredients-title"
    >
      <FlowImage
        className={styles.photo}
        src="/images/pour/original-black-pour.webp"
        flow="/images/pour/original-black-pour-flow.png"
        clean="/images/pour/original-black-pour-clean.webp"
        focus={[0.36, 0.5]}
        alt="Upshift Original Black poured from the can over ice"
      />

      <div className={styles.head}>
        <h2 id="ingredients-title" className={styles.title}>
          Functional
          <br />
          ingredients.
          <br />
          Real performance.
        </h2>
        <a href="/teams" className={styles.cta}>
          Get in touch
        </a>
      </div>

      <div ref={tip} className={styles.tip} aria-hidden="true">
        <span className={styles.dot}>
          <span data-pulse className={styles.pulse} />
        </span>
        <span className={styles.note}>
          <span className={styles.bulb} data-lit={dark || undefined} />
          Click — lights {dark ? 'on' : 'off'}
        </span>
      </div>

      <ul className={styles.list}>
        {INGREDIENTS.map((item, i) => (
          <li key={item.name} className={styles.item} style={{ '--i': i }}>
            <h3 className={styles.name}>{item.name}</h3>
            <p className={styles.text}>{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
