'use client'

import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { FLAVOURS } from '@/data/flavours'
import ProductCard from '@/components/ui/ProductCard/ProductCard'
import styles from './Slogan.module.css'

const LINES = ['Best', 'F*cking', 'Coffee']

/**
 * The loud line, as plain type (the letters themselves don't animate). When its top
 * reaches the top of the screen it stays put and the stories slide over it, while it eases
 * back and dims.
 */
export default function Slogan() {
  const root = useRef()
  const inner = useRef()

  useGSAP(
    () => {
      // stay put while the stories slide over
      const next = root.current.nextElementSibling
      if (!next) return
      ScrollTrigger.create({ trigger: root.current, start: 'top top', endTrigger: next, end: 'top top', pin: true, pinSpacing: false })
      gsap.to(inner.current, {
        scale: 0.94,
        opacity: 0.45,
        ease: 'none',
        transformOrigin: '0% 0%',
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true },
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} className={styles.section} aria-labelledby="slogan-title">
      <div ref={inner} className={styles.inner}>
        <h2 id="slogan-title" className={styles.title}>
          {LINES.map((line) => (
            <span key={line} className={styles.line}>
              {line}
            </span>
          ))}
        </h2>
      </div>
      <ProductCard flavour={FLAVOURS[0]} className={styles.card} />
    </section>
  )
}
