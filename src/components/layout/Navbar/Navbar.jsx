import Link from 'next/link'
import { NAV_LEFT, NAV_RIGHT } from '@/data/navigation'
import ThemeToggle from '@/components/ui/ThemeToggle/ThemeToggle'
import MobileMenu from '@/components/layout/MobileMenu/MobileMenu'
import styles from './Navbar.module.css'

/** Desktop: links left, logo centre, lights + account + cart right. Phones: logo, lights, menu. */
export default function Navbar({ cartCount = 0 }) {
  return (
    <header className={styles.navbar}>
      <nav className={`${styles.group} ${styles.links}`} aria-label="Primary">
        {NAV_LEFT.map((l) => (
          <Link key={l.href} href={l.href} className={styles.link}>
            {l.label}
          </Link>
        ))}
      </nav>

      <Link href="/" className={styles.logo} aria-label="Upshift home" data-logo>
        Upshift<sup>®</sup>
      </Link>

      <div className={`${styles.group} ${styles.right}`}>
        <ThemeToggle />
        <nav className={`${styles.group} ${styles.links}`} aria-label="Account">
          {NAV_RIGHT.map((l) => (
            <Link key={l.href} href={l.href} className={styles.link}>
              {l.label}
            </Link>
          ))}
          <Link href="/cart" className={styles.link}>
            Cart ({cartCount})
          </Link>
        </nav>
        <MobileMenu cartCount={cartCount} />
      </div>
    </header>
  )
}
