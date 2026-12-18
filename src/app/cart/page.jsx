import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import Navbar from '@/components/layout/Navbar/Navbar'
import Footer from '@/components/layout/Footer/Footer'
import PolicyPage from '@/components/sections/PolicyPage/PolicyPage'
import styles from './cart.module.css'

export const metadata = pageMeta({
  title: 'Cart',
  description: 'Your Upshift cart.',
  path: '/cart',
  noindex: true,
})

// (no shop backend yet: the cart is always empty)
export default function Cart() {
  return (
    <>
      <Navbar />
      <main id="main">
        <PolicyPage
          title="Your cart"
          body={['Your cart is empty. Pick a flavour and it will wait for you here.']}
        >
          <Link href="/shop" className={styles.cta}>
            Shop all flavours
          </Link>
        </PolicyPage>
      </main>
      <Footer />
    </>
  )
}
