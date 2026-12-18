/**
 * "They can confirm." — one slide per flavour: the big scene, the person's portrait, and
 * their words.
 *
 * PLACEHOLDER COPY: these names and quotes are written to show the layout. They are not
 * real customer reviews; swap in genuine, approved quotes before this goes live.
 *
 *   image  the full-bleed scene
 *   tone   its colour in lights-off mode (a dark duotone, from the can in the story)
 *   mini   the portrait beside the quote (also the thumbnail bottom-right)
 *   flavour  which can the card top-right shows (index into FLAVOURS)
 */
export const TESTIMONIALS = [
  {
    name: 'Maya R.',
    role: 'Product Designer, Amsterdam',
    quote: 'Real coffee, no crash. One can before stand-up and the whole morning just clicks.',
    image: '/images/testimonials/team.webp',
    mini: '/images/testimonials/mini-original-black.webp',
    flavour: 0,
    tone: '#a23a40', // Original Black red
  },
  {
    name: 'Daniel K.',
    role: 'Head of Sales, Berlin',
    quote: 'Toasted Vanilla is how our team starts every pitch day. Smooth, steady, done.',
    image: '/images/testimonials/meeting.webp',
    mini: '/images/testimonials/mini-toasted-vanilla.webp',
    flavour: 1,
    tone: '#b47a3a', // Toasted Vanilla amber
  },
  {
    name: 'Sam T.',
    role: 'Midfielder & Architect, London',
    quote: 'Smooth Mocha on the desk, Smooth Mocha after training. Nothing gets done until I’ve had my Upshift.',
    image: '/images/testimonials/desk.webp',
    mini: '/images/testimonials/mini-smooth-mocha.webp',
    flavour: 2,
    tone: '#a8877c', // Smooth Mocha blush
  },
]
