'use client'

import { useRef } from 'react'
import Image from 'next/image'
import { gsap, useGSAP } from '@/lib/gsap'
import { PERFORMANCE as P } from '@/data/productPage'
import styles from './ProductView.module.css'

/**
 * "Built for performance": the office pour, full screen and dimmed, sliding up over the
 * product photo. The words rise in and the numbers count up as it arrives; it then stays
 * put while the next section slides over it. Lights off: the room is dark but for a warm
 * torch beam that follows the mouse (resting on the pour), and the numbers glow.
 */
export default function Performance({ id }) {
  const root = useRef()
  const photo = P.photos[id] ?? P.photos['original-black']

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.fromTo(
        root.current.querySelector('[data-bg]'),
        { scale: 1.12 },
        {
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: root.current,
            start: 'top bottom',
            end: 'top top',
            scrub: true,
          },
        },
      )
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: 'top 45%',
          toggleActions: 'play none none reverse',
        },
      })
      tl.from(root.current.querySelectorAll('[data-rise]'), {
        yPercent: 60,
        opacity: 0,
        duration: 1,
        ease: 'expo.out',
        stagger: 0.08,
      })
      root.current.querySelectorAll('[data-count]').forEach((el, i) => {
        const to = Number(el.dataset.count)
        const n = { v: 0 }
        tl.fromTo(
          n,
          { v: 0 },
          {
            v: to,
            duration: 1.4,
            ease: 'power3.out',
            onUpdate: () => (el.textContent = Math.round(n.v)),
          },
          0.3 + i * 0.12,
        )
      })

      // lights off: a torch beam that follows the mouse (it rests on the pour)
      const el = root.current
      const home = { x: photo.torch[0], y: photo.torch[1] }
      const beam = { ...home }
      const apply = () => {
        el.style.setProperty('--mx', `${(beam.x * 100).toFixed(2)}%`)
        el.style.setProperty('--my', `${(beam.y * 100).toFixed(2)}%`)
      }
      apply()
      const toX = gsap.quickTo(beam, 'x', { duration: 1.1, ease: 'power3', onUpdate: apply })
      const toY = gsap.quickTo(beam, 'y', { duration: 1.1, ease: 'power3', onUpdate: apply })
      const move = (e) => {
        if (e.pointerType !== 'mouse') return
        const r = el.getBoundingClientRect()
        toX((e.clientX - r.left) / r.width)
        toY((e.clientY - r.top) / r.height)
      }
      const rest = () => {
        toX(home.x)
        toY(home.y)
      }
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', rest)
      return () => {
        el.removeEventListener('pointermove', move)
        el.removeEventListener('pointerleave', rest)
      }
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      id="details"
      className={styles.performance}
      aria-labelledby="performance-title"
    >
      <div data-bg className={styles.performanceBg}>
        <Image
          src={photo.image}
          alt={photo.alt}
          fill
          sizes="100vw"
          className={styles.cover}
          style={{ objectPosition: photo.position }}
        />
      </div>
      <div className={styles.torch} aria-hidden="true" />
      <div className={styles.performanceText}>
        <p data-rise className={styles.kicker}>
          {P.kicker}
        </p>
        <h2 data-rise id="performance-title" className={styles.performanceTitle}>
          {P.title}
        </h2>
        <p data-rise className={styles.performanceCopy}>
          {P.text}
        </p>
        <dl className={styles.stats}>
          {P.stats.map((s) => (
            <div data-rise key={s.label} className={styles.stat}>
              <dt>{s.label}</dt>
              <dd>
                <span data-count={s.value}>{s.value}</span>
                <small>{s.unit}</small>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
