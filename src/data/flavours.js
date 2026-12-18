/**
 * Flavours shown in the product section (one box each in the switcher).
 * Copy comes from each can's own label; price is a placeholder until the shop exists.
 */
export const FLAVOURS = [
  {
    id: 'original-black',
    name: 'Original Black',
    title: ['Original', 'Black'],
    kicker: 'Real Coffee Drink',
    subtitle: ['Performance', 'Cold Brew'],
    facts: [
      { label: 'Bold Cold Brew', text: 'Made with real coffee & clean ingredients' },
      { label: 'Sustained Energy', text: 'Crafted for focus and mental clarity' },
    ],
    pack: '12 pack',
    volume: '355ml', // per can, as printed on the label
    price: 45.99,
    currency: 'EUR',
    model: '/models/original-black.glb',
    box: '/images/products/original-black-tile.webp', // square tile: the whole can, centred, like the reference
    thumb: '/images/products/original-black-card.webp', // studio shot for the card and box
    color: '#c3001b', // section background, top of the gradient
    light: '#ff2a40', // lights-off rim light + glow, matched to the can
    href: '/products/original-black',
  },
  {
    id: 'toasted-vanilla',
    name: 'Toasted Vanilla',
    title: ['Toasted', 'Vanilla'],
    kicker: 'Real Coffee Drink',
    subtitle: ['Performance', 'Cold Brew'],
    facts: [
      { label: 'Cold Brew Coffee', text: 'With natural energy & focus support' },
      { label: 'Upward Motion', text: 'Made to keep you moving up all day' },
    ],
    pack: '12 pack',
    volume: '355ml', // per can, as printed on the label
    price: 45.99,
    currency: 'EUR',
    model: '/models/toasted-vanilla.glb',
    box: '/images/products/toasted-vanilla-tile.webp', // square tile: the whole can, centred, like the reference
    thumb: '/images/products/toasted-vanilla-card.webp', // studio shot for the card and box
    color: '#cf5a1e', // the can's toasted orange
    light: '#ff9a3c', // amber light
    href: '/products/toasted-vanilla',
  },
  {
    id: 'smooth-mocha',
    name: 'Smooth Mocha',
    title: ['Smooth', 'Mocha'],
    kicker: 'Real Coffee Drink',
    subtitle: ['Performance', 'Cold Brew'],
    facts: [
      { label: 'Cold Brew Coffee', text: 'With natural energy & focus support' },
      { label: 'Upward Motion', text: 'Made to keep you moving up all day' },
    ],
    pack: '12 pack',
    volume: '355ml', // per can, as printed on the label
    price: 45.99,
    currency: 'EUR',
    model: '/models/smooth-mocha.glb',
    box: '/images/products/smooth-mocha-tile.webp', // square tile: the whole can, centred, like the reference
    thumb: '/images/products/smooth-mocha-card.webp', // studio shot for the card and box
    color: '#c48b7b', // the can's blush cream, a shade deeper so the white text reads
    light: '#f6c8b8', // blush light for the cream can
    href: '/products/smooth-mocha',
  },
]
