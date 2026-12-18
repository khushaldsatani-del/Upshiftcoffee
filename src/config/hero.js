// Tuning values for the hero 3D scene.
export const HERO_CAMERA = { position: [0, 0, 6], fov: 30, near: 0.1, far: 50 }

/**
 * Headline layout – single source of truth. The CSS reads these through custom properties
 * and the 3D can is positioned from the same numbers, so they can never drift apart.
 *
 * ≥768px: two lines. Font size fits the screen: min(fontVw·W, fontVh·H). At 2000×962 this
 *         reproduces the reference exactly (cap height 5.35vw, first cap line at ~37%).
 * <768px: one word per line (phone reference), first cap line just under the nav.
 */
export const HEADLINE = {
  // Instrument Sans vertical metrics (em): ascent, descent, cap height
  metrics: { ascent: 0.97, descent: 0.25, cap: 0.72 },
  lineHeight: 0.9,
  mobileBreakpoint: 768,
  desktop: { capTop: 0.365, fontVw: 0.1235, fontVh: 0.1545, leftVw: 0.01 },
  mobile: { capTop: 0.095, fontVw: 0.17, leftPx: 16 },
}

/** Distance from the top of a line box to the cap line, in em. */
export const CAP_OFFSET_EM = (() => {
  const { ascent, descent, cap } = HEADLINE.metrics
  return (HEADLINE.lineHeight - (ascent + descent)) / 2 + ascent - cap
})()

/** Headline font size (px) and first cap-line position (px from top of the hero) for a hero size. */
export function headlineAnchor(width, height) {
  const mobile = width < HEADLINE.mobileBreakpoint
  const L = mobile ? HEADLINE.mobile : HEADLINE.desktop
  const fontSize = mobile ? width * L.fontVw : Math.min(width * L.fontVw, height * L.fontVh)
  return { mobile, fontSize, capTop: height * L.capTop }
}

export const CAN = {
  url: '/models/original-black.glb',
  rawHeight: 0.1297, // model height in metres (from the GLB bounds)
  rawDiameter: 0.0677, // model width in metres
  // Placement per breakpoint (all fractions of the hero's width/height).
  layout: {
    // width shrinks slightly as screens get wider: 21.7% @1024 → 20% @1376 → 17.1% @2000
    desktop: { width: (w) => Math.min(0.26, Math.max(0.15, 0.2656 - 0.0000475 * w)), centerX: 0.5, topBelowCap: 1.33 },
    mobile: { width: () => 0.56, centerX: 0.5, topPct: 0.56 }, // < 768px
  },
  // desktop.topBelowCap: can top, measured down from the headline's first cap line, in font-sizes
  // mobile.topPct: can top as a fraction of the screen height
  rotation: [-0.06, -0.22, -0.03], // x tilt shows the lid, y turns the logo to camera
  // Mouse tilt (radians at the screen edge): the can leans and turns toward the cursor.
  tilt: { lean: 0.05, nod: 0.04, turn: 0.07, smoothing: 2.5 }, // subtle, so it never fights a drag
}

/**
 * Floating papers. x/y are fractions of the viewport (centre = 0, right/up positive),
 * measured at the paper's own depth z. w = width as a fraction of viewport width.
 * blur: 0 sharp → 3 very out of focus. shade < 1 darkens (paper turned away from light).
 */
export const PAPERS = [
  { x: -0.3, y: 0.06, z: -1.4, w: 0.17, blur: 1, shade: 0.97, rot: [-1.3, 0.15, -0.2], variant: 0 },
  { x: -0.16, y: 0.05, z: 0.8, w: 0.06, blur: 3, shade: 0.88, rot: [-1.0, 0.4, -0.4], variant: 2 },
  { x: 0.09, y: 0.08, z: 0.6, w: 0.065, blur: 3, shade: 0.86, rot: [-0.9, -0.3, 0.55], variant: 0 },
  { x: 0.31, y: 0.07, z: -1.2, w: 0.2, blur: 0, shade: 1, rot: [-1.25, -0.2, 0.3], variant: 1 },
  { x: -0.15, y: -0.07, z: -0.4, w: 0.1, blur: 2, shade: 0.94, rot: [-1.38, 0.1, -0.08], variant: 2 },
  { x: 0.14, y: -0.27, z: 0.5, w: 0.065, blur: 3, shade: 0.88, rot: [-0.9, -0.4, 0.5], variant: 0 },
  { x: -0.22, y: -0.38, z: -0.6, w: 0.09, blur: 0, shade: 0.98, rot: [-0.9, 0.5, 1.1], variant: 1 },
  { x: -0.12, y: -0.37, z: 0.7, w: 0.06, blur: 3, shade: 0.88, rot: [-0.9, 0.3, -0.3], variant: 2 },
  { x: 0.2, y: -0.32, z: -0.8, w: 0.11, blur: 1, shade: 0.97, rot: [-1.1, -0.25, -0.6], variant: 1 },
  { x: 0.31, y: -0.49, z: -1.0, w: 0.1, blur: 1, shade: 0.97, rot: [-1.15, 0.2, 0.3], variant: 0 },
  { x: -0.45, y: -0.3, z: -0.2, w: 0.1, blur: 0, shade: 0.98, rot: [-1.05, 0.35, 0.45], variant: 1 },
]

// Lights-off mode: how far the studio lights dim, and the neon rim lights.
export const LIGHTS_DARK = {
  environment: 0.55,
  ambient: 0.02,
  key: 0.05,
  front: 1.1, // soft fill straight from the camera so the label face isn't lost
  frontColor: '#e8f0ff',
  rimWarm: 4,
  rimWarmColor: '#ff2e63',
  rimCool: 3.5,
  rimCoolColor: '#2de2e6',
}

// Lights-off mode: a spotlight from above the screen onto the can. Sizes are in can
// widths/heights; colours are sRGB 0..1 (cool white, like a theatre spot).
export const SPOTLIGHT = {
  delay: 0.05, // s after the switch before the light strikes
  lightColor: '#e4efff',
  intensity: 6,
  angle: 0.32,
  penumbra: 0.85,
  lampZ: 0.9, // lamp slightly in front so the label face is lit
  aimY: 0.15, // aim just above the can's centre
  beamColor: [0.76, 0.88, 1.0],
  beamOpacity: 0.42, // glow strength (the gaussian falloff spreads it thin)
  beamPastCan: 0.7, // how far the beam continues below the can's centre (can heights)
  lampRadius: 0.32,
  beamRadius: 0.95,
  dust: 110,
  dustSize: 2,
  dustOpacity: 0.8,
}

// Lights-off mode: neon outline colours (cycled per sheet) and power-on timing (s).
export const PAPER_NEON = {
  colors: ['#ff2e63', '#2de2e6', '#ff3cac', '#8a5cff', '#ff7a2f', '#ff2e63', '#2de2e6', '#ff3cac', '#8a5cff', '#2de2e6', '#ff3cac'],
  delay: 0.25,
  stagger: 0.9,
}

// How the papers react to the mouse. Higher smoothing = snappier, lower = floatier.
export const PAPER_MOTION = {
  follow: 6, // pointer smoothing
  velocitySmoothing: 5,
  smoothing: 4, // how fast sheets ease to their new shape
  radius: 0.11, // cursor influence radius (screen space, squared) – smaller = more local
  // idle (always on, random per sheet)
  idleBend: 0.4,
  idleFold: 0.3,
  idleWave: 0.08,
  idleDrift: 0.32, // float distance
  idleSpin: 0.4, // rotation wobble (radians)
  idleSpeed: 1.5, // how fast the idle motion plays
  // cursor (only sheets near the mouse)
  bendFromVelocity: 1.0,
  foldFromVelocity: 0.8,
  waveFromSpeed: 0.16,
  bendNear: 0.9,
  push: 0.7,
  maxBend: 1.5,
  maxFold: 1.3,
  maxWave: 0.28,
}
