export const VARIETY_PACK = {
  id: 'variety-pack',
  name: 'Variety Pack',
  size: '12 pack',
  price: 47.99,
  currency: 'EUR',
  image: '/images/products/variety-pack.png',
  imageAlt: 'Upshift Toasted Vanilla, Original Black and Smooth Mocha cans',
  href: '/shop', // (no page of its own: the bundle isn't sold separately yet)
}

export const formatPrice = (value, currency) =>
  new Intl.NumberFormat('en-IE', { style: 'currency', currency }).format(value)
