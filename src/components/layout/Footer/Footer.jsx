'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { gsap, useGSAP } from '@/lib/gsap'
import { useTheme } from '@/store/useTheme'
import styles from './Footer.module.css'

// lights off: the wordmark becomes toys to grab and throw (loaded only when needed)
const FooterPlay = dynamic(() => import('./FooterPlay'), { ssr: false })

const COLUMNS = [
  { title: 'Shop', links: [['All products', '/shop']] },
  { title: 'Company', links: [['Delivery & Returns', '/delivery'], ['FAQ', '/faq'], ['Support', '/support']] },
  {
    title: 'Stay in touch',
    // TODO: real profile links
    links: [['Instagram', '#', true], ['TikTok', '#', true], ['Facebook', '#', true], ['LinkedIn', '#', true]],
  },
]

/**
 * The footer, like the reference: three link columns on the right
 * half, and the Upshift wordmark set edge to edge across the bottom. The wordmark rises
 * in letter by letter as the footer comes up.
 */
export default function Footer() {
  const root = useRef()
  // lights off and on screen: the toys run
  const dark = useTheme((s) => s.dark)
  const [lit, setLit] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setLit(e.isIntersecting), { threshold: 0.35 })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])
  // set the wordmark exactly edge to edge, whatever the screen and the font's metrics
  const word = useRef()
  useEffect(() => {
    const el = word.current
    const fit = () => {
      el.style.fontSize = '100px'
      const w = el.scrollWidth + 5 // the last letter's ink runs past its box (tight letter-spacing)
      if (w > 5) el.style.fontSize = `${(100 * el.parentElement.clientWidth) / w}px`
    }
    fit()
    document.fonts?.ready.then(fit)
    const ro = new ResizeObserver(fit)
    ro.observe(el.parentElement)
    return () => ro.disconnect()
  }, [])

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.from(root.current.querySelectorAll('[data-letter]'), {
        yPercent: 100,
        duration: 1.3,
        ease: 'expo.out',
        stagger: 0.06,
        scrollTrigger: { trigger: root.current, start: 'top 60%' },
      })
      gsap.from(root.current.querySelectorAll('[data-col]'), {
        y: 24,
        opacity: 0,
        duration: 1,
        ease: 'expo.out',
        stagger: 0.08,
        scrollTrigger: { trigger: root.current, start: 'top 75%' },
      })
    },
    { scope: root },
  )

  return (
    <footer ref={root} className={styles.footer} data-lit={lit || undefined}>
      {dark && <FooterPlay active={lit} word={word} />}
      <div className={styles.top}>
        <nav className={styles.cols} aria-label="Footer">
          {COLUMNS.map((col) => (
            <div key={col.title} data-col className={styles.col}>
              <h2 className={styles.colTitle}>{col.title}</h2>
              <ul>
                {col.links.map(([label, href, external]) => (
                  <li key={label}>
                    <a href={href} className={styles.link} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
                      {label}
                      {external && <span aria-hidden="true"> ↗</span>}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className={styles.word}>
        <p ref={word} className={styles.wordmark} aria-label="Upshift">
          {[...'Upshift'].map((ch, i) => (
            <span key={i} className={styles.mask} aria-hidden="true">
              <span data-letter className={styles.letter} style={{ '--n': i }}>
                {ch}
              </span>
            </span>
          ))}
        </p>
      </div>

      <div className={styles.bottom} data-bottom>
        <p>© {new Date().getFullYear()} Upshift. All rights reserved.</p>
        <p>Your day. Your Upshift.</p>
      </div>
    </footer>
  )
}
