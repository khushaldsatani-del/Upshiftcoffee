'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { SEQUENCE } from '@/data/productPage'
import styles from './ProductView.module.css'

const SMALL = 0.42 // the pictures either side of the middle one, as a fraction of its size

/**
 * Three lines and three pictures on a dark roast background. The section is several
 * screens tall and its contents stay put while you scroll through it.
 *
 * The pictures form a diagonal chain, corners touching: the one in the middle is big; the
 * next waits small at its bottom-left corner, the last one small at its top-right. Scrolling
 * slides the chain along (scrubbed, so it follows the scroll smoothly both ways): the next
 * picture rises and grows into the middle while the current one shrinks away to the top-
 * right, the bean staying in view up there. Each picture settles for a moment in the middle,
 * and its line lights up. Lights off: a dark gallery: only the middle picture is lit, with
 * a glow behind it; the others sink into dim black and white.
 */
export default function Sequence() {
  const root = useRef()
  const stage = useRef()
  const [active, setActive] = useState(0)

  useGSAP(
    () => {
      const frames = gsap.utils.toArray('[data-frame]', root.current)
      const last = frames.length - 1
      let box = null

      // the middle picture's place, from the reference
      const measure = () => {
        const W = stage.current.clientWidth
        const H = stage.current.clientHeight
        box =
          W < 768
            ? { x: 0.04 * W, y: 0.34 * H, w: 0.92 * W, h: 0.66 * H }
            : { x: 0.3375 * W, y: 0.152 * H, w: 0.4075 * W, h: 0.848 * H }
        frames.forEach((f) => gsap.set(f, { width: box.w, height: box.h, transformOrigin: '0 0' }))
      }
      // where a picture sits `k` places along the chain (0 = middle, 1 = next, -1 = previous)
      const rect = (k) => {
        let r = { ...box }
        for (let s = 1; s <= Math.abs(k); s++) {
          const w = box.w * SMALL ** s
          const h = box.h * SMALL ** s
          r = k > 0 ? { x: r.x - w, y: r.y + r.h, w, h } : { x: r.x + r.w, y: r.y - h, w, h }
        }
        return r
      }
      const lerp = (a, b, t) => a + (b - a) * t
      // each step eases in and out, so a picture rests a moment in the middle
      const settle = (t) => {
        const i = Math.floor(t)
        const f = t - i
        return i + f * f * (3 - 2 * f)
      }
      const place = (t) => {
        const s = settle(t)
        frames.forEach((el, i) => {
          const k = i - s
          const lo = Math.floor(k)
          const a = rect(lo)
          const b = rect(lo + 1)
          const f = k - lo
          const w = lerp(a.w, b.w, f)
          gsap.set(el, {
            x: lerp(a.x, b.x, f),
            y: lerp(a.y, b.y, f),
            scale: w / box.w,
            '--lit': Math.max(0, 1 - Math.abs(k)),
          })
        })
        setActive(Math.round(s))
      }

      const state = { t: 0 }
      measure()
      place(0)
      gsap.to(state, {
        t: last,
        ease: 'none',
        onUpdate: () => place(state.t),
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.9, // trails the scroll a little, so it glides
          invalidateOnRefresh: true,
          onRefresh: () => {
            measure()
            place(state.t)
          },
        },
      })
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      className={styles.sequence}
      style={{ '--steps': SEQUENCE.length + 0.5 }}
      aria-label="What it does"
    >
      <div ref={stage} className={styles.sequenceStage}>
        <div className={styles.halo} aria-hidden="true" />
        <ul className={styles.lines}>
          {SEQUENCE.map((s, i) => (
            <li key={s.line} data-on={i === active || undefined}>
              {s.line}
            </li>
          ))}
        </ul>
        {SEQUENCE.map((s) => (
          <figure key={s.image} data-frame className={styles.frame} data-bean={s.bean || undefined}>
            <Image
              src={s.image}
              alt={s.alt}
              fill
              sizes="(max-width: 767px) 92vw, 41vw"
              className={styles.frameImg}
            />
          </figure>
        ))}
      </div>
    </section>
  )
}
