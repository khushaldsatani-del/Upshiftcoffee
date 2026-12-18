'use client'

import { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { FLAVOURS } from '@/data/flavours'
import { TESTIMONIALS } from '@/data/testimonials'
import ProductCard from '@/components/ui/ProductCard/ProductCard'
import styles from './Testimonials.module.css'

const AUTO = 6 // seconds per story
const N = TESTIMONIALS.length

/**
 * "They can confirm." Full-bleed scenes that glide sideways from one story to the next,
 * on their own every few seconds or when you pick a thumbnail (bottom-right). Bottom-left:
 * the people as a row of names (the current one bright, the next ones waiting to its
 * right), the portrait, the quote and the role, all arriving from the right. Top-right,
 * the card shows the can in that story. It rides up over the pinned slogan above.
 *
 * Lights off: each scene becomes a dark two-tone still in its can's colour.
 */
export default function Testimonials() {
  const root = useRef()
  const track = useRef()
  const names = useRef()
  const story = useRef()
  const [index, setIndex] = useState(0)
  const [near, setNear] = useState(false) // the big photos load once the section is close
  const t = TESTIMONIALS[index]

  // (a CSS background loads as soon as it's on the page, wherever it is: on a slow
  // connection the three scene photos would compete with the page's own scripts)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '150% 0px' })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  // the next story, on a timer (restarted whenever one is picked)
  useEffect(() => {
    const id = setTimeout(() => setIndex((i) => (i + 1) % N), AUTO * 1000)
    return () => clearTimeout(id)
  }, [index])

  // white navbar over the photos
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

  // a change of story: the scenes glide across, the names slide left, the words arrive
  useGSAP(
    () => {
      gsap.to(track.current, { xPercent: (-100 / N) * index, duration: 1.4, ease: 'power3.inOut' })
      const col = names.current.firstChild?.offsetWidth || 0
      gsap.to(names.current, { x: -col * index, duration: 1.1, ease: 'power3.inOut' })
      const parts = story.current.querySelectorAll('[data-in]')
      gsap.fromTo(
        parts,
        { x: 90, opacity: 0 },
        { x: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.018, delay: 0.25 },
      )
    },
    { dependencies: [index], scope: root },
  )

  return (
    <section ref={root} className={styles.section} aria-labelledby="confirm-title" aria-roledescription="carousel">
      {/* the scenes, side by side; the track slides to the current one */}
      <div className={styles.viewport} aria-hidden="true">
        <div ref={track} className={styles.track} style={{ width: `${N * 100}%` }}>
          {TESTIMONIALS.map((s) => (
            <div key={s.name} className={styles.slide} style={{ '--img': near ? `url(${s.image})` : 'none', '--tone': s.tone }}>
              <div className={styles.zoom}>
                <div className={styles.photo} />
                {/* lights off: the photo becomes a dark duotone in its can's colour */}
                <div className={styles.tone} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className={styles.shade} aria-hidden="true" />

      <h2 id="confirm-title" className={styles.title}>
        They can confirm.
      </h2>
      <ProductCard flavour={FLAVOURS[t.flavour]} className={styles.card} />

      <div className={styles.people}>
        <ol ref={names} className={styles.names}>
          {TESTIMONIALS.map((s, i) => (
            <li
              key={s.name}
              className={styles.name}
              data-state={i < index ? 'past' : i === index ? 'now' : 'next'}
            >
              <span className={styles.num}>{String(N - i).padStart(2, '0')}</span>
              {s.name}
            </li>
          ))}
        </ol>

        <div ref={story} key={index} className={styles.story} aria-live="polite">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-in className={styles.portrait} src={t.mini} alt={`${t.name} with Upshift`} loading="lazy" />
          <blockquote className={styles.quote}>
            {t.quote.split(' ').map((w, i) => (
              <span key={i} data-in className={styles.word}>
                {w}{' '}
              </span>
            ))}
          </blockquote>
          <p data-in className={styles.role}>
            {t.role}
          </p>
        </div>
      </div>

      <div className={styles.thumbs} role="tablist" aria-label="Stories">
        {TESTIMONIALS.map((s, i) => (
          <button
            key={s.name}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`${s.name}'s story`}
            className={styles.thumb}
            onClick={() => setIndex(i)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.mini} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </section>
  )
}
