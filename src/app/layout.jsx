import Script from 'next/script'
import SmoothScroll from '@/components/providers/SmoothScroll'
import { display, sans, serif } from '@/lib/fonts'
import { SITE_URL } from '@/lib/site'
import { BRAND, HOME_DESCRIPTION, JsonLd, organizationLd, pageMeta, websiteLd } from '@/lib/seo'
import { THEME_KEY } from '@/store/useTheme'
import './globals.css'

const THEME_SCRIPT = `try{if(localStorage.getItem('${THEME_KEY}')==='dark'){var r=document.documentElement;r.dataset.theme='dark';r.style.colorScheme='dark'}}catch(e){}`

export const metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMeta({ path: '/', description: HOME_DESCRIPTION }),
  // (the home page's title; other pages get "<their title> | Upshift")
  title: {
    default: `${BRAND} — Performance Cold Brew for Energy and Focus`,
    template: `%s | ${BRAND}`,
  },
  description: HOME_DESCRIPTION,
  applicationName: BRAND,
  keywords: [
    'cold brew',
    'canned cold brew',
    'performance coffee',
    'coffee for focus',
    'natural caffeine',
    'Upshift',
  ],
  category: 'food & drink',
  robots: { index: true, follow: true },
}

export const viewport = {
  themeColor: '#e5e2df',
}

export default function RootLayout({ children }) {
  return (
    // (the inline script may set data-theme before React loads: hence suppressHydrationWarning)
    <html
      lang="en"
      className={`${sans.variable} ${display.variable} ${serif.variable}`}
      suppressHydrationWarning
    >
      <body>
        {/* lights off survives a refresh: applied before the page shows, so no flash */}
        <Script id="theme" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        <JsonLd data={[organizationLd(), websiteLd()]} />
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  )
}
