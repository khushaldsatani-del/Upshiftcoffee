import { pageMeta } from '@/lib/seo'
import Navbar from '@/components/layout/Navbar/Navbar'
import Footer from '@/components/layout/Footer/Footer'
import Support from '@/components/sections/Support/Support'
import Credits from '@/components/sections/Credits/Credits'

export const metadata = pageMeta({
  title: 'Contact and Support',
  description:
    'Contact Upshift support about an order, our cold brew, subscriptions or team deliveries. Send us a message and a real person will reply.',
  path: '/support',
})

export default function SupportPage() {
  return (
    <>
      <Navbar />
      <main id="main">
        <Support />
        <Credits />
      </main>
      <Footer />
    </>
  )
}
