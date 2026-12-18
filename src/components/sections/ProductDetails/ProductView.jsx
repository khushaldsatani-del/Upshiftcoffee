'use client'

import { useLayoutEffect, useRef } from 'react'
import { useLenis } from 'lenis/react'
import { ScrollTrigger, useGSAP } from '@/lib/gsap'
import { SHOP } from '@/data/shop'
import ProductHero from '@/components/sections/ProductHero/ProductHero'
import Performance from './Performance'
import Sequence from './Sequence'
import ProductDock from './ProductDock'
import Newsletter from '@/components/sections/Newsletter/Newsletter'

/**
 * A product page: the flavour's photo (already in its "product" state, exactly as the
 * shop left it), "Built for performance" sliding up over it, then the three-picture
 * sequence, then the newsletter sign-up. The product panel stays pinned bottom-right until
 * the sign-up arrives.
 */
export default function ProductView({ id }) {
  const f = SHOP.find((s) => s.id === id)
  const root = useRef()
  const lenis = useLenis()

  // arrive at the top
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [])
  useLayoutEffect(() => {
    lenis?.scrollTo(0, { immediate: true, force: true })
  }, [lenis])

  useGSAP(
    () => {
      // white navbar over the photos; the page's own colours after them
      const html = document.documentElement
      html.dataset.nav = 'inverse'
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: 'bottom top+=24',
        onLeave: () => (html.dataset.nav = ''),
        onEnterBack: () => (html.dataset.nav = 'inverse'),
      })
      return () => (html.dataset.nav = '')
    },
    { scope: root },
  )

  const toDetails = () => {
    const el = document.getElementById('details')
    if (lenis) lenis.scrollTo(el, { duration: 1.4 })
    else el.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    // the flavour's colours, for everything below the photo (the panel's lights-off button, the glows)
    <div ref={root} style={{ '--flavour': f.color, '--light': f.light }}>
      <ProductHero f={f} mode="product" index={0} count={3} priority onHint={toDetails} />
      <Performance id={id} />
      <Sequence />
      {/* the pinned panel leaves when this arrives */}
      <div data-dock-end>
        <Newsletter band={false} />
      </div>
      <ProductDock f={f} />
    </div>
  )
}
