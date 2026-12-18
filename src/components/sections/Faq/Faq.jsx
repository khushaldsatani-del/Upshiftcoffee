'use client'

import { useRef, useState } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { FAQ } from '@/data/faq'
import CursorGlow from '@/components/ui/CursorGlow/CursorGlow'
import styles from './Faq.module.css'

/**
 * "Some answers." Laid out like the reference: the title and Get in touch top-left, then
 * one row per question, answer in the middle column, a +/− box on the right.
 *  - Scrolling in: the title rises letter by letter, the hairlines draw across, the
 *    questions rise out of their lines and the boxes spin in.
 *  - Hover: the question darkens and leans in, a line fills under the row, and the box
 *    leans toward the cursor (magnetic).
 *  - Open: the row grows smoothly, the answer sweeps in word by word out of a blur, the
 *    + turns into a − and fills dark; opening one closes the other.
 * `page`: on the FAQ page of its own (clear of the navbar, and its title is the page's).
 */
export default function Faq({ page = false }) {
  const root = useRef()
  const [open, setOpen] = useState(-1)

  // entrance
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const st = { trigger: root.current, start: 'top 70%' }
      gsap.from(root.current.querySelectorAll('[data-tchar]'), {
        yPercent: 110,
        duration: 1,
        ease: 'expo.out',
        stagger: 0.025,
        scrollTrigger: st,
      })
      const rows = root.current.querySelectorAll('[data-row]')
      rows.forEach((row, i) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 92%' }, delay: i * 0.04 })
        tl.from(row.querySelector('[data-rule]'), { scaleX: 0, duration: 1.2, ease: 'expo.inOut' })
          .from(row.querySelectorAll('[data-qword]'), { yPercent: 105, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.02 }, 0.15)
          .from(row.querySelector('[data-box]'), { scale: 0.4, rotate: -90, opacity: 0, duration: 0.9, ease: 'back.out(2)' }, 0.2)
      })
    },
    { scope: root },
  )

  // opening / closing (answers grow to their own height, words arrive out of a blur)
  useGSAP(
    () => {
      root.current.querySelectorAll('[data-row]').forEach((row, i) => {
        const panel = row.querySelector('[data-panel]')
        const isOpen = i === open
        gsap.to(panel, { height: isOpen ? 'auto' : 0, duration: isOpen ? 0.8 : 0.55, ease: 'expo.inOut' })
        // the upright bar of the + lies down to make the −
        gsap.to(row.querySelector('[data-bar]'), { rotation: isOpen ? 180 : 90, duration: 0.6, ease: 'expo.inOut' })
        if (isOpen) {
          gsap.fromTo(
            panel.querySelectorAll('[data-aword]'),
            { opacity: 0, x: 24, filter: 'blur(6px)' },
            { opacity: 1, x: 0, filter: 'blur(0px)', duration: 0.7, ease: 'expo.out', stagger: 0.012, delay: 0.15 },
          )
        }
      })
    },
    { dependencies: [open], scope: root },
  )

  // magnetic box
  const lean = (e) => {
    const box = e.currentTarget.querySelector('[data-box]')
    const r = box.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    gsap.to(box, { x: gsap.utils.clamp(-14, 14, dx * 0.08), y: gsap.utils.clamp(-10, 10, dy * 0.2), duration: 0.5, ease: 'power3' })
  }
  const unlean = (e) => gsap.to(e.currentTarget.querySelector('[data-box]'), { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' })

  const title = 'Some answers'
  const Heading = page ? 'h1' : 'h2' // the FAQ page's own title

  return (
    <section ref={root} id="faq" className={`${styles.section} ${page ? styles.page : ''}`} aria-labelledby="faq-title">
      {page && <CursorGlow home={[0.2, 0.15]} />}
      <div className={styles.head}>
        <Heading id="faq-title" className={styles.title} aria-label={title}>
          <span className={styles.mask} aria-hidden="true">
            {[...title].map((ch, i) => (
              <span key={i} data-tchar className={styles.tchar}>
                {ch === ' ' ? ' ' : ch}
              </span>
            ))}
          </span>
        </Heading>
        <a href="/support" className={styles.cta}>
          Get in touch
        </a>
      </div>

      <ul className={styles.list}>
        {FAQ.map((item, i) => {
          const isOpen = i === open
          return (
            <li key={item.q} data-row className={styles.row} data-open={isOpen || undefined} onPointerMove={lean} onPointerLeave={unlean}>
              <button
                type="button"
                className={styles.toggle}
                aria-expanded={isOpen}
                aria-controls={`faq-${i}`}
                onClick={() => setOpen(isOpen ? -1 : i)}
              >
                <span className={styles.q}>
                  {item.q.split(' ').map((w, k) => (
                    <span key={k}>
                      <span className={styles.qmask}>
                        <span data-qword className={styles.qword}>
                          {w}
                        </span>
                      </span>{' '}
                    </span>
                  ))}
                </span>
                <span data-box className={styles.box} aria-hidden="true">
                  <span className={styles.bar} />
                  <span data-bar className={`${styles.bar} ${styles.vbar}`} />
                </span>
              </button>
              <div id={`faq-${i}`} data-panel className={styles.panel} role="region">
                <p className={styles.a}>
                  {item.a.split(' ').map((w, k) => (
                    <span key={k} data-aword className={styles.aword}>
                      {w}{' '}
                    </span>
                  ))}
                </p>
              </div>
              <span data-rule className={styles.rule} aria-hidden="true" />
              <span className={styles.hover} aria-hidden="true" />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
