import { CanvasTexture, SRGBColorSpace } from 'three'

const BLUR_PX = [0, 4, 10, 22] // per blur level, at 512px texture width
const W = 512
const H = Math.round(W * 1.32)
export const PAPER_PAD = 0.14 // transparent margin (fraction of paper width) so blurred edges fade
export const PAPER_ASPECT = H / W // sheet height / width (without padding)
// Where the sheet's edges sit inside the padded texture, in UV units.
export const PAPER_PAD_UV = [PAPER_PAD / (1 + PAPER_PAD * 2), PAPER_PAD / (PAPER_ASPECT + PAPER_PAD * 2)]

// Small seeded RNG so every variant looks the same on each load.
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

function drawDocument(ctx, variant) {
  const rand = rng(variant * 977 + 13)
  ctx.fillStyle = '#f1f3f7' // cool white paper
  ctx.fillRect(0, 0, W, H)

  const ink = (a) => `rgba(45, 50, 65, ${a * 0.85})`
  const m = 48
  let y = 70

  // heading
  ctx.fillStyle = ink(0.55)
  ctx.fillRect(m + 80, y, W - m * 2 - 160, 9)
  y += 34
  ctx.fillStyle = ink(0.35)
  ctx.fillRect(m + 140, y, W - m * 2 - 280, 6)
  y += 40

  if (variant === 1) {
    // seal / logo circle
    ctx.strokeStyle = ink(0.5)
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(W - m - 30, 70, 22, 0, Math.PI * 2)
    ctx.stroke()
  }

  // paragraphs: rows of small "words" so it reads like printed text
  while (y < H - 90) {
    const lines = 3 + Math.floor(rand() * 5)
    for (let i = 0; i < lines && y < H - 90; i++) {
      const last = i === lines - 1
      const lineEnd = m + (W - m * 2) * (last ? 0.3 + rand() * 0.4 : 0.92 + rand() * 0.08)
      let x = m
      ctx.fillStyle = ink(0.3 + rand() * 0.15)
      while (x < lineEnd) {
        const word = 10 + rand() * 38
        ctx.fillRect(x, y, Math.min(word, lineEnd - x), 4)
        x += word + 6
      }
      y += 12
    }
    y += 16
  }

  // signature line
  ctx.fillStyle = ink(0.4)
  ctx.fillRect(m, H - 60, 140, 3)
}

/** Paper texture with transparent padding; blur level softens content AND edges. */
export function createPaperTexture(variant, blurLevel) {
  const padPx = Math.round(W * PAPER_PAD)
  const canvas = document.createElement('canvas')
  canvas.width = W + padPx * 2
  canvas.height = H + padPx * 2

  const paper = document.createElement('canvas')
  paper.width = W
  paper.height = H
  drawDocument(paper.getContext('2d'), variant)

  const ctx = canvas.getContext('2d')
  ctx.filter = BLUR_PX[blurLevel] ? `blur(${BLUR_PX[blurLevel]}px)` : 'none'
  ctx.drawImage(paper, padPx, padPx)

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return { texture: tex, aspect: canvas.height / canvas.width }
}
