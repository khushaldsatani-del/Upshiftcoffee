import { preload } from 'react-dom'
import Navbar from '@/components/layout/Navbar/Navbar'
import Loader from '@/components/ui/Loader/Loader'
import { FLAVOURS } from '@/data/flavours'
import ScrollStage from '@/components/layout/ScrollStage/ScrollStage'
import Hero from '@/components/sections/Hero/Hero'
import ProductSection from '@/components/sections/ProductSection/ProductSection'
import ProductLineup from '@/components/sections/ProductLineup/ProductLineup'
import PourSection from '@/components/sections/PourSection/PourSection'
import Slogan from '@/components/sections/Slogan/Slogan'
import Testimonials from '@/components/sections/Testimonials/Testimonials'
import Faq from '@/components/sections/Faq/Faq'
import Newsletter from '@/components/sections/Newsletter/Newsletter'
import Footer from '@/components/layout/Footer/Footer'

export default function Home() {
  // start the hero can's model while the scripts are still on their way (the loader's own
  // download then picks up this same request)
  preload(FLAVOURS[0].model, { as: 'fetch', crossOrigin: 'anonymous' })
  return (
    <>
      <Loader />
      <Navbar />
      <main id="main">
        <ScrollStage>
          <Hero />
          <ProductSection />
          <ProductLineup />
        </ScrollStage>
        <PourSection />
        <Slogan />
        <Testimonials />
        <Faq />
        <Newsletter />
      </main>
      <Footer />
    </>
  )
}
