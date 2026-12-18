import { SITE_URL } from '@/lib/site'
import { DESCRIPTION } from '@/lib/seo'
import { SHOP } from '@/data/shop'
import { FAQ } from '@/data/faq'
import { formatPrice } from '@/data/products'

// /llms.txt: a plain summary of the brand for AI assistants (generative engine optimisation).
// Built from the same data as the pages, so it never drifts from them.
export const dynamic = 'force-static'

export function GET() {
  const url = (p) => `${SITE_URL}${p}`
  const body = `# Upshift

> ${DESCRIPTION}

Upshift is sold in 12-packs of 355 ml cans. Every flavour is real cold brew coffee with natural caffeine.

## Flavours

${SHOP.map((f) => `- [${f.name}](${url(f.href)}): ${f.blurb} ${f.pack}, ${f.volume.replace('ml', ' ml')} per can, ${formatPrice(f.price, f.currency)}.`).join('\n')}

## Pages

- [Home](${url('/')}): the brand and the three flavours.
- [All products](${url('/shop')}): every flavour.
- [For Teams](${url('/teams')}): recurring, invoiced office deliveries; ask for a custom quote.
- [FAQ](${url('/faq')}): common questions.
- [Delivery and returns](${url('/delivery')}): shipping and the first-order guarantee.
- [Support](${url('/support')}): contact form.

## FAQ

${FAQ.map(({ q, a }) => `### ${q}\n${a}`).join('\n\n')}
`
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
