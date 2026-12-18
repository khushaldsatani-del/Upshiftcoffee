'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { SHIPPING } from '@/data/shop'
import { formatPrice } from '@/data/products'
import styles from './ProductHero.module.css'

// the photos fill the screen's height too, so on a phone they're drawn far wider than it;
// and the shop shows them zoomed 1.5x (the extra wall around them hidden)
export const HERO_SIZES = 'max(152vw, 271vh)'

/**
 * One flavour's full-screen photo, in two states:
 *  - shop:    the photo a touch closer, the name faint and BEHIND the cans, a small glass
 *             card bottom-right. The whole photo is a link.
 *  - product: the photo eased back, the name big and white IN FRONT, the card opened up
 *             into the product panel (quantity, add to cart).
 * The shop flips a slide to `product` with CSS transitions (plus the panel's resize),
 * then opens the product page, which renders this same component already in that state,
 * so the page change can't be seen.
 */
export default function ProductHero({
  f,
  mode = 'shop',
  index = 0,
  count = 1,
  next,
  priority = false,
  onOpen,
  onHint,
  ref,
}) {
  const product = mode === 'product'
  const Title = product ? 'h1' : 'h2'
  const Photo = product ? 'div' : Link
  const photoProps = product
    ? {}
    : { href: f.href, onClick: onOpen, 'aria-label': `Shop ${f.name}`, 'data-photo': '' }

  return (
    <section
      ref={ref}
      data-slide
      data-state={mode}
      className={styles.slide}
      style={{ '--flavour': f.color, '--light': f.light, '--focus': f.focus, '--crop': f.crop }}
      aria-label={product ? undefined : f.name}
    >
      <Photo className={styles.photo} {...photoProps}>
        <Image
          src={f.photo}
          alt={`Upshift ${f.name} cans`}
          fill
          sizes={HERO_SIZES}
          priority={priority}
          loading={priority ? undefined : 'eager'}
          className={styles.img}
        />
        <Title className={styles.title} aria-label={f.name}>
          {f.title.map((line) => (
            <span key={line} className={styles.line} aria-hidden="true">
              {[...line].map((ch, k) => (
                <span key={k} data-char className={styles.char}>
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </Title>
        <Image
          src={f.front}
          alt=""
          fill
          sizes={HERO_SIZES}
          priority={priority}
          loading={priority ? undefined : 'eager'}
          className={`${styles.img} ${styles.front}`}
        />
        <span className={styles.night} aria-hidden="true" />
      </Photo>

      <button type="button" data-ui className={styles.hint} onClick={onHint}>
        <span className={styles.marks} aria-hidden="true">
          {Array.from({ length: count }, (_, k) => (
            <span key={k} data-on={k === index || undefined} />
          ))}
        </span>
        <span>
          <span className={styles.hintLabel}>Scroll down</span>
          <span className={styles.hintNext}>
            <span className={styles.forShop} aria-hidden={product || undefined}>
              {next && (
                <>
                  {next.title[0]}
                  <br />
                  {next.title[1]}
                </>
              )}
            </span>
            <span className={styles.forProduct} aria-hidden={!product || undefined}>
              Built for
              <br />
              performance
            </span>
          </span>
        </span>
      </button>

      {!product && <ProductPanel f={f} onOpen={onOpen} />}
    </section>
  )
}

/**
 * The card / product panel. In the shop it sits in its photo and opens up when the photo's
 * state flips to `product`; the product page pins one (already open) to the screen.
 */
export function ProductPanel({ f, product = false, docked = false, onOpen }) {
  return (
    <aside
      data-ui
      data-panel
      className={`${styles.panel} ${docked ? styles.docked : ''}`}
      aria-label={`${f.name}, ${f.pack}`}
    >
      {/* shop: the small glass card */}
      <div className={styles.card} inert={product || undefined}>
        <div className={styles.cardBody}>
          <Image src={f.can} alt="" width={72} height={140} className={styles.can} />
          <div className={styles.info}>
            <p>{f.name}</p>
            <div>
              <p className={styles.dim}>{f.pack}</p>
              <p>{formatPrice(f.price, f.currency)}</p>
            </div>
          </div>
        </div>
        <Link href={f.href} className={styles.buy} onClick={onOpen}>
          Shop Now
        </Link>
      </div>

      {/* product: the full panel */}
      <div className={styles.details} inert={!product || undefined}>
        <div className={styles.detailsBody}>
          <p className={styles.name}>{f.name}</p>
          <p className={styles.offer}>{SHIPPING}</p>
          <p className={styles.specs}>
            <span>{f.pack.replace(/^./, (c) => c.toUpperCase())}</span>
            <span>{f.volume.replace('ml', ' ml')} per can</span>
          </p>
          <p className={styles.blurb}>{f.blurb}</p>
        </div>
        <Buy f={f} />
      </div>
    </aside>
  )
}

function Buy({ f }) {
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  return (
    <div className={styles.bar}>
      <label className={styles.qty}>
        <span>Qty</span>
        <select value={qty} onChange={(e) => setQty(Number(e.target.value))}>
          {Array.from({ length: 10 }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
        <svg viewBox="0 0 12 8" aria-hidden="true">
          <path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </label>
      {/* no shop backend yet: it only confirms */}
      <button
        type="button"
        className={styles.add}
        onClick={() => {
          setAdded(true)
          setTimeout(() => setAdded(false), 1800)
        }}
      >
        <span aria-live="polite">{added ? 'Added' : 'Add to cart'}</span>
        <span>{formatPrice(f.price * qty, f.currency)}</span>
      </button>
    </div>
  )
}
