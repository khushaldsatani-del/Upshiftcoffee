import { pageMeta } from '@/lib/seo'
import Navbar from '@/components/layout/Navbar/Navbar'
import Footer from '@/components/layout/Footer/Footer'
import PolicyPage from '@/components/sections/PolicyPage/PolicyPage'
import Newsletter from '@/components/sections/Newsletter/Newsletter'
import { DELIVERY } from '@/data/policies'

export const metadata = pageMeta({
  title: 'Delivery and returns',
  description:
    'How Upshift cold brew orders are shipped and tracked, and how to get a refund or replacement if your first order isn’t right.',
  path: '/delivery',
})

export default function Delivery() {
  return (
    <>
      <Navbar />
      <main id="main">
        <PolicyPage title={DELIVERY.title} body={DELIVERY.body} />
        <Newsletter />
      </main>
      <Footer />
    </>
  )
}
