'use client'

import { useEffect, useRef, useState } from 'react'
import { useLenis } from 'lenis/react'
import { gsap } from '@/lib/gsap'
import { preloadModels } from '@/lib/preloadModels'
import { FLAVOURS } from '@/data/flavours'
import { loadProgress, useLoad } from '@/store/useLoad'
import CupMark from '@/components/ui/Logo/CupMark'
import styles from './Loader.module.css'

const FAILSAFE_MS = 30000 // a stuck download must never trap the visitor behind the loader

// Before the scripts arrive (seconds, on 3G) the counter is driven by this inline script:
// it adds up what the browser has downloaded so far (scripts, fonts, the hero can) against
// a rough total for the first screen, up to 60%. Once React takes over it carries on from
// there with the real model progress, never going backwards.
const EARLY_BYTES = 2400000
const EARLY = `(function(){var L=document.querySelector('[data-loader]');if(!L||!window.performance||!performance.getEntriesByType)return;var c=L.querySelector('[data-count]'),f=L.querySelector('[data-fill]'),b=L.querySelector('[data-bar]'),s=0;(function t(){if(!L.isConnected||window.__loaderLive)return;var g=0;performance.getEntriesByType('resource').forEach(function(e){g+=e.transferSize||e.encodedBodySize||0});var p=Math.min(.6,g/${EARLY_BYTES});if(p>s){s=p;L.dataset.pre=p;c.textContent=Math.round(p*100);f.style.clipPath='inset('+(100-p*100).toFixed(2)+'% 0 0 0)';b.style.transform='scaleX('+p+')'}setTimeout(t,150)})()})()`

/**
 * Home page loader: counts 0 → 100% as the can models download and get onto the GPU,
 * filling the cup mark with coffee from the bottom up, then lifts away like a curtain.
 * It's in the server HTML, so it's on screen at once, even before the scripts arrive on a
 * slow connection. Shown once per visit: coming back to the home page, the models are
 * already loaded and it's skipped.
 */
export default function Loader() {
  const [gone, setGone] = useState(() => useLoad.getState().done)
  const root = useRef()
  const count = useRef()
  const fill = useRef()
  const bar = useRef()
  const lenis = useLenis()

  // no scrolling the page underneath while it's up
  useEffect(() => {
    if (gone || !lenis) return
    lenis.stop()
    return () => lenis.start()
  }, [gone, lenis])

  useEffect(() => {
    if (gone) return
    preloadModels(FLAVOURS.map((f) => f.model))
    window.__loaderLive = true // the inline early counter stops here
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const started = performance.now()
    let shown = Number(root.current.dataset.pre) || 0
    let leaving = false

    const draw = (p) => {
      const pct = Math.round(p * 100)
      count.current.textContent = pct
      fill.current.style.clipPath = `inset(${(100 - p * 100).toFixed(2)}% 0 0 0)`
      bar.current.style.transform = `scaleX(${p})`
      root.current.setAttribute('aria-valuenow', pct)
    }

    const leave = () => {
      leaving = true
      gsap.ticker.remove(tick)
      useLoad.setState({ lifting: true }) // the can starts rising in as the curtain goes up
      const finish = () => {
        useLoad.setState({ done: true })
        setGone(true)
      }
      if (reduce) return gsap.to(root.current, { opacity: 0, duration: 0.3, onComplete: finish })
      gsap
        .timeline({ onComplete: finish })
        .to(root.current.querySelectorAll('[data-out]'), { yPercent: -60, opacity: 0, duration: 0.45, ease: 'power3.in', stagger: 0.04 }, 0)
        .to(root.current, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, 0.15)
    }

    const tick = (time, deltaMs) => {
      const s = useLoad.getState()
      let target = loadProgress(s)
      if (performance.now() - started > FAILSAFE_MS) target = 1
      // glide toward the real figure (never backwards), and finish briskly once it's all in
      const dt = Math.min(deltaMs, 100) / 1000
      const speed = target >= 1 ? 2.2 : 3.5
      if (target > shown) shown = Math.min(target, shown + Math.max((target - shown) * speed * dt, target >= 1 ? 0.6 * dt : 0))
      draw(shown)
      if (shown >= 0.9999 && !leaving) {
        leaving = true
        gsap.delayedCall(0.15, leave)
      }
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [gone])

  if (gone) return null

  return (
    <div
      ref={root}
      className={styles.loader}
      data-loader
      role="progressbar"
      aria-label="Loading Upshift"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      // (the inline early counter updates these before React arrives)
      suppressHydrationWarning
    >
      <div className={styles.mark} data-out>
        <CupMark className={styles.ghost} />
        <span ref={fill} className={styles.fillClip} data-fill aria-hidden="true" suppressHydrationWarning>
          <CupMark className={styles.fillInk} />
        </span>
      </div>

      <div className={styles.foot}>
        <p className={styles.count} data-out>
          <span ref={count} data-count suppressHydrationWarning>
            0
          </span>
          <small>%</small>
        </p>
        <p className={styles.note} data-out>
          Brewing your Upshift
        </p>
      </div>
      <span className={styles.track} aria-hidden="true">
        <span ref={bar} className={styles.bar} data-bar suppressHydrationWarning />
      </span>
      <script dangerouslySetInnerHTML={{ __html: EARLY }} />
    </div>
  )
}
