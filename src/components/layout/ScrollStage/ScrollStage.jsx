'use client'

import { useEffect, useRef } from 'react'
import { useLenis } from 'lenis/react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { StageCanLayer } from '@/components/canvas/HeroLayers'
import { scrollState } from '@/store/scrollState'
import styles from './ScrollStage.module.css'

/**
 * Hero + product section as one scroll scene:
 *  - the hero is sticky, so the product section slides up OVER it
 *  - one sticky 3D layer above both carries the can (and beans) between them
 *  - ScrollTrigger publishes progress for the 3D scene and flips the navbar to white
 *  - between the two it snaps: the smallest scroll down from the hero carries on, smoothly,
 *    all the way to the red section (and the smallest scroll up from there, back to the hero)
 */
export default function ScrollStage({ children }) {
  const root = useRef()
  const lenis = useLenis()

  useEffect(() => {
    if (!lenis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const product = root.current.querySelector('[data-scroll="product"]')
    // where the red section covers the screen (its top at the top of the page)
    const end = () => product.getBoundingClientRect().top + window.scrollY
    const inZone = (y) => y > 2 && y < end() - 2

    let snapping = false
    let lastInput = 0 // only the visitor's own scrolling snaps, not scrolls made by code
    let quietUntil = 0 // a trackpad keeps sending scroll for a moment after a flick: ignore it
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

    const snap = (down) => {
      if (snapping) return
      snapping = true
      const target = down ? end() : 0
      const left = Math.abs(target - window.scrollY) / end()
      const duration = 0.55 + 0.75 * left // the whole way takes 1.3 s; less of the way, less time
      const done = () => {
        clearTimeout(safety)
        snapping = false
        quietUntil = performance.now() + 450
      }
      // (a finger that grabs the page mid-snap cancels it without onComplete: free it anyway)
      const safety = setTimeout(done, duration * 1000 + 300)
      lenis.scrollTo(target, { duration, easing: ease, lock: true, force: true, onComplete: done })
    }

    // wheel, trackpad and keys: snap as soon as the page moves inside the zone
    const onScroll = ({ scroll, direction }) => {
      if (snapping || !direction || performance.now() - lastInput > 250) return
      if (inZone(scroll)) snap(direction > 0)
    }
    const onWheel = (e) => {
      if (performance.now() < quietUntil) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      lastInput = performance.now()
    }
    const onKey = (e) => {
      if ([' ', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) lastInput = performance.now()
    }
    // touch: the finger scrolls the page natively; when it lets go inside the zone, finish the
    // trip in the direction it was going
    let touchY = 0
    let touchDir = 0
    const onTouchStart = (e) => {
      touchY = e.touches[0].clientY
      touchDir = 0
    }
    const onTouchMove = (e) => {
      const y = e.touches[0].clientY
      if (Math.abs(y - touchY) > 2) touchDir = y < touchY ? 1 : -1
      touchY = y
    }
    const onTouchEnd = () => {
      if (touchDir && inZone(window.scrollY)) snap(touchDir > 0)
    }

    lenis.on('scroll', onScroll)
    window.addEventListener('wheel', onWheel, { capture: true, passive: false })
    window.addEventListener('keydown', onKey, { capture: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd)
    return () => {
      lenis.off('scroll', onScroll)
      window.removeEventListener('wheel', onWheel, { capture: true })
      window.removeEventListener('keydown', onKey, { capture: true })
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
    }
  }, [lenis])

  useGSAP(
    () => {
      const product = root.current.querySelector('[data-scroll="product"]')
      const hero = root.current.querySelector('[data-scroll="hero"]')
      const shade = root.current.querySelector('[data-scroll="hero-shade"]')
      const cover = { trigger: product, start: 'top bottom', end: 'top top' }

      const publish = (self) => {
        scrollState.product = self.progress
        // (whether the hero is hidden is decided by the can from the live page position)
      }
      scrollState.triggers.product = ScrollTrigger.create({ ...cover, onUpdate: publish, onRefresh: publish })

      // The range section rising into view: the can flies down into its card.
      const lineup = root.current.querySelector('[data-scroll="lineup"]')
      const land = (self) => (scrollState.lineup = self.progress)
      // (clamped: on short screens the page may end before the section reaches the top)
      scrollState.triggers.lineup = ScrollTrigger.create({ trigger: lineup, start: 'top bottom', end: 'clamp(top top)', onUpdate: land, onRefresh: land })

      // The hero sinks back while it's covered: drifts up a little and dims.
      gsap.to(hero, { yPercent: -8, ease: 'none', scrollTrigger: { ...cover, scrub: true } })
      gsap.to(shade, { opacity: 1, ease: 'none', scrollTrigger: { ...cover, scrub: true } })

      // White navbar while the coloured section is under it.
      ScrollTrigger.create({
        trigger: product,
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
    <div ref={root} className={styles.stage}>
      {children}
      <StageCanLayer />
    </div>
  )
}
