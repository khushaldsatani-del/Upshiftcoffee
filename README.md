# Upshift — 3D scroll website

Next.js (App Router, server-rendered for SEO) + React Three Fiber. No UI code yet: design comes next.

## Stack (installed)
| Purpose | Library |
|---|---|
| Framework, Node server rendering, SEO | next 16, react 19 |
| 3D rendering | three, @react-three/fiber |
| 3D helpers (GLTF loading, lighting, loaders) | @react-three/drei |
| Scroll animation | gsap + ScrollTrigger, @gsap/react |
| Smooth scrolling | lenis |
| Shared state (canvas ↔ HTML) | zustand |
| Debug tweak panel (dev) | leva |
| Model compression (dev) | @gltf-transform/cli |
| Lint / format (dev) | eslint + eslint-config-next, prettier |

## Scripts
```bash
npm run dev             # http://localhost:3000
npm run build && npm start   # production Node server
npm run lint
npm run format
npm run optimize:model  # raw-assets/models/*.raw.glb → public/models/*.glb
```

## Structure
```
public/models/original-black.glb   optimized can model (3.2 MB, meshopt + webp)
public/images/cans/<flavour>/      front/back photos
public/images/renders/             Blender angle renders
raw-assets/models/                 original 22.5 MB export (not served)
src/
  app/          layout.jsx (metadata), page.jsx, robots.js, sitemap.js, globals.css
  components/   canvas/ layout/ sections/ ui/ providers/   (empty, ready for design)
  config/ data/ hooks/ store/ styles/                      (empty)
  lib/site.js   site URL from NEXT_PUBLIC_SITE_URL
```

## SEO
- Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SITE_URL` to the live domain.
- Page titles/descriptions: `export const metadata` in each `page.jsx`.
- Add every new page to `src/app/sitemap.js`.
- 3D/scroll components must be client components (`'use client'`); keep text content in
  server components so search engines read it.
