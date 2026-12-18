'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { VARIETY_PACK, formatPrice } from '@/data/products'
import styles from './PromoCard.module.css'

/** Bottom-right hero card: featured product + dismissible newsletter signup. */
export default function PromoCard({ className = '' }) {
  const [newsletter, setNewsletter] = useState('open') // open | done | closed
  const p = VARIETY_PACK

  const onSubmit = (e) => {
    e.preventDefault()
    // TODO: send to a newsletter API route once the backend exists
    setNewsletter('done')
  }

  return (
    <aside className={`${styles.card} ${className}`} aria-label="Featured product">
      <div className={styles.product}>
        <div className={styles.thumb}>
          <Image src={p.image} alt={p.imageAlt} fill sizes="72px" className={styles.img} priority />
        </div>
        <div className={styles.details}>
          <p>{p.name}</p>
          <p className={styles.muted}>{p.size}</p>
          <p>{formatPrice(p.price, p.currency)}</p>
          <Link href={p.href} className={styles.link}>
            Buy Now
          </Link>
        </div>
      </div>

      {newsletter !== 'closed' && (
        <div className={styles.newsletter}>
          <div className={styles.row}>
            <p>Join Upshift and enjoy 10% off your first order</p>
            <button type="button" className={styles.link} onClick={() => setNewsletter('closed')}>
              Close
            </button>
          </div>

          {newsletter === 'done' ? (
            <p className={`${styles.row} ${styles.muted}`}>Thanks! Your code is on its way.</p>
          ) : (
            <form className={styles.row} onSubmit={onSubmit}>
              <label htmlFor="promo-email" className="visually-hidden">
                Email address
              </label>
              <input
                id="promo-email"
                type="email"
                required
                autoComplete="email"
                placeholder="YOUR EMAIL ADDRESS"
                className={styles.input}
              />
              <button type="submit" className={styles.link}>
                Submit
              </button>
            </form>
          )}
        </div>
      )}
    </aside>
  )
}
