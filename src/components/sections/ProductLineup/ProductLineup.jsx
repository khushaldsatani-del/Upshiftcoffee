'use client'

import { useEffect, useRef, useState } from 'react'
import { FLAVOURS } from '@/data/flavours'
import { useFlavour } from '@/store/useFlavour'
import { scrollState } from '@/store/scrollState'
import { grabTurn, moveTurn, releaseTurn, setFreeRotate, startHoverFlip } from '@/config/product'
import { formatPrice } from '@/data/products'
import styles from './ProductLineup.module.css'

/**
 * The range, after the flavour showcase: a small count, a serif line, and one tall grey
 * card per flavour. The cans themselves are 3D (drawn in the shared can layer, sitting
 * on these cards). The last card waits empty: the can you were just looking at flies
 * down from the showcase, flipping, and lands in it.
 */
export default function ProductLineup() {
  const index = useFlavour((s) => s.index)
  // the two other flavours first, the one in your hand last (it's the one that flies in)
  const order = [...FLAVOURS.keys()].filter((i) => i !== index).concat(index)

  // Lights off: the lamps over the cards switch on one after another each time the
  // section comes into view (and go out when it leaves).
  const section = useRef()
  const [inView, setInView] = useState(false)
  // Prev / Next step through the cards, flipping each can in turn
  const [active, setActive] = useState(0)
  const step = (d) => {
    const n = Math.min(FLAVOURS.length - 1, Math.max(0, active + d))
    setActive(n)
    startHoverFlip(n)
  }

  // Hover flip on (default) / off. Off = free-rotate: drag any can to turn it.
  const [rotate, setRotate] = useState(false)
  const toggleRotate = () => {
    setFreeRotate(!rotate)
    setRotate(!rotate)
  }
  const onDown = (slot) => (e) => {
    if (!rotate) return
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // synthetic pointers can't be captured; dragging still works over the card
    }
    grabTurn(slot, e.clientX, e.clientY)
  }
  const onMove = (e) => moveTurn(e.clientX, e.clientY)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 })
    io.observe(section.current)
    return () => io.disconnect()
  }, [])

  return (
    <section
      ref={section}
      id="range"
      data-scroll="lineup"
      data-lit={inView || undefined}
      data-rotate={rotate || undefined}
      className={styles.section}
      aria-labelledby="range-title"
    >
      <p className={styles.count}>{FLAVOURS.length} Products</p>
      <h2 id="range-title" className={styles.title}>
        Premium cold brew delivered monthly. Your office, fully Upshifted.
      </h2>

      <ul className={styles.grid}>
        {order.map((i, slot) => {
          const f = FLAVOURS[i]
          return (
            <li key={slot} className={styles.item} style={{ '--glow': f.light, '--n': slot }}>
              <div className={styles.card}>
                {/* lights off: the lamp overhead and the light it washes down */}
                <span className={styles.lamp} aria-hidden="true" />
                <a
                  href={f.href}
                  className={styles.link}
                  aria-label={f.name}
                  ref={(el) => (scrollState.cards[slot] = el)}
                  onPointerEnter={() => !rotate && startHoverFlip(slot)}
                  onPointerDown={onDown(slot)}
                  onPointerMove={onMove}
                  onPointerUp={releaseTurn}
                  onPointerCancel={releaseTurn}
                  onClick={(e) => rotate && e.preventDefault()} // free-rotate: cards are for turning, not links
                  draggable={false}
                />
              </div>
              <div className={styles.info}>
                <p className={styles.name}>{f.name}</p>
                <p className={styles.volume}>{f.volume}</p>
                <p className={styles.price}>{formatPrice(f.price, f.currency)}</p>
              </div>
            </li>
          )
        })}
      </ul>

      <nav className={styles.pager} aria-label="Products">
        <button type="button" className={styles.step} onClick={() => step(-1)} disabled={active === 0}>
          Prev
        </button>
        <span className={styles.bars}>
          {FLAVOURS.map((f, i) => (
            <button
              key={f.id}
              type="button"
              className={styles.bar}
              aria-label={`Product ${i + 1}`}
              aria-current={i === active || undefined}
              onClick={() => step(i - active)}
            />
          ))}
        </span>
        <button
          type="button"
          className={styles.step}
          onClick={() => step(1)}
          disabled={active === FLAVOURS.length - 1}
        >
          Next
        </button>

        {/* hover flip on / off; off lets you grab a can and turn it */}
        <button type="button" className={styles.mode} aria-pressed={!rotate} onClick={toggleRotate}>
          <span className={styles.switch} aria-hidden="true" />
          {rotate ? 'Drag a can to rotate' : 'Flip on hover'}
        </button>
      </nav>
    </section>
  )
}
