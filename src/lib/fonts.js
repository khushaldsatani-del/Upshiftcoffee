import { Inter_Tight, Instrument_Sans, Source_Serif_4 } from 'next/font/google'

// UI sans (nav, card, body)
export const sans = Inter_Tight({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
})

// Headline: Instrument Sans – closest free match to the reference's regular grotesk
export const display = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-display',
  display: 'swap',
})


// Wordmark serif (closest free match to the can's "Upshift" lettering)
export const serif = Source_Serif_4({
  subsets: ['latin'],
  axes: ['opsz'], // variable weight + optical size
  variable: '--font-serif',
  display: 'swap',
})
