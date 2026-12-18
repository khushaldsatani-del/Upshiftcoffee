import Navbar from '@/components/layout/Navbar/Navbar'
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
  return (
    <>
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
