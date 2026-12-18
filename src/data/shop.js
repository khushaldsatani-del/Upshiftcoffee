import { FLAVOURS } from '@/data/flavours'

/**
 * The All products page: one full-screen photo per flavour, in scroll order.
 *   photo  the scene; front: just the cans cut out of it, laid on top so the big title
 *          sits behind them (same frame, so the two always line up)
 *   can    the small can on the card
 *   blurb  the product panel's description (PLACEHOLDER copy until the real text is in)
 *   focus  the part of the photo kept in view on phones; crop: the same on wide screens
 *          (the photos have extra wall all round, so they can ease back past full size)
 */
// (in the extended photos: 18% of extra wall on every side, see scripts/extend-shop-photos.mjs)
const FOCUS = { 'original-black': '44.9% 50%', 'toasted-vanilla': '55.1% 50%', 'smooth-mocha': '50.7% 50%' }

const BLURB = {
  'original-black': 'Bold cold brew, black, made with real Arabica coffee and clean ingredients. Natural caffeine for sustained focus and clarity.',
  'toasted-vanilla': 'Cold brew coffee with natural notes of toasted vanilla. Natural caffeine for steady energy that keeps you in motion.',
  'smooth-mocha': 'Cold brew coffee with smooth, natural mocha notes. Natural caffeine for steady energy that keeps you in motion.',
}
export const SHIPPING = 'Buy two or more cases and get free shipping.' // PLACEHOLDER offer

// the point the photo grows from / eases back towards
const CROP = { 'original-black': '50% 58%' }

export const SHOP = FLAVOURS.map((f) => ({
  ...f,
  photo: `/images/shop/${f.id}-wide.webp`,
  front: `/images/shop/${f.id}-wide-front.webp`,
  can: `/images/cans/${f.id}.webp`,
  blurb: BLURB[f.id],
  focus: FOCUS[f.id],
  crop: CROP[f.id] ?? '50% 50%',
}))
