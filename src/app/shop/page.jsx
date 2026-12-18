import { pageMeta, JsonLd, productListLd, breadcrumbLd } from '@/lib/seo'
import Navbar from '@/components/layout/Navbar/Navbar'
import Footer from '@/components/layout/Footer/Footer'
import ShopStack from '@/components/sections/ShopStack/ShopStack'
import { SHOP } from '@/data/shop'

export const metadata = pageMeta({
  title: 'Shop Performance Cold Brew',
  description:
    'Shop Upshift performance cold brew: Original Black, Toasted Vanilla and Smooth Mocha, in 12-packs of 355 ml cans.',
  path: '/shop',
})

export default function Shop() {
  return (
    <>
      <Navbar />
      <main id="main">
        <JsonLd
          data={[
            productListLd(SHOP),
            breadcrumbLd([
              ['Home', '/'],
              ['All products', '/shop'],
            ]),
          ]}
        />
        <h1 className="visually-hidden">All products</h1>
        <ShopStack />
      </main>
      <Footer />
    </>
  )
}
