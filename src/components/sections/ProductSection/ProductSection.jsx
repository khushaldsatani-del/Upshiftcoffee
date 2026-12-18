'use client'

import { useRef, useState } from 'react'
import { FLAVOURS } from '@/data/flavours'
import { CAP_OFFSET_EM, HEADLINE } from '@/config/hero'
import { canDrag, useFlavour } from '@/store/useFlavour'
import { PRODUCT_POSE, SWITCH } from '@/config/product'
import ProductCard from '@/components/ui/ProductCard/ProductCard'
import FlavourSwitcher from '@/components/ui/FlavourSwitcher/FlavourSwitcher'
import styles from './ProductSection.module.css'

// Same type scale as the hero headline, so both sections read as one system.
const { desktop: D, mobile: M, lineHeight } = HEADLINE
const titleVars = {
  '--title-cap-offset': `${CAP_OFFSET_EM}em`,
  '--title-lh': lineHeight,
  '--title-size': `min(${D.fontVw * 100}vw, ${D.fontVh * 100}svh)`,
  '--title-size-m': `${M.fontVw * 100}vw`,
}

/**
 * Flavour showcase. It slides up over the (sticky) hero while the 3D can travels
 * across, spinning, to its place on the right. The can and beans live in the shared
 * 3D layer (see ScrollStage); this component is the type and UI around them.
 */
export default function ProductSection() {
  const index = useFlavour((s) => s.index)
  const quiet = useFlavour((s) => s.quiet) // silent swap back to red on the way to the hero
  const drag = useFlavour((s) => s.drag)
  const f = FLAVOURS[index]
  // A pick plays in order: the title first, then the background, can and card together.
  const lead = drag ? 0 : SWITCH.lead

  // Background layers: the previous flavour stays underneath while the new one sweeps in
  // from the left (adjusting state during render — React's pattern for "previous value").
  const [bg, setBg] = useState({ under: index, over: index, n: 0 })
  if (bg.over !== index) setBg({ under: bg.over, over: index, n: bg.n + 1, quiet })

  return (
    <section
      id="flavours"
      data-scroll="product"
      className={styles.section}
      style={{ '--flavour': f.color, '--accent': f.light }}
      aria-labelledby="product-title"
    >
      {/* background: previous flavour underneath, new flavour sliding in over it from the left */}
      <Backdrop flavour={FLAVOURS[bg.under]} />
      <Backdrop key={bg.n} flavour={FLAVOURS[bg.over]} change={bg.n === 0 ? null : bg.quiet ? 'fade' : 'sweep'} delay={lead} />

      {/* grab the can: drag sideways to spin it; far enough switches flavour */}
      <CanGrab index={index} />

      <Title flavour={f} quiet={quiet} />

      <p className={styles.kicker}>{f.kicker}</p>
      <p className={styles.brand}>
        <Sunburst />
        Upshift
      </p>

      <div className={styles.facts} key={`facts-${f.id}`}>
        <div className={styles.fact}>
          <p className={styles.name}>{f.name}</p>
          <p>
            {f.subtitle[0]}
            <br />
            {f.subtitle[1]}
          </p>
        </div>
        {f.facts.map((fact) => (
          <div key={fact.label} className={styles.fact}>
            <p className={styles.label}>{fact.label}</p>
            <p>{fact.text}</p>
          </div>
        ))}
      </div>

      <ProductCard flavour={f} className={styles.card} delay={lead} instant={quiet} />
      <FlavourSwitcher className={styles.switcher} />
    </section>
  )
}

/**
 * The big flavour name. On a change the old letters roll up and out of their lines one by
 * one while the new ones rise in from below, softly coming into focus.
 */
function Title({ flavour: f, quiet }) {
  const [t, setT] = useState({ old: null, now: f, n: 0 })
  if (t.now.id !== f.id) setT({ old: t.now, now: f, n: t.n + 1, quiet })
  // the silent switch back to red (section scrolling away) just cross-fades, quietly
  const [outCls, inCls] = t.quiet ? [styles.titleFadeOut, styles.titleFadeIn] : [styles.titleOut, styles.titleIn]
  return (
    <>
      {t.old && (
        <div key={`out-${t.n}`} className={`${styles.title} ${outCls}`} style={titleVars} aria-hidden="true">
          <Letters lines={t.old.title} />
        </div>
      )}
      <h2
        id="product-title"
        key={`in-${t.n}`}
        className={`${styles.title} ${inCls}`}
        style={titleVars}
        aria-label={t.now.title.join(' ')}
      >
        <Letters lines={t.now.title} />
      </h2>
    </>
  )
}

function Letters({ lines }) {
  let i = 0
  return lines.map((line, l) => (
    <span key={l} className={styles.line} aria-hidden="true">
      {[...line].map((ch, c) => (
        <span key={c} className={styles.char} style={{ '--i': i++ + l * 2 }}>
          {ch === ' ' ? '\u00a0' : ch}
        </span>
      ))}
    </span>
  ))
}

/** One flavour's background: its colour gradient, plus the dark lights-off version. */
function Backdrop({ flavour, change = null, delay = 0 }) {
  return (
    <div
      className={`${styles.backdrop} ${change ? styles[change] : ''}`}
      style={{ '--flavour': flavour.color, animationDelay: change === 'sweep' ? `${delay}s` : undefined }}
      aria-hidden="true"
    >
      <div className={styles.ambient}>
        <div className={styles.glow} />
      </div>
    </div>
  )
}

const SWITCH_AT = 0.12 // radians of drag (~2% of the screen width) that start the switch

/**
 * Invisible hit area over the can (the 3D layer itself ignores the pointer).
 * As soon as you start turning the can sideways it switches to the next/previous flavour
 * (drag left → next, right → previous) and the spin carries on from your hand; the rest
 * of that drag is ignored until you let go.
 */
function CanGrab({ index }) {
  const drag = useRef(null) // { x, done } while the pointer is down
  const select = useFlavour((s) => s.select)

  const onDown = (e) => {
    drag.current = { x: e.clientX, done: false }
    canDrag.active = true
    try {
      e.currentTarget.setPointerCapture(e.pointerId) // keep the drag if the pointer leaves the can
    } catch {
      // some synthetic/edge pointers can't be captured; the drag still works within the area
    }
  }
  const onMove = (e) => {
    const d = drag.current
    if (!d || d.done) return
    const r = ((e.clientX - d.x) / window.innerWidth) * Math.PI * 3
    canDrag.rot = r
    if (Math.abs(r) > SWITCH_AT) {
      d.done = true
      const dir = Math.sign(r)
      const n = FLAVOURS.length
      canDrag.handoff = r
      canDrag.rot = 0
      canDrag.active = false
      select((index - dir + n) % n, dir, { drag: true })
    }
  }
  const onUp = () => {
    drag.current = null
    canDrag.active = false
    canDrag.rot = 0 // a tiny nudge that didn't switch springs back
  }

  return (
    <div
      className={styles.grab}
      style={{ '--pose-x': PRODUCT_POSE.desktop.x, '--pose-y': PRODUCT_POSE.desktop.y, '--pose-h': PRODUCT_POSE.desktop.height }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      aria-hidden="true"
    />
  )
}

/** The can's sunburst emblem as a tiny brand mark. */
function Sunburst() {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2
    const b = a + Math.PI / 12
    const p = (r, t) => `${(12 + Math.cos(t) * r).toFixed(2)},${(12 + Math.sin(t) * r).toFixed(2)}`
    return `${p(10.5, a)} ${p(5, b)}`
  }).join(' ')
  return (
    <svg className={styles.mark} viewBox="0 0 24 24" aria-hidden="true">
      <polygon points={rays} fill="currentColor" />
      <circle cx="12" cy="12" r="2.6" fill="var(--flavour)" />
    </svg>
  )
}
