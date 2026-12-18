// Run from the website folder: node scripts/make-og-images.mjs
// Social share images (1200x630) for the site and each flavour, from our own photos.
import sharp from 'sharp'

const W = 1200
const H = 630
const items = [
  { out: 'home', src: 'public/images/shop/original-black-wide.webp', zoom: 1.5, title: 'Performance Cold Brew', sub: 'Real coffee. Sustained energy. Clear focus.' },
  { out: 'original-black', src: 'public/images/shop/original-black-wide.webp', zoom: 1.5, title: 'Original Black', sub: 'Performance Cold Brew' },
  { out: 'toasted-vanilla', src: 'public/images/shop/toasted-vanilla-wide.webp', zoom: 1.45, title: 'Toasted Vanilla', sub: 'Performance Cold Brew' },
  { out: 'smooth-mocha', src: 'public/images/shop/smooth-mocha-wide.webp', zoom: 1.45, title: 'Smooth Mocha', sub: 'Performance Cold Brew' },
  { out: 'teams', src: 'public/images/teams/drawer.webp', zoom: 1, title: 'Upshift for Teams', sub: 'Cases delivered to your office, recurring, invoiced.' },
]
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

for (const it of items) {
  const m = await sharp(it.src).metadata()
  // crop the middle (the wide shop photos carry extra wall all round)
  const cw = Math.round(m.width / it.zoom)
  const ch = Math.round(Math.min(m.height / it.zoom, (cw * H) / W))
  const photo = await sharp(it.src)
    .extract({ left: Math.round((m.width - cw) / 2), top: Math.round((m.height - ch) / 2), width: cw, height: ch })
    .resize(W, H, { fit: 'cover' })
    .toBuffer()
  const overlay = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#0b0605" stop-opacity="0.82"/><stop offset="0.55" stop-color="#0b0605" stop-opacity="0.25"/><stop offset="1" stop-color="#0b0605" stop-opacity="0"/>
    </linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    <text x="64" y="120" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="64" fill="#fff" letter-spacing="-2">Upshift</text>
    <text x="64" y="470" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="58" fill="#fff" letter-spacing="1">${esc(it.title.toUpperCase())}</text>
    <text x="64" y="530" font-family="Georgia, serif" font-size="30" fill="#f3e9e0">${esc(it.sub)}</text>
  </svg>`)
  await sharp(photo).composite([{ input: overlay }]).jpeg({ quality: 82, mozjpeg: true }).toFile(`public/og/${it.out}.jpg`)
  console.log(it.out)
}
