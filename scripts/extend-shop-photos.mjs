// Run from the website folder: node scripts/extend-shop-photos.mjs
// Each shop photo gets P of extra wall on every side, so it can ease back past full size on
// the product page: the wall's colour (heavily softened, so nothing touching the edge smears
// outwards), darkening a little as it goes, like studio light falling off. The photo's outer
// band melts into it, so there's no seam.
import sharp from 'sharp'

const P = 0.18
const F = 70 // px of the photo that melt into the wall
const items = [['original-black-tall', 'original-black'], ['toasted-vanilla', 'toasted-vanilla'], ['smooth-mocha', 'smooth-mocha']]

const blur = (arr, n, r) => {
  const o = new Float32Array(n * 3)
  for (let i = 0; i < n; i++)
    for (let q = 0; q < 3; q++) {
      let s = 0, c = 0
      for (let d = -r; d <= r; d += 2) { s += arr[Math.min(n - 1, Math.max(0, i + d)) * 3 + q]; c++ }
      o[i * 3 + q] = s / c
    }
  return o
}

for (const [src, id] of items) {
  const { data, info } = await sharp(`public/images/shop/${src}.webp`).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const W = info.width, H = info.height, PW = Math.round(W * P), PH = Math.round(H * P), OW = W + 2 * PW, OH = H + 2 * PH
  const px = (x, y, q) => data[(y * W + x) * 3 + q]
  const band = (n, get) => {
    const a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { let s = 0; for (let d = 1; d < 30; d++) s += get(i, d, q); a[i * 3 + q] = s / 29 }
    return a
  }
  const raw = {
    top: band(W, (i, d, q) => px(i, d, q)), bottom: band(W, (i, d, q) => px(i, H - 1 - d, q)),
    left: band(H, (i, d, q) => px(d, i, q)), right: band(H, (i, d, q) => px(W - 1 - d, i, q)),
  }
  const soft = {}
  for (const k in raw) { const n = raw[k].length / 3; soft[k] = blur(blur(blur(raw[k], n, 160), n, 160), n, 160) }
  const out = Buffer.alloc(OW * OH * 3)
  for (let Y = 0; Y < OH; Y++)
    for (let X = 0; X < OW; X++) {
      const x = X - PW, y = Y - PH, cx = Math.min(W - 1, Math.max(0, x)), cy = Math.min(H - 1, Math.max(0, y)), o = (Y * OW + X) * 3
      const dx = x < 0 ? -x / PW : x >= W ? (x - W + 1) / PW : 0
      const dy = y < 0 ? -y / PH : y >= H ? (y - H + 1) / PH : 0
      // the wall colour here: each nearby edge's softened colour, weighted by closeness
      const wl = x < 0 ? 1 : Math.max(0, 1 - x / F) ** 2, wr = x >= W ? 1 : Math.max(0, 1 - (W - 1 - x) / F) ** 2
      const wt = y < 0 ? 1 : Math.max(0, 1 - y / F) ** 2, wb = y >= H ? 1 : Math.max(0, 1 - (H - 1 - y) / F) ** 2
      const sum = wl + wr + wt + wb
      const wall = (q) => (sum ? (soft.left[cy * 3 + q] * wl + soft.right[cy * 3 + q] * wr + soft.top[cx * 3 + q] * wt + soft.bottom[cx * 3 + q] * wb) / sum : 0)
      if (!dx && !dy) {
        const m = Math.min(x, W - 1 - x, y, H - 1 - y)
        if (m >= F) { for (let q = 0; q < 3; q++) out[o + q] = px(x, y, q); continue }
        const a = Math.pow(1 - m / F, 1.6)
        for (let q = 0; q < 3; q++) out[o + q] = Math.round(px(x, y, q) * (1 - a) + wall(q) * a)
        continue
      }
      const dim = 1 - 0.3 * Math.min(1, Math.hypot(dx, dy))
      const g = (Math.random() - 0.5) * 4
      for (let q = 0; q < 3; q++) out[o + q] = Math.max(0, Math.min(255, Math.round(wall(q) * dim + g)))
    }
  await sharp(out, { raw: { width: OW, height: OH, channels: 3 } }).webp({ quality: 86 }).toFile(`public/images/shop/${id}-wide.webp`)
  await sharp(`public/images/shop/${src}-front.webp`)
    .extend({ top: PH, bottom: PH, left: PW, right: PW, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile(`public/images/shop/${id}-wide-front.webp`)
  console.log(id, OW, OH)
}
