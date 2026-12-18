import { pageMeta, JsonLd, faqLd } from '@/lib/seo'
import Navbar from '@/components/layout/Navbar/Navbar'
import Footer from '@/components/layout/Footer/Footer'
import Faq from '@/components/sections/Faq/Faq'
import Newsletter from '@/components/sections/Newsletter/Newsletter'
import { FAQ } from '@/data/faq'

export const metadata = pageMeta({
  title: 'FAQ: Cold Brew, Caffeine and Orders',
  description:
    'Answers to common questions about Upshift performance cold brew: flavours, ingredients, caffeine, subscriptions, team orders and storage.',
  path: '/faq',
})

export default function FaqPage() {
  return (
    <>
      <Navbar />
      <main id="main">
        <JsonLd data={faqLd(FAQ)} />
        <Faq page />
        <Newsletter />
      </main>
      <Footer />
    </>
  )
}
