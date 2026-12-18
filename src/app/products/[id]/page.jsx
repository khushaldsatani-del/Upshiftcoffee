import { notFound } from 'next/navigation'
import Navbar from '@/components/layout/Navbar/Navbar'
import Footer from '@/components/layout/Footer/Footer'
import ProductView from '@/components/sections/ProductDetails/ProductView'
import { SHOP } from '@/data/shop'
import { breadcrumbLd, JsonLd, pageMeta, productLd } from '@/lib/seo'

export const dynamicParams = false

export function generateStaticParams() {
  return SHOP.map((f) => ({ id: f.id }))
}

export async function generateMetadata({ params }) {
  const { id } = await params
  const f = SHOP.find((s) => s.id === id)
  if (!f) return {}
  return pageMeta({
    title: `${f.name} Performance Cold Brew`,
    description: `Upshift ${f.name}: ${f.blurb} ${f.pack}, ${f.volume.replace('ml', ' ml')} cans.`,
    path: f.href,
    image: `/og/${f.id}.jpg`,
  })
}

export default async function Product({ params }) {
  const { id } = await params
  const f = SHOP.find((s) => s.id === id)
  if (!f) notFound()
  return (
    <>
      <Navbar />
      <main id="main">
        <JsonLd
          data={[
            productLd(f),
            breadcrumbLd([
              ['Home', '/'],
              ['All products', '/shop'],
              [f.name, f.href],
            ]),
          ]}
        />
        <ProductView id={id} />
      </main>
      <Footer />
    </>
  )
}
