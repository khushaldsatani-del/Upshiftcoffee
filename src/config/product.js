import { CAN } from './hero'
import { scrollState } from '@/store/scrollState'

/**
 * Where the can ends up once the product section has covered the hero, matching the
 * reference: right of centre, tilted with its lid toward the viewer, after two spins.
 * x / y are the can's centre as fractions of the viewport; height is the can height
 * as a fraction of the viewport height.
 */
export const PRODUCT_POSE = {
  desktop: { x: 0.735, y: 0.465, height: 0.46 }, // measured from the reference (can about half the screen tall)
  mobile: { x: 0.6, y: 0.53, height: 0.4 },
  rotation: [0.24, 0.12, -0.12], // tilt toward viewer, slight turn, lean right
  spins: 2, // full turns while travelling
  midTilt: 0.32, // extra lean at the middle of the move
  midLift: 0.12, // arc upward mid-move (can heights)
  midZ: 0.5, // comes toward the camera mid-move (world units)
  smoothing: 7, // extra easing on top of Lenis; higher = tighter to the scroll
}

// Lights off in the product section: the studio dims, rim light in the flavour's own colour
// (FLAVOURS[].light) wraps the can's edges from behind, and a cool light falls from above.
export const PRODUCT_DARK = {
  environment: 0.3,
  key: 0.08,
  rimLeft: 4,
  rimRight: 5,
  top: 1.6,
  topColor: '#dde7ff',
}

/**
 * The range section ("3 products"): each card holds a can standing upright, front on.
 *   canHeight  can height as a fraction of the card's height
 *   canY       can centre, as a fraction down the card
 *   rotation   standing pose (slight tilt shows the lid, turned so the logo faces you)
 *   flips      forward flips while the can drops from the showcase into its card
 *   drift      how far it swings out toward the viewer mid-flight (world units)
 */
export const LINEUP = {
  canHeight: 0.6,
  canY: 0.53,
  rotation: [-0.05, 0.42, 0],
  flips: 1,
  drift: 0.6,
  // hovering a card: its can hops up and flips end over end, landing back on its base
  flipTime: 1.15, // seconds
  flipLift: 0.24, // how high it hops (can heights)
  // the glossy floor: a faint mirror image of the can, fading out below its base
  reflection: 0.22, // strength
  reflectionDepth: 0.32, // how far down it fades out (can heights)
}

/** A card's hover flip right now: turn 0 → 1 (eased), lift 0 → 1 → 0. */
export function hoverFlip(slot, now) {
  const k = Math.min(1, Math.max(0, (now - scrollState.hover[slot]) / LINEUP.flipTime))
  const turn = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2
  return { turn, lift: Math.sin(Math.PI * k) }
}

/**
 * Free-rotate mode: drag a can to turn it any way; let go and it keeps turning, slowing
 * down. Switch the mode off and every can eases back to face you.
 *   speed     radians per pixel dragged
 *   friction  how quickly a released spin slows (per second)
 *   settle    how quickly the cans return when the mode is switched off
 */
export const FREE_ROTATE = { speed: 0.011, friction: 2.6, settle: 4 }

// The can being dragged in free-rotate mode: { slot, x, y, at } (null when none).
let grab = null

/** Pick up a card's can (pointer down). */
export function grabTurn(slot, x, y) {
  const t = scrollState.turn[slot]
  t.held = true
  t.vx = t.vy = 0
  grab = { slot, x, y, at: performance.now() }
}

/** Turn the held can with the pointer: sideways turns it round, up/down tips it. */
export function moveTurn(x, y) {
  if (!grab) return
  const t = scrollState.turn[grab.slot]
  const dx = (x - grab.x) * FREE_ROTATE.speed
  const dy = (y - grab.y) * FREE_ROTATE.speed
  const now = performance.now()
  const dt = Math.max(0.008, (now - grab.at) / 1000)
  t.y += dx
  t.x += dy
  t.vy = t.vy * 0.5 + (dx / dt) * 0.5 // remember the throw for when it's let go
  t.vx = t.vx * 0.5 + (dy / dt) * 0.5
  grab = { ...grab, x, y, at: now }
}

/** Let go: it keeps the spin it was thrown with (none if it was held still). */
export function releaseTurn() {
  if (!grab) return
  const t = scrollState.turn[grab.slot]
  t.held = false
  if (performance.now() - grab.at > 80) t.vx = t.vy = 0
  grab = null
}

/** Free-rotate mode on/off (on = hover flip off). */
export function setFreeRotate(on) {
  scrollState.rotate = on
}

/** Advance every card can's free rotation by one frame (call once per frame). */
export function stepTurns(delta) {
  const TAU = Math.PI * 2
  const ease = (from, to, k) => to + (from - to) * Math.exp(-k * delta)
  for (const t of scrollState.turn) {
    if (t.held) continue
    if (scrollState.rotate) {
      t.y += t.vy * delta
      t.x += t.vx * delta
      const slow = Math.exp(-FREE_ROTATE.friction * delta)
      t.vx *= slow
      t.vy *= slow
    } else {
      // back to the resting pose, the short way round
      t.vx = t.vy = 0
      t.y = ease(t.y, Math.round(t.y / TAU) * TAU, FREE_ROTATE.settle)
      t.x = ease(t.x, Math.round(t.x / TAU) * TAU, FREE_ROTATE.settle)
    }
  }
}

/** Start a card's hover flip (ignored while it's still in the air). */
export function startHoverFlip(slot) {
  const now = performance.now() / 1000
  if (now - scrollState.hover[slot] > LINEUP.flipTime) scrollState.hover[slot] = now
}

/**
 * Lighting in the range section.
 *   light mode: the studio's front light, softened a little for the standing cans
 *   lights off: the room goes dark; each card gets its own lamp overhead (drawn in CSS),
 *   and the cans are lit from above, falling into shadow toward the base
 */
export const LINEUP_LIGHT = { environment: 0.78, key: 0.55 }
export const LINEUP_DARK = { environment: 0.5, top: 1.5, topColor: '#fff0dc' }

/** Where a lineup card's can goes, in the canvas' world units (null if no card yet). */
export function cardPose(card, canvas, size, px) {
  if (!card) return null
  const r = card.getBoundingClientRect()
  const c = canvas.getBoundingClientRect()
  const cx = r.left - c.left + r.width / 2
  const cy = r.top - c.top + r.height * LINEUP.canY
  return {
    x: (cx - size.width / 2) * px,
    y: (size.height / 2 - cy) * px,
    canH: r.height * LINEUP.canHeight * px,
    onScreen: r.bottom > c.top - 50 && r.top < c.bottom + 50,
  }
}

/**
 * A flavour pick plays in order: the title changes first, then (after `lead` seconds) the
 * background sweeps across while the can turns and swaps model half-way through it.
 * Scrolling back up, the can dissolves back into Original Black from `backToRed` (eased
 * travel progress): half-way, where it spins fastest, so the change isn't noticed.
 */
export const SWITCH = { lead: 0.3, backToRed: 0.5 }

export function productPose(width, height) {
  const L = width < 768 ? PRODUCT_POSE.mobile : PRODUCT_POSE.desktop
  const canH = height * L.height
  return { x: width * L.x, y: height * L.y, canH, canW: (canH * CAN.rawDiameter) / CAN.rawHeight }
}

/**
 * Coffee beans in the product section, traced bean-by-bean from the reference
 * (2000×1030 frame, cross-checked against the close-up):
 *   x / y  centre, as viewport fractions
 *   s      bean length, as a fraction of viewport height
 *   a      angle of the bean's long axis on screen (degrees, counter-clockwise from →)
 *   w      width vs the photo's own (1 = seen face-on; ~0.75 = turned toward edge-on)
 *   z      depth (+ = in front; beans may pass behind the can); f mirrors the photo
 *   img    which photo: 0 = crease side, 1 = rounded back
 */
export const BEANS = [
  { x: 0.353, y: 0.037, s: 0.046, a: 41, w: 1.04, z: -0.1, img: 1 },
  { x: 0.488, y: 0.049, s: 0.05, a: 103, w: 0.88, z: -0.15, f: 1, img: 0 },
  { x: 0.531, y: 0.115, s: 0.09, a: 10.5, w: 0.94, z: 0.1, img: 1 },
  { x: 0.353, y: 0.175, s: 0.046, a: -9, w: 0.84, z: 0, f: 1, img: 0 },
  { x: 0.39, y: 0.213, s: 0.052, a: -25, w: 0.72, z: -0.1, img: 0 },
  { x: 0.419, y: 0.3, s: 0.049, a: 17, w: 1.07, z: 0.05, f: 1, img: 1 },
  { x: 0.567, y: 0.192, s: 0.051, a: -15, w: 0.79, z: -0.05, img: 0 },
  { x: 0.575, y: 0.242, s: 0.075, a: 57, w: 0.84, z: 0.1, f: 1, img: 0 },
  { x: 0.586, y: 0.274, s: 0.075, a: -64, w: 0.81, z: -0.45, img: 1 },
  { x: 0.512, y: 0.28, s: 0.057, a: 101, w: 0.74, z: -0.1, f: 1, img: 0 },
  { x: 0.543, y: 0.404, s: 0.043, a: -3, w: 0.84, z: 0, img: 1 },
  { x: 0.547, y: 0.484, s: 0.045, a: -21, w: 0.84, z: 0.05, f: 1, img: 0 },
  { x: 0.878, y: 0.654, s: 0.051, a: 118, w: 0.79, z: 0, img: 0 },
  { x: 0.831, y: 0.762, s: 0.06, a: -21, w: 0.79, z: -0.35, f: 1, img: 1 },
  { x: 0.878, y: 0.872, s: 0.052, a: 23, w: 0.9, z: -0.05, img: 1 },
  { x: 0.744, y: 0.891, s: 0.046, a: 96, w: 0.73, z: 0.05, f: 1, img: 0 },
  { x: 0.64, y: 0.917, s: 0.049, a: 96, w: 0.81, z: 0, img: 1 },
]

// The bean photos (trimmed, transparent), measured from their alpha: size in px, the
// bean's centre, its length/thickness along its long axis, and that axis' angle (↗ = +).
// BEANS pick one with `img`: 0 = crease side, 1 = rounded back.
// aspect: the item's width / length on screen when w = 1 (beans: the reference's 0.712)
export const BEAN_IMAGES = [
  { url: '/images/beans/bean.webp', width: 640, height: 611, centre: [319.8, 312], length: 688, thickness: 490, angle: 40.3, aspect: 0.712 },
  { url: '/images/beans/bean-back.webp', width: 636, height: 640, centre: [318.4, 321.3], length: 742, thickness: 466, angle: 45.3, aspect: 0.712 },
]

/**
 * Vanilla orchids that fly in with the beans for Toasted Vanilla only (layout traced from
 * the reference). Same fields as BEANS; s is the flower's width as a fraction of
 * viewport height. The photos are whole cards (no axis), so length = width.
 */
export const FLOWERS = [
  // traced from the Toasted Vanilla reference: one at the end of the title, one beside the
  // can, the rest scattered down the right edge among the beans
  { x: 0.557, y: 0.147, s: 0.085, a: -18, w: 1, z: 0.05, img: 0 },
  { x: 0.509, y: 0.4, s: 0.075, a: 72, w: 0.6, z: 0.1, img: 1 },
  { x: 0.95, y: 0.6, s: 0.11, a: 22, w: 1, z: 0, img: 0, f: 1 },
  { x: 0.83, y: 0.795, s: 0.1, a: -12, w: 0.95, z: 0.05, img: 1 },
  { x: 0.933, y: 0.93, s: 0.075, a: 78, w: 0.55, z: 0.1, img: 1, f: 1 },
]
export const FLOWER_IMAGES = [
  { url: '/images/flowers/flower-a.webp', width: 640, height: 565, centre: [320, 282.5], length: 640, thickness: 565, angle: 0, aspect: 565 / 640 },
  { url: '/images/flowers/flower-b.webp', width: 640, height: 605, centre: [320, 302.5], length: 640, thickness: 605, angle: 0, aspect: 605 / 640 },
]


/**
 * Dark chocolate pieces that fly in with the beans for Smooth Mocha only, placed like the
 * reference: one by the end of the title, one beside the can, the rest down the right and
 * along the bottom (one tucked half behind the can). Same fields as FLOWERS.
 */
export const CHOCOLATES = [
  { x: 0.537, y: 0.276, s: 0.09, a: -14, w: 1, z: 0.05, img: 0 },
  { x: 0.594, y: 0.463, s: 0.07, a: 18, w: 0.95, z: 0.1, img: 1 },
  { x: 0.914, y: 0.59, s: 0.075, a: 38, w: 1, z: 0, img: 0, f: 1 },
  { x: 0.655, y: 0.69, s: 0.05, a: -20, w: 0.9, z: -0.4, img: 1 },
  { x: 0.968, y: 0.81, s: 0.085, a: -28, w: 1, z: 0.05, img: 1, f: 1 },
  { x: 0.713, y: 0.9, s: 0.08, a: 52, w: 0.95, z: 0.1, img: 0 },
]
export const CHOCOLATE_IMAGES = [
  { url: '/images/chocolate/chunk-a.webp', width: 512, height: 376, centre: [256, 188], length: 512, thickness: 376, angle: 0, aspect: 376 / 512 },
  { url: '/images/chocolate/chunk-b.webp', width: 512, height: 415, centre: [256, 207.5], length: 512, thickness: 415, angle: 0, aspect: 415 / 512 },
]

export const BEAN_MOTION = {
  enterFrom: 0.3, // scroll progress when the first bean starts flying in
  enterSpread: 0.35, // later beans start up to this much later
  enterLength: 0.4, // progress each bean takes to arrive
  float: 0.035, // idle bob (viewport heights)
  spin: 0.35, // idle sway speed
  sway: 0.12, // idle in-plane sway (radians) around each bean's traced angle
  tilt: 0.3, // idle roll around the long axis: the bean narrows/widens like it's turning
  radius: 0.08, // cursor reach (NDC², like the papers)
  push: 0.35, // how far beans dodge the cursor (world units)
  smoothing: 4,
  // picking a flavour replays the fly-in (seconds): first item leaves the corner at 0,
  // the farthest up to `replaySpread` later; each takes `replayLength` to arrive
  replaySpread: 0.55,
  replayLength: 1.1,
  leaveLength: 0.6, // flowers fly back out when another flavour is picked
}
