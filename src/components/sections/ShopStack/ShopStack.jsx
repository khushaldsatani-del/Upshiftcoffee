'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useLenis } from 'lenis/react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { SHOP } from '@/data/shop'
import ProductHero from '@/components/sections/ProductHero/ProductHero'
import styles from './ShopStack.module.css'

/**
 * All products: full-screen photos that stack. Each one sticks to the top of the screen
 * and doesn't move at all while the next slides up over it (plain CSS `position: sticky`,
 * so it can never drift, however fast you scroll).
 *  - The flavour's name is set huge and tone-on-tone BEHIND the cans; its letters rise in
 *    as the photo arrives. A "Shop now" disc follows the cursor over the photos.
 *  - Click a photo (or Shop Now): it lines up with the screen, eases back, the name grows
 *    and turns white, the card opens into the product panel, and then the product page
 *    (drawn in exactly that state) takes over, so the page change can't be seen.
 */
const KEYS = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'])
const stop = (e) => {
  if (e.type === 'keydown' && !KEYS.has(e.key)) return
  e.preventDefault()
  e.stopPropagation()
}
const EVENTS = ['wheel', 'touchmove', 'keydown']
const blockInput = () => EVENTS.forEach((t) => window.addEventListener(t, stop, { capture: true, passive: false }))
const unblockInput = () => EVENTS.forEach((t) => window.removeEventListener(t, stop, { capture: true }))

export default function ShopStack() {
  const root = useRef()
  const disc = useRef()
  const slides = useRef([])
  const busy = useRef(false)
  const lenis = useLenis()
  const router = useRouter()

  useEffect(() => {
    SHOP.forEach((f) => router.prefetch(f.href))
  }, [router])

  useGSAP(
    () => {
      const html = document.documentElement
      // white navbar while the photos are under it
      html.dataset.nav = 'inverse'
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom top+=24',
        onLeave: () => (html.dataset.nav = ''),
        onEnterBack: () => (html.dataset.nav = 'inverse'),
      })

      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.utils.toArray('[data-slide]', root.current).forEach((slide, i) => {
          const timeline = gsap.timeline({
            scrollTrigger: {
              trigger: root.current, // the slides stick, so measure from the stack itself
              start: () => `top+=${(i - 0.55) * window.innerHeight} top`,
              toggleActions: 'play none none reverse',
              invalidateOnRefresh: true,
            },
          })
          timeline
            .from(slide.querySelectorAll('[data-char]'), { yPercent: 105, duration: 1.1, ease: 'expo.out', stagger: 0.03 })
            .from(slide.querySelectorAll('[data-ui]'), { y: 24, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.1 }, 0.25)
        })
      }

      // the "Shop now" disc trails the cursor, and only shows over a photo
      const el = disc.current
      gsap.set(el, { xPercent: -50, yPercent: -50, scale: 0 })
      const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' })
      const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' })
      let shown = false
      const show = (on) => {
        if (on === shown) return
        shown = on
        gsap.to(el, { scale: on ? 1 : 0, duration: on ? 0.5 : 0.3, ease: on ? 'back.out(1.8)' : 'power2.in', overwrite: 'auto' })
      }
      const move = (e) => {
        if (e.pointerType !== 'mouse') return
        if (!shown) gsap.set(el, { x: e.clientX, y: e.clientY })
        x(e.clientX)
        y(e.clientY)
        show(!busy.current && !!e.target.closest?.('[data-photo]'))
      }
      const leave = () => show(false)
      const node = root.current
      node.addEventListener('pointermove', move)
      node.addEventListener('pointerleave', leave)
      return () => {
        html.dataset.nav = ''
        node.removeEventListener('pointermove', move)
        node.removeEventListener('pointerleave', leave)
      }
    },
    { scope: root },
  )

  useEffect(() => unblockInput, [])

  const slideTop = (i) => root.current.getBoundingClientRect().top + window.scrollY + i * window.innerHeight

  // glide to slide i (one past the last = the footer)
  const goTo = (i) => {
    if (busy.current) return
    if (lenis) lenis.scrollTo(slideTop(i), { duration: 1.4 })
    else window.scrollTo({ top: slideTop(i), behavior: 'smooth' })
  }

  const open = (i) => (e) => {
    // a new tab / window keeps the normal link behaviour
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    if (busy.current) return
    busy.current = true
    const slide = slides.current[i]
    const href = SHOP[i].href
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return router.push(href)

    gsap.to(disc.current, { scale: 0, duration: 0.25, overwrite: 'auto' })
    const play = () => {
      // finish the letters' entrance if it was still running
      gsap.set(slide.querySelectorAll('[data-char], [data-ui]'), { clearProps: 'transform,opacity' })
      const panel = slide.querySelector('[data-panel]')
      const from = panel.getBoundingClientRect()
      slide.dataset.state = 'product'
      const to = panel.getBoundingClientRect()
      gsap.fromTo(
        panel,
        { width: from.width, height: from.height },
        { width: to.width, height: to.height, duration: 1.1, ease: 'expo.inOut', clearProps: 'width,height' },
      )
      document.documentElement.dataset.nav = 'inverse'
      // the product page draws this exact frame, so it simply takes over
      // (after the photo has finished easing back: --recede in ProductHero.module.css)
      gsap.delayedCall(1.75, () => router.push(href, { scroll: false }))
    }
    // no scrolling by the visitor while it plays. (Not lenis.stop(): that hides the
    // scrollbar, and the page would jump sideways by its width.) Removed on the product
    // page, when this component unmounts.
    blockInput()
    // first line the photo up with the screen (if the next one has started covering it)
    const top = slideTop(i)
    if (Math.abs(window.scrollY - top) < 2) play()
    else if (lenis) lenis.scrollTo(top, { duration: 0.55, force: true, lock: true, easing: (t) => 1 - Math.pow(1 - t, 3), onComplete: play })
    else {
      window.scrollTo(0, top)
      play()
    }
  }

  return (
    <div ref={root} className={styles.stack}>
      {SHOP.map((f, i) => (
        <ProductHero
          key={f.id}
          ref={(el) => (slides.current[i] = el)}
          f={f}
          index={i}
          count={SHOP.length}
          next={SHOP[i + 1]}
          priority={i === 0}
          onOpen={open(i)}
          onHint={() => goTo(i + 1)}
        />
      ))}

      <div ref={disc} className={styles.disc} aria-hidden="true">
        Shop
        <br />
        now
      </div>
    </div>
  )
}
