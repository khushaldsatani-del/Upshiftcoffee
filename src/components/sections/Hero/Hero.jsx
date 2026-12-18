import { Fragment } from 'react'
import { HeroBackLayer } from '@/components/canvas/HeroLayers'
import PromoCard from '@/components/ui/PromoCard/PromoCard'
import { CAP_OFFSET_EM, HEADLINE } from '@/config/hero'
import styles from './Hero.module.css'

// Headline layout values come from config so the 3D can lines up with them exactly.
const { desktop: D, mobile: M, lineHeight } = HEADLINE
const titleVars = {
  '--title-cap-offset': `${CAP_OFFSET_EM}em`,
  '--title-lh': lineHeight,
  '--title-cap-top': `${D.capTop * 100}%`,
  '--title-left': `${D.leftVw * 100}vw`,
  '--title-size': `min(${D.fontVw * 100}vw, ${D.fontVh * 100}svh)`,
  '--title-cap-top-m': `${M.capTop * 100}%`,
  '--title-left-m': `${M.leftPx}px`,
  '--title-size-m': `${M.fontVw * 100}vw`,
}

const LINES = [
  ['Your', 'day.'],
  ['Your', 'Upshift.'],
]

export default function Hero() {
  return (
    <section className={styles.hero} data-scroll="hero" aria-labelledby="hero-title">
      {/* z0: floating papers */}
      <HeroBackLayer />

      {/* z1: headline */}
      <h1 id="hero-title" className={styles.title} style={titleVars}>
        {/* one line each on desktop; every word on its own line on phones */}
        {LINES.map((words, l) => (
          <span key={l} className={styles.line}>
            {words.map((word, w) => (
              <Fragment key={w}>
                {w > 0 && ' '}
                <span>{word}</span>
              </Fragment>
            ))}
          </span>
        ))}
      </h1>

      {/* the 3D can sits above this section, in ScrollStage's shared layer */}

      {/* z3: promo card */}
      <PromoCard className={styles.promo} />

      {/* darkens as the product section slides over (driven by ScrollStage) */}
      <div className={styles.shade} data-scroll="hero-shade" aria-hidden="true" />
    </section>
  )
}
