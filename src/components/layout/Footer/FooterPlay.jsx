'use client'

import { useEffect, useRef } from 'react'
import Matter from 'matter-js'
import styles from './Footer.module.css'

const { Bodies, Body, Composite, Constraint, Engine, Events, Query, Vertices } = Matter

/**
 * Lights off: the footer is a dark floor under one warm lamp, and everything on it is a toy.
 *  - The letters of "Upshift" drop into place with a bounce, then the three cans, a
 *    handful of beans, dark chocolate and vanilla flowers tumble in and pile up around them.
 *  - Grab anything and throw it; a tap makes it jump. Thrown things knock letters loose.
 *  - Left alone for a few seconds, loose letters hop back and the word is whole again.
 * Physics by matter-js, drawn on one 2D canvas. Letter shapes come from the real wordmark's
 * glyphs, so things land on the letters themselves, not on boxes around them.
 *
 *   word    the wordmark element: its letters' places, size and font are read from it
 *   active  run only while the footer is on screen
 */
const STEP = 1000 / 60
const BEANS = 16
const REST = 3500 // ms untouched before the letters go home
const HOP = 850 // ms of a letter's jump home
const WAKE = 9 // impact speed that knocks a letter loose
const LETTER = 2 // collision category of the letters
const MAX_SPEED = 48 // px per step, so nothing flies through a wall
const CANS = ['original-black', 'toasted-vanilla', 'smooth-mocha'].map((id) => `/images/cans/${id}.webp`)
// the bean photos lie at an angle; `turn` brings their long axis level (see config/product.js)
const BEAN_PHOTOS = [
  { src: '/images/beans/bean.webp', turn: 40.3, length: 688 },
  { src: '/images/beans/bean-back.webp', turn: 45.3, length: 742 },
]

// chocolate is heavy and lands with a thud; flowers are light and flutter down.
// size: width as a share of the letters' font size; fit: how much of the outline is solid
const EXTRAS = [
  {
    kind: 'chocolate',
    srcs: ['/images/chocolate/chunk-a.webp', '/images/chocolate/chunk-b.webp'],
    count: [5, 3], // desktop, phone
    size: 0.25,
    fit: 0.96,
    body: { density: 0.002, friction: 0.5, restitution: 0.2 },
  },
  {
    kind: 'flower',
    srcs: ['/images/flowers/flower-a.webp', '/images/flowers/flower-b.webp'],
    count: [5, 3],
    size: 0.32,
    fit: 0.74, // petals overlap things a little, like real ones
    body: { density: 0.0004, friction: 0.6, restitution: 0.15, frictionAir: 0.045 },
  },
]

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const easeOut = (t) => 1 - (1 - t) ** 3

/** A fall that ends in two small bounces (0 → 1). */
function bounce(t) {
  if (t < 0.55) return (t / 0.55) ** 2
  if (t < 0.83) return 1 - 0.1 * (1 - ((t - 0.69) / 0.14) ** 2)
  return 1 - 0.025 * (1 - ((t - 0.915) / 0.085) ** 2)
}

/**
 * One glyph as a picture and a set of boxes that follow its silhouette.
 * x / y are the glyph's pen position (left edge, baseline) in footer pixels.
 */
function makeLetter(ch, x, y, font, fontSize, dpr) {
  const pad = Math.ceil(fontSize * 0.12)
  const c = document.createElement('canvas')
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.font = font
  const m = ctx.measureText(ch)
  const left = Math.ceil(m.actualBoundingBoxLeft) + pad
  const up = Math.ceil(m.actualBoundingBoxAscent) + pad
  const w = left + Math.ceil(m.actualBoundingBoxRight) + pad
  const h = up + Math.ceil(m.actualBoundingBoxDescent) + pad
  c.width = Math.ceil(w * dpr)
  c.height = Math.ceil(h * dpr)
  ctx.scale(dpr, dpr)
  ctx.font = font
  const paint = ctx.createLinearGradient(0, pad, 0, h - pad)
  paint.addColorStop(0, '#fff3df')
  paint.addColorStop(1, '#dcc4a2')
  ctx.fillStyle = paint
  ctx.fillText(ch, left, up)

  // scan the picture in bands; each filled run becomes one box
  const px = ctx.getImageData(0, 0, c.width, c.height)
  const band = Math.max(4, h / 26)
  const parts = []
  for (let by = 0; by < h; by += band) {
    const row = Math.min(c.height - 1, Math.round((by + band / 2) * dpr))
    let start = -1
    for (let i = 0; i <= c.width; i++) {
      const solid = i < c.width && px.data[(row * c.width + i) * 4 + 3] > 120
      if (solid && start < 0) start = i
      if (!solid && start >= 0) {
        const run = (i - start) / dpr
        if (run > 2) parts.push(Bodies.rectangle(x - left + start / dpr + run / 2, y - up + by + band / 2, run, band + 0.5))
        start = -1
      }
    }
  }
  const body = Body.create({ parts, friction: 0.5, frictionAir: 0.008, restitution: 0.3 })
  body.parts.forEach((p) => (p.collisionFilter.category = LETTER))
  return {
    kind: 'letter',
    body,
    img: c,
    w,
    h,
    // from the body's centre of mass to the picture's top-left corner
    ox: x - left - body.position.x,
    oy: y - up - body.position.y,
    home: { x: body.position.x, y: body.position.y },
    state: 'drop', // drop → home → loose → hop → home
  }
}

/**
 * A cut-out photo as a toy: its solid shape is the outline of the picture itself.
 * Returns the body and where the picture sits from the body's centre.
 */
function makeCutout(img, w, fit, options) {
  const h = (w * img.height) / img.width
  const c = document.createElement('canvas')
  c.width = 48
  c.height = Math.round((48 * h) / w)
  const ctx = c.getContext('2d')
  ctx.drawImage(img, 0, 0, c.width, c.height)
  const { data } = ctx.getImageData(0, 0, c.width, c.height)
  const points = []
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (data[(y * c.width + x) * 4 + 3] > 120) points.push({ x: ((x + 0.5) * w) / c.width, y: ((y + 0.5) * h) / c.height })
  const outline = Vertices.hull(points)
  const centre = Vertices.centre(outline)
  const body = Body.create({ ...options, vertices: Vertices.scale(outline, fit, fit, centre), position: { x: 0, y: 0 } })
  return { body, w, h, ox: -centre.x, oy: -centre.y }
}

export default function FooterPlay({ active, word }) {
  const canvas = useRef()
  const run = useRef({ active })

  useEffect(() => {
    run.current.active = active
    run.current.wake?.()
  }, [active])

  useEffect(() => {
    const st = run.current
    const el = canvas.current
    const footer = el.parentElement
    const ctx = el.getContext('2d')
    let alive = true
    let raf = 0
    let last = 0
    let left = 0 // time not yet simulated
    let engine = null
    let items = []
    let photos = null
    let W = 0
    let H = 0
    let dpr = 1
    let born = 0 // when this scene started (scene time, ms)
    let time = 0 // scene time: stops while the footer is off screen
    let touched = -1e9 // last time someone played
    let played = false // nothing knocks the letters over until someone plays
    let drag = null
    const lamp = { x: 0.5, y: 0.35, tx: 0.5, ty: 0.35 }

    const setMask = (body, mask) => body.parts.forEach((p) => (p.collisionFilter.mask = mask))
    const loosen = (it) => {
      if (it.kind !== 'letter' || it.state === 'loose') return
      it.state = 'loose'
      setMask(it.body, 0xffffffff)
      if (it.body.isStatic) Body.setStatic(it.body, false)
      Body.setVelocity(it.body, { x: 0, y: 0 })
    }

    const build = () => {
      const wordEl = word.current
      const box = el.getBoundingClientRect()
      if (!wordEl || !photos || box.width < 10) return
      W = box.width
      H = box.height
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      el.width = Math.round(W * dpr)
      el.height = Math.round(H * dpr)
      drag = null
      items = []
      played = false
      born = time
      touched = -1e9
      engine = Engine.create({ positionIterations: 8, velocityIterations: 6 })
      engine.gravity.y = 1.15

      // the room: floor just above the copyright line, walls, and a lid far above
      const line = footer.querySelector('[data-bottom]')
      const floor = line ? line.getBoundingClientRect().top - box.top - 4 : H - 24
      const T = 600
      const solid = { isStatic: true, friction: 0.7, restitution: 0.2 }
      Composite.add(engine.world, [
        Bodies.rectangle(W / 2, floor + T / 2, W + T * 2, T, solid),
        Bodies.rectangle(-T / 2, 0, T, H * 6, solid),
        Bodies.rectangle(W + T / 2, 0, T, H * 6, solid),
        Bodies.rectangle(W / 2, -H * 1.6 - T / 2, W + T * 2, T, solid),
      ])

      // the letters, exactly where the real wordmark has them
      const cs = getComputedStyle(wordEl)
      const fontSize = parseFloat(cs.fontSize)
      const font = `${cs.fontWeight} ${fontSize}px ${cs.fontFamily}`
      ctx.font = font
      const fm = ctx.measureText('U')
      const lineH = parseFloat(cs.lineHeight)
      const spans = [...wordEl.children]
      spans.forEach((span, i) => {
        const r = span.getBoundingClientRect()
        const padTop = parseFloat(getComputedStyle(span).paddingTop) || 0
        const base =
          r.top - box.top + padTop + (lineH - fm.fontBoundingBoxAscent - fm.fontBoundingBoxDescent) / 2 + fm.fontBoundingBoxAscent
        const it = makeLetter(span.textContent, r.left - box.left, base, font, fontSize, dpr)
        it.delay = i * 110
        Body.setStatic(it.body, true)
        Body.setPosition(it.body, { x: it.home.x, y: it.home.y - H * 1.2 })
        items.push(it)
      })

      // three cans and a handful of beans, waiting above the screen
      const canH = clamp(fontSize * 0.52, 80, 240)
      photos.cans.forEach((img, i) => {
        const w = (canH * img.width) / img.height
        const body = Bodies.rectangle(W * (0.22 + i * 0.28), -canH, w * 0.96, canH * 0.97, {
          chamfer: { radius: w * 0.13 },
          density: 0.0016,
          friction: 0.4,
          restitution: 0.32,
          angle: (Math.random() - 0.5) * 1.6,
        })
        items.push({ kind: 'can', body, img, w, h: canH, delay: 1500 + i * 260, state: 'wait' })
      })
      const count = W < 768 ? 8 : BEANS
      const long = clamp(fontSize * 0.13, 22, 56)
      for (let i = 0; i < count; i++) {
        const photo = photos.beans[i % 2]
        const L = long * (0.8 + Math.random() * 0.4)
        const body = Bodies.circle(0, 0, L / 2, { density: 0.001, friction: 0.35, restitution: 0.42 }, 12)
        Body.scale(body, 1, 0.68)
        Body.setPosition(body, { x: W * (0.06 + Math.random() * 0.88), y: -long * 2 })
        Body.setAngle(body, Math.random() * 6.28)
        items.push({ kind: 'bean', body, img: photo.img, turn: photo.turn, scale: L / photo.length, delay: 1700 + i * 75, state: 'wait' })
      }
      for (const x of photos.extras) {
        const n = x.count[W < 768 ? 1 : 0]
        for (let i = 0; i < n; i++) {
          const img = x.imgs[i % x.imgs.length]
          const size = clamp(fontSize * x.size, 34, 130) * (0.85 + Math.random() * 0.3)
          const toy = makeCutout(img, size, x.fit, x.body)
          Body.setPosition(toy.body, { x: W * (0.08 + ((i + Math.random() * 0.8) / n) * 0.84), y: -size * 1.5 })
          Body.setAngle(toy.body, Math.random() * 6.28)
          // chocolate drops in with the beans; the flowers drift down last, on top
          items.push({ ...toy, kind: x.kind, img, delay: (x.kind === 'flower' ? 3000 : 1900) + i * 190, state: 'wait' })
        }
      }
      const byBody = new Map(items.map((it) => [it.body, it]))
      items.forEach((it) => it.kind === 'letter' && Composite.add(engine.world, it.body))

      // a hard enough hit knocks a letter out of the word (once someone has started playing)
      Events.on(engine, 'collisionStart', (e) => {
        if (!played) return
        for (const p of e.pairs) {
          const a = byBody.get(p.bodyA.parent)
          const b = byBody.get(p.bodyB.parent)
          if (!a || !b) continue
          const [letter, other] = a.state === 'home' ? [a, b] : [b, a]
          if (letter.state !== 'home' || other.state === 'home') continue
          const need = other.kind === 'bean' || other.kind === 'flower' ? WAKE * 2.6 : WAKE
          if (other.body.speed > need) letter.hit = { x: other.body.velocity.x * 0.45, y: other.body.velocity.y * 0.45 }
        }
      })
    }

    const at = (e) => {
      const r = el.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const pick = (p) => {
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]
        if (it.state === 'wait' || it.state === 'drop') continue
        if (Query.point([it.body], p).length) return it
      }
      return null
    }

    const simulate = () => {
      time += STEP
      const age = time - born
      const letters = items.filter((it) => it.kind === 'letter').map((it) => it.body)
      for (const it of items) {
        if (it.state === 'wait' && age > it.delay) {
          it.state = 'loose'
          Composite.add(engine.world, it.body)
          Body.setAngularVelocity(it.body, (Math.random() - 0.5) * 0.12)
        } else if (it.state === 'drop') {
          const k = clamp((age - it.delay) / 950, 0, 1)
          Body.setPosition(it.body, { x: it.home.x, y: it.home.y - (1 - bounce(k)) * H * 1.2 })
          if (k >= 1) it.state = 'home'
        } else if (it.state === 'hop') {
          const k = clamp((time - it.from.t) / HOP, 0, 1)
          if (time >= it.from.t) {
            const e = easeOut(k)
            const up = Math.sin(Math.PI * k) * H * 0.14
            Body.setPosition(it.body, {
              x: it.from.x + (it.home.x - it.from.x) * e,
              y: it.from.y + (it.home.y - it.from.y) * e - up,
            })
            Body.setAngle(it.body, it.from.a * (1 - e))
          }
          if (k >= 1) {
            it.state = 'home'
            setMask(it.body, 0xffffffff)
            // whatever was lying where the letter lands pops up out of it, passing through
            // the letters until it's clear of them (or it would be stuck inside the word)
            for (const toy of items) {
              if (toy.kind === 'letter' || toy.state !== 'loose' || toy.ghost) continue
              if (!Query.collides(it.body, [toy.body]).some((hit) => hit.depth > 5)) continue
              toy.ghost = true
              setMask(toy.body, 0xffffffff ^ LETTER)
              Body.setVelocity(toy.body, { x: (Math.random() - 0.5) * 5, y: -16 - Math.random() * 3 })
            }
          }
        } else if (it.ghost) {
          if (!letters.some((l) => Query.collides(it.body, [l]).length)) {
            it.ghost = false
            setMask(it.body, 0xffffffff)
          }
        }
        if (it.hit) {
          const v = it.hit
          it.hit = null
          loosen(it)
          Body.setVelocity(it.body, v)
        }
      }

      // quiet for a while: the loose letters hop home, one after another
      if (!drag && time - touched > REST) {
        let n = 0
        for (const it of items) {
          if (it.kind !== 'letter' || it.state !== 'loose') continue
          const b = it.body
          const a = Math.atan2(Math.sin(b.angle), Math.cos(b.angle)) // the short way round
          Body.setAngle(b, a)
          it.from = { x: b.position.x, y: b.position.y, a, t: time + n++ * 120 }
          it.state = 'hop'
          setMask(b, 0)
          Body.setStatic(b, true)
        }
      }

      Engine.update(engine, STEP)
      for (const { body, state } of items) {
        if (state !== 'loose') continue
        if (body.speed > MAX_SPEED) {
          const k = MAX_SPEED / body.speed
          Body.setVelocity(body, { x: body.velocity.x * k, y: body.velocity.y * k })
        }
        // safety net: anything squeezed out of the room drops back in from above
        if (body.position.y > H + 400 || body.position.x < -300 || body.position.x > W + 300) {
          Body.setPosition(body, { x: W * (0.2 + Math.random() * 0.6), y: -200 })
          Body.setVelocity(body, { x: 0, y: 0 })
        }
      }
    }

    const draw = () => {
      lamp.x += (lamp.tx - lamp.x) * 0.06
      lamp.y += (lamp.ty - lamp.y) * 0.06
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, W, H)
      for (const it of items) {
        if (it.state === 'wait') continue
        const { position, angle } = it.body
        ctx.save()
        ctx.translate(position.x, position.y)
        ctx.rotate(angle)
        if (it.ox !== undefined) ctx.drawImage(it.img, it.ox, it.oy, it.w, it.h)
        else if (it.kind === 'can') ctx.drawImage(it.img, -it.w / 2, -it.h / 2, it.w, it.h)
        else {
          ctx.rotate((it.turn * Math.PI) / 180)
          const w = it.img.width * it.scale
          const h = it.img.height * it.scale
          ctx.drawImage(it.img, -w / 2, -h / 2, w, h)
        }
        ctx.restore()
      }
      // the lamp: things fall into shadow away from it, and it warms the wall behind them
      const x = lamp.x * W
      const y = lamp.y * H
      const R = Math.max(W, H)
      ctx.globalCompositeOperation = 'source-atop'
      const shade = ctx.createRadialGradient(x, y, R * 0.08, x, y, R * 0.8)
      shade.addColorStop(0, 'rgba(8,4,2,0)')
      shade.addColorStop(1, 'rgba(8,4,2,0.8)')
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'destination-over'
      const glow = ctx.createRadialGradient(x, y, 0, x, y, R * 0.6)
      glow.addColorStop(0, '#2b1910')
      glow.addColorStop(0.5, '#150c08')
      glow.addColorStop(1, '#0a0605')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, W, H)
    }

    const frame = (now) => {
      raf = 0
      if (!alive || !st.active || !engine) return
      left += Math.min(100, now - last)
      last = now
      while (left >= STEP) {
        simulate()
        left -= STEP
      }
      draw()
      raf = requestAnimationFrame(frame)
    }
    st.wake = () => {
      if (!st.active || raf || !engine) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }

    // grab, throw, tap
    const onDown = (e) => {
      if (e.button || e.target.closest('a, button') || !engine) return
      const p = at(e)
      const it = pick(p)
      if (!it) return
      e.preventDefault() // no text selection while playing
      played = true
      touched = time
      loosen(it)
      const b = it.body
      const hook = Constraint.create({
        pointA: p,
        bodyB: b,
        pointB: { x: p.x - b.position.x, y: p.y - b.position.y },
        length: 0.01,
        stiffness: 0.12,
        damping: 0.1,
      })
      Composite.add(engine.world, hook)
      drag = { it, hook, id: e.pointerId, start: p, moved: 0 }
      footer.style.cursor = 'grabbing'
    }
    const onMove = (e) => {
      const p = at(e)
      lamp.tx = clamp(p.x / W, 0, 1)
      lamp.ty = clamp(p.y / H, 0, 1)
      if (drag && e.pointerId === drag.id) {
        drag.hook.pointA = p
        drag.moved = Math.max(drag.moved, Math.hypot(p.x - drag.start.x, p.y - drag.start.y))
        touched = time
      } else if (!drag && e.pointerType === 'mouse' && e.target instanceof Element && footer.contains(e.target)) {
        footer.style.cursor = !e.target.closest('a, button') && pick(p) ? 'grab' : ''
      }
    }
    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      Composite.remove(engine.world, drag.hook)
      // a tap, not a drag: it jumps
      if (drag.moved < 6) {
        Body.setVelocity(drag.it.body, { x: (Math.random() - 0.5) * 6, y: -15 })
        Body.setAngularVelocity(drag.it.body, (Math.random() - 0.5) * 0.25)
      }
      drag = null
      touched = time
      footer.style.cursor = ''
    }
    // on touch screens, swiping on a toy moves the toy; swiping anywhere else scrolls
    const onTouch = (e) => {
      const t = e.touches[0]
      if (drag || (t && !e.target.closest('a, button') && pick(at(t)))) e.preventDefault()
    }

    footer.addEventListener('pointerdown', onDown)
    footer.addEventListener('touchstart', onTouch, { passive: false })
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)

    let ro = null
    Promise.all([
      Promise.all(CANS.map(loadImage)),
      Promise.all(BEAN_PHOTOS.map(async (b) => ({ ...b, img: await loadImage(b.src) }))),
      Promise.all(EXTRAS.map(async (x) => ({ ...x, imgs: await Promise.all(x.srcs.map(loadImage)) }))),
      document.fonts?.ready,
    ]).then(([cans, beans, extras]) => {
      if (!alive) return
      photos = { cans, beans, extras }
      // (re)build the scene at the footer's size; a burst of resizes rebuilds once
      let timer = 0
      let was = ''
      ro = new ResizeObserver(() => {
        const key = `${Math.round(footer.clientWidth)}x${Math.round(footer.clientHeight)}`
        if (key === was) return
        was = key
        clearTimeout(timer)
        timer = setTimeout(() => {
          if (!alive) return
          build()
          st.wake()
        }, 150)
      })
      ro.observe(footer)
    })

    return () => {
      alive = false
      st.wake = null
      cancelAnimationFrame(raf)
      ro?.disconnect()
      footer.style.cursor = ''
      footer.removeEventListener('pointerdown', onDown)
      footer.removeEventListener('touchstart', onTouch)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [word])

  return <canvas ref={canvas} className={styles.play} aria-hidden="true" />
}
