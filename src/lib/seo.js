import { SITE_URL } from '@/lib/site'

export const BRAND = 'Upshift'
export const TAGLINE = 'Performance Cold Brew'
export const DESCRIPTION =
  'Upshift is a performance cold brew in a can: real cold brew coffee and clean ingredients, crafted for sustained energy, focus and mental clarity. Three flavours: Original Black, Toasted Vanilla and Smooth Mocha.'

// (the home page's: under 160 characters, so search results show all of it)
export const HOME_DESCRIPTION =
  'Upshift is performance cold brew in a can: real coffee and clean ingredients for steady energy and focus. Original Black, Toasted Vanilla and Smooth Mocha.'

export const abs = (path) => new URL(path, SITE_URL).toString()

/**
 * A page's metadata: title, description, canonical URL, and matching Open Graph / X cards
 * (Next replaces the whole openGraph object per page, so each page sets all of it).
 */
export function pageMeta({
  title,
  description = DESCRIPTION,
  path = '/',
  image = '/og/home.jpg',
  noindex = false,
}) {
  const full = title ? `${title} | ${BRAND}` : `${BRAND} — ${TAGLINE} for Energy and Focus`
  return {
    title: title ?? { absolute: full },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: BRAND,
      locale: 'en_IE',
      url: path,
      title: full,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: full }],
    },
    twitter: { card: 'summary_large_image', title: full, description, images: [image] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  }
}

/** Structured data for search engines and AI assistants (schema.org, as JSON-LD). */
export function JsonLd({ data }) {
  // (`<` escaped so the JSON can never close the script tag)
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

export const organizationLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': abs('/#organization'),
  name: BRAND,
  url: abs('/'),
  logo: abs('/og/home.jpg'),
  description: DESCRIPTION,
})

export const websiteLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': abs('/#website'),
  name: BRAND,
  url: abs('/'),
  description: DESCRIPTION,
  publisher: { '@id': abs('/#organization') },
  inLanguage: 'en',
})

export const breadcrumbLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: abs(path),
  })),
})

// (price is the site's current PLACEHOLDER price; no availability until the shop sells)
export const productLd = (f) => ({
  '@context': 'https://schema.org',
  '@type': 'Product',
  '@id': abs(`${f.href}#product`),
  name: `${BRAND} ${f.name} ${TAGLINE}`,
  description: f.blurb,
  image: [abs(`/og/${f.id}.jpg`), abs(f.can)],
  brand: { '@type': 'Brand', name: BRAND },
  sku: `UPSHIFT-${f.id.toUpperCase()}-12`,
  category: 'Ready-to-drink cold brew coffee',
  size: `${f.pack}, ${f.volume} per can`,
  url: abs(f.href),
  offers: {
    '@type': 'Offer',
    price: f.price.toFixed(2),
    priceCurrency: f.currency,
    url: abs(f.href),
    seller: { '@id': abs('/#organization') },
  },
})

export const faqLd = (faq) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
})

export const productListLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: `${BRAND} flavours`,
  itemListElement: items.map((f, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    url: abs(f.href),
    name: `${BRAND} ${f.name}`,
  })),
})
