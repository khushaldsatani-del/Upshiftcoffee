'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { formatPrice } from '@/data/products'
import styles from './ProductCard.module.css'

/** Compact white product card (thumbnail, name, pack size, price, Buy Now). */
// The photo is the same square tile as the flavour's box below (the whole can on its colour).
//   delay    seconds before the swipe starts (it follows the title change)
//   instant  just cross-fade (the silent switch back to Original Black)
export default function ProductCard({ flavour: f, className = '', delay = 0, instant = false }) {
  // When the flavour changes the old photo slides up and out while the new one slides up into place.
  const [pics, setPics] = useState({ old: null, now: f.box, n: 0, animate: false })
  if (pics.now !== f.box) setPics({ old: pics.now, now: f.box, n: pics.n + 1, animate: instant ? 'fade' : 'swipe' })
  const [outCls, inCls] = pics.animate === 'fade' ? [styles.fadeOut, styles.fadeIn] : [styles.out, styles.in]

  return (
    <aside className={`${styles.card} ${className}`} aria-label={`${f.name} ${f.pack}`}>
      <div className={styles.thumb} style={{ '--swipe-delay': `${delay}s` }}>
        {pics.old && (
          <div key={`out-${pics.n}`} className={`${styles.pic} ${outCls}`}>
            <Image src={pics.old} alt="" fill sizes="80px" className={styles.img} />
          </div>
        )}
        <div key={`in-${pics.n}`} className={`${styles.pic} ${pics.animate ? inCls : ''}`}>
          <Image src={pics.now} alt="" fill sizes="80px" className={styles.img} />
        </div>
      </div>
      <div className={styles.details}>
        <p className={styles.name}>{f.name}</p>
        <p className={styles.muted}>{f.pack}</p>
        <p className={styles.price}>{formatPrice(f.price, f.currency)}</p>
        <Link href={f.href} className={styles.link}>
          Buy Now
        </Link>
      </div>
    </aside>
  )
}
