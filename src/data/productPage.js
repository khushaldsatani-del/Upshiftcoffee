/**
 * Product page copy. Everything marked PLACEHOLDER needs the real wording / numbers
 * (the stats especially: they must match what's on the can before this goes live).
 * The sequence photos show an Original Black can; they're used on every flavour for now.
 */
export const PERFORMANCE = {
  kicker: 'High quality',
  title: 'Built for performance',
  // the pour photo, per flavour. position: the photo's crop; torch: where the lights-off
  // beam rests (fractions).
  photos: {
    'original-black': {
      image: '/images/product/pour-office.webp',
      alt: 'Upshift Original Black poured over ice at the office',
      position: '50% 50%',
      torch: [0.53, 0.42],
    },
    // cropped in on the can and glass, with soft table added on the right (under the panel)
    'toasted-vanilla': {
      image: '/images/product/pour-vanilla.webp',
      alt: 'Upshift Toasted Vanilla poured into a glass on a desk',
      position: '50% 76%',
      torch: [0.42, 0.5],
    },
    'smooth-mocha': {
      image: '/images/product/pour-mocha.webp',
      alt: 'Upshift Smooth Mocha poured over ice at the office',
      position: '34% 50%', // (phones: keeps the stream and cup in view)
      torch: [0.36, 0.48],
    },
  },
  // PLACEHOLDER copy
  text: 'Open one before the big meeting. Another before the afternoon slump. Real cold brew that keeps you sharp, waiting in your fridge for the moment you need it.',
  // PLACEHOLDER numbers: confirm against the label
  stats: [
    { value: 200, unit: 'mg', label: 'Natural caffeine' },
    { value: 355, unit: 'ml', label: 'Per can' },
    { value: 0, unit: 'g', label: 'Sugar added' },
  ],
}

// One line per picture. The pictures form a diagonal chain, corners touching: as you
// scroll, the next rises from the bottom-left into the middle while the current one shrinks
// away to the top-right; each line lights up while its picture is in the middle.
export const SEQUENCE = [
  { line: 'Natural Energy', image: '/images/beans/bean.webp', alt: 'A roasted coffee bean', bean: true },
  { line: 'Enhanced Focus', image: '/images/product/portrait.webp', alt: 'A woman holding a can of Upshift by the water cooler' },
  { line: 'Shift Up, Fast', image: '/images/product/desk.webp', alt: 'A man at his desk drinking Upshift' },
]

// PLACEHOLDER: the real nutrition table and ingredient list go here
export const PANEL_EXTRAS = [
  { title: 'Nutrition Facts', text: 'The full nutrition facts are printed on every can.' },
  { title: 'Ingredients', text: 'Cold brew coffee and clean ingredients. The full list is printed on every can.' },
]
export const GUARANTEE = ['Satisfaction guarantee.', 'We stand behind every can.', 'Not happy? Get in touch and we’ll make it right.']
