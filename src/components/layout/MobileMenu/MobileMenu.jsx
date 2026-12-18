'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLenis } from 'lenis/react'
import { gsap } from '@/lib/gsap'
import { NAV_LEFT, NAV_RIGHT, NAV_MORE } from '@/data/navigation'
import styles from './MobileMenu.module.css'

/**
 * Phones: the navbar keeps only the logo and the lights switch; everything else lives behind
 * this menu button, in a full-screen panel (big links, then the small ones). It closes on a
 * link, on Escape, or on a new page, and gives the focus back to the button.
 */
export default function MobileMenu({ cartCount = 0 }) {
  const [open, setOpen] = useState(false)
  const panel = useRef()
  const button = useRef()
  const pathname = usePathname()
  const lenis = useLenis()

  // (phones) the navbar gets a frosted bar once the page has scrolled, so it stays readable
  useEffect(() => {
    const html = document.documentElement
    const onScroll = () => (html.dataset.scrolled = window.scrollY > 8 ? '1' : '')
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // close on a new page
  const [shownFor, setShownFor] = useState(pathname)
  if (shownFor !== pathname) {
    setShownFor(pathname)
    setOpen(false)
  }

  useEffect(() => {
    const html = document.documentElement
    html.dataset.menu = open ? 'open' : ''
    if (open) {
      lenis?.stop()
      document.body.style.overflow = 'hidden'
      const links = panel.current.querySelectorAll('[data-item]')
      gsap.fromTo(links, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.05, delay: 0.12 })
      links[0]?.focus({ preventScroll: true })
      const onKey = (e) => e.key === 'Escape' && setOpen(false)
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }
    lenis?.start()
    document.body.style.overflow = ''
  }, [open, lenis])

  const close = () => {
    setOpen(false)
    button.current?.focus({ preventScroll: true })
  }

  const big = [...NAV_LEFT, ...NAV_RIGHT, { label: `Cart (${cartCount})`, href: '/cart' }]

  return (
    <>
      <button
        ref={button}
        type="button"
        className={styles.button}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen(!open)}
      >
        <span className={styles.bars} data-open={open || undefined} aria-hidden="true">
          <span />
          <span />
        </span>
      </button>

      <div
        ref={panel}
        id="mobile-menu"
        className={styles.panel}
        data-open={open || undefined}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open || undefined}
      >
        <nav aria-label="Menu">
          <ul className={styles.big}>
            {big.map((l) => (
              <li key={l.href} className={styles.mask}>
                <Link data-item href={l.href} onClick={close} aria-current={pathname === l.href ? 'page' : undefined}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className={styles.small}>
            {NAV_MORE.map((l) => (
              <li key={l.href} className={styles.mask}>
                <Link data-item href={l.href} onClick={close}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  )
}
