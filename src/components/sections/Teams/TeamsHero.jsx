'use client'

import { useRef } from 'react'
import Image from 'next/image'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { TEAMS as T } from '@/data/teams'
import styles from './Teams.module.css'

/** The office drawer of cans, dimmed, with the offer over it: the headline, then the perks. */
export default function TeamsHero() {
  const root = useRef()

  useGSAP(
    () => {
      const html = document.documentElement
      html.dataset.nav = 'inverse' // white navbar over the photo, back to dark after it
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom top+=24',
        onLeave: () => (html.dataset.nav = ''),
        onEnterBack: () => (html.dataset.nav = 'inverse'),
      })
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap
          .timeline({ delay: 0.1 })
          .fromTo(
            root.current.querySelector('[data-bg]'),
            { scale: 1.12 },
            { scale: 1, duration: 2.2, ease: 'expo.out' },
          )
          .from(
            root.current.querySelectorAll('[data-word]'),
            { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.04 },
            0.1,
          )
          .from(
            root.current.querySelectorAll('[data-rise]'),
            { y: 26, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.09 },
            0.45,
          )
      }
      return () => (html.dataset.nav = '')
    },
    { scope: root },
  )

  return (
    <section ref={root} className={styles.hero} aria-labelledby="teams-title">
      <div data-bg className={styles.heroBg}>
        <Image
          src={T.image}
          alt={T.imageAlt}
          fill
          priority
          sizes="100vw"
          className={styles.cover}
        />
      </div>
      <h1 id="teams-title" className={styles.headline} aria-label={T.headline}>
        {T.headline.split(' ').map((w, i) => (
          <span key={i} className={styles.wordMask} aria-hidden="true">
            <span data-word className={styles.word}>
              {w}
            </span>
          </span>
        ))}
      </h1>
      <div className={styles.perksRow}>
        <p data-rise className={styles.perksIntro}>
          {T.perksIntro}
        </p>
        <ul className={styles.perks}>
          {T.perks.map((p) => (
            <li key={p} data-rise>
              {p}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
