'use client'

import { useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { ProductPanel } from '@/components/sections/ProductHero/ProductHero'
import { GUARANTEE, PANEL_EXTRAS } from '@/data/productPage'
import styles from './ProductView.module.css'

/**
 * The product panel, pinned bottom-right for the whole product page (exactly where the
 * shop's opening animation leaves it). Below it, out of sight at first, the Nutrition Facts
 * and Ingredients drawers and the guarantee: they slide up into view as you start scrolling.
 * It leaves when the newsletter sign-up arrives.
 */
export default function ProductDock({ f }) {
  const root = useRef()
  const slider = useRef()
  const extras = useRef()

  useGSAP(
    () => {
      const el = root.current
      // how far the drawers sit below the screen (the slider moves; the dock itself only fades)
      const measure = () =>
        slider.current.style.setProperty('--extras', `${extras.current.offsetHeight}px`)
      measure()
      const ro = new ResizeObserver(measure)
      ro.observe(extras.current)
      gsap.to(slider.current, {
        '--reveal': 1,
        ease: 'power1.inOut',
        scrollTrigger: { start: 0, end: () => window.innerHeight * 0.7, scrub: 0.6 },
      })
      const end = document.querySelector('[data-dock-end]') || document.querySelector('footer')
      if (end)
        ScrollTrigger.create({
          trigger: end,
          start: 'top bottom',
          onEnter: () => gsap.to(el, { autoAlpha: 0, y: 30, duration: 0.4, overwrite: 'auto' }),
          onLeaveBack: () => gsap.to(el, { autoAlpha: 1, y: 0, duration: 0.5, overwrite: 'auto' }),
        })
      return () => ro.disconnect()
    },
    { scope: root },
  )

  return (
    <div ref={root} className={styles.dock} data-state="product">
      <div ref={slider} className={styles.slider}>
        <ProductPanel f={f} product docked />
        <div ref={extras} className={styles.extras}>
          {PANEL_EXTRAS.map((x) => (
            <Drawer key={x.title} title={x.title}>
              {x.text}
            </Drawer>
          ))}
          <p className={styles.guarantee}>
            {GUARANTEE[0]}
            <br />
            {GUARANTEE[1]}
            <small>{GUARANTEE[2]}</small>
          </p>
        </div>
      </div>
    </div>
  )
}

function Drawer({ title, children }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={styles.drawer} data-open={open || undefined}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{title}</span>
        <svg viewBox="0 0 12 8" aria-hidden="true">
          <path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      </button>
      <div className={styles.drawerBody}>
        <p>{children}</p>
      </div>
    </div>
  )
}
