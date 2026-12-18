'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, MathUtils, Vector3 } from 'three'
import { PAPERS, PAPER_MOTION as M, PAPER_NEON } from '@/config/hero'
import { flicker, sinceSwitch, useTheme } from '@/store/useTheme'
import { createPaperTexture, PAPER_PAD } from '@/lib/paperTexture'
import { createPaperMaterial } from '@/lib/paperMaterial'

/** Floating document sheets that drift, bend and fold in response to the mouse. */
export default function Papers({ pointer }) {
  // Selectors: only re-render when the camera or viewport actually change.
  const camera = useThree((s) => s.camera)
  const viewport = useThree((s) => s.viewport)

  // One texture per (variant, blur) pair actually used.
  const textures = useMemo(() => {
    const map = {}
    PAPERS.forEach(({ variant, blur }) => {
      const key = `${variant}-${blur}`
      if (!map[key]) map[key] = createPaperTexture(variant, blur)
    })
    return map
  }, [])
  useEffect(() => () => Object.values(textures).forEach((t) => t.texture.dispose()), [textures])

  // Smoothed pointer + velocity, shared by every sheet.
  const motion = useRef({ x: 0, y: 0, vx: 0, vy: 0 })
  useFrame((_, delta) => {
    const m = motion.current
    const dt = Math.max(delta, 1 / 240)
    const nx = MathUtils.damp(m.x, pointer.current.x, M.follow, dt)
    const ny = MathUtils.damp(m.y, pointer.current.y, M.follow, dt)
    m.vx = MathUtils.damp(m.vx, (nx - m.x) / dt, M.velocitySmoothing, dt)
    m.vy = MathUtils.damp(m.vy, (ny - m.y) / dt, M.velocitySmoothing, dt)
    m.x = nx
    m.y = ny
  })

  // Convert viewport fractions to world units at each paper's depth. Memoised so
  // sizes keep their identity and materials are only rebuilt on resize.
  const layout = useMemo(
    () =>
      PAPERS.map((p) => {
        const vp = viewport.getCurrentViewport(camera, [0, 0, p.z])
        const width = vp.width * p.w * (1 + PAPER_PAD * 2)
        return {
          position: [p.x * vp.width, p.y * vp.height, p.z],
          size: [width, width * textures[`${p.variant}-${p.blur}`].aspect],
        }
      }),
    [camera, viewport, textures],
  )

  return PAPERS.map((p, i) => {
    const { texture } = textures[`${p.variant}-${p.blur}`]
    const { position, size } = layout[i]
    return (
      <Paper
        key={i}
        index={i}
        motion={motion}
        position={position}
        rotation={p.rot}
        size={size}
        texture={texture}
        blur={p.blur}
        neonColor={PAPER_NEON.colors[i % PAPER_NEON.colors.length]}
        shade={p.shade}
        depth={p.z}
      />
    )
  })
}

const tmp = new Vector3()

// '#ff2e63' → [r, g, b] in 0..1 sRGB
const hexToSrgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

// Small seeded RNG so each sheet gets its own stable "personality".
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

function Paper({ index, motion, position, rotation, size, texture, blur, neonColor, shade, depth }) {
  const ref = useRef()
  const state = useRef({ bend: 0, fold: 0, wave: 0, px: 0, py: 0, near: 0, neon: 0 })
  // Closer papers react more (parallax depth).
  const depthGain = 0.7 + (depth + 1.5) * 0.25

  // Random, independent idle motion per sheet (frequencies, phases, amplitudes).
  const idle = useMemo(() => {
    const r = seeded(index * 7919 + 101)
    const f = () => 0.12 + r() * 0.3
    const ph = () => r() * Math.PI * 2
    return {
      fx: [f(), f() * 1.7], px: [ph(), ph()], ax: 0.6 + r() * 0.8,
      fy: [f(), f() * 1.5], py: [ph(), ph()], ay: 0.6 + r() * 0.8,
      fr: [f(), f(), f()], pr: [ph(), ph(), ph()],
      fb: f() * 1.6, pb: ph(), ff: f() * 1.3, pf: ph(),
      neonDelay: PAPER_NEON.delay + r() * PAPER_NEON.stagger,
    }
  }, [index])

  const material = useMemo(
    () =>
      createPaperMaterial({
        map: texture,
        color: new Color().setScalar(shade),
        halfSize: { x: size[0] / 2, y: size[1] / 2 },
        neonColor: hexToSrgb(neonColor),
        softness: 1 + blur * 1.1, // blurred (out of focus) sheets get a wider, softer tube
      }),
    [texture, shade, size, neonColor, blur],
  )
  useEffect(() => () => material.dispose(), [material])

  useFrame(({ clock, camera }, delta) => {
    const t = clock.elapsedTime * M.idleSpeed
    const mesh = ref.current
    const m = motion.current
    const s = state.current
    const I = idle

    // --- Idle: each sheet floats on its own random path, always moving ---
    const driftX = (Math.sin(t * I.fx[0] + I.px[0]) + 0.5 * Math.sin(t * I.fx[1] + I.px[1])) * M.idleDrift * I.ax
    const driftY = (Math.sin(t * I.fy[0] + I.py[0]) + 0.5 * Math.sin(t * I.fy[1] + I.py[1])) * M.idleDrift * I.ay
    const idleBend = Math.sin(t * I.fb + I.pb) * M.idleBend
    const idleFold = Math.sin(t * I.ff + I.pf) * M.idleFold

    // --- Cursor: only sheets near the mouse react ---
    const bx = position[0] + driftX
    const by = position[1] + driftY
    tmp.set(bx, by, position[2]).project(camera)
    const dx = tmp.x - m.x
    const dy = tmp.y - m.y
    const nearT = Math.exp(-(dx * dx + dy * dy) / M.radius)
    s.near = MathUtils.damp(s.near, nearT, M.smoothing, delta)
    const near = s.near * depthGain
    const speedMag = Math.min(Math.hypot(m.vx, m.vy), 4)

    const bendT = idleBend + (m.vx * M.bendFromVelocity + Math.sign(dx || 1) * M.bendNear) * near
    const foldT = idleFold + m.vy * M.foldFromVelocity * near
    const waveT = M.idleWave + speedMag * M.waveFromSpeed * near

    s.bend = MathUtils.damp(s.bend, MathUtils.clamp(bendT, -M.maxBend, M.maxBend), M.smoothing, delta)
    s.fold = MathUtils.damp(s.fold, MathUtils.clamp(foldT, -M.maxFold, M.maxFold), M.smoothing, delta)
    s.wave = MathUtils.damp(s.wave, Math.min(waveT, M.maxWave), M.smoothing, delta)

    // Push away from the cursor (local only).
    const len = Math.hypot(dx, dy) || 1
    s.px = MathUtils.damp(s.px, (dx / len) * near * M.push, M.smoothing, delta)
    s.py = MathUtils.damp(s.py, (dy / len) * near * M.push, M.smoothing, delta)

    const u = mesh.material.userData.uniforms
    u.uBend.value = s.bend
    u.uFold.value = s.fold
    u.uWave.value = s.wave
    u.uTime.value = t

    // --- Lights off: each tube powers on with its own flicker, then stays lit ---
    const dark = useTheme.getState().dark
    const neonT = dark ? flicker(sinceSwitch() - I.neonDelay, index) : 0
    s.neon = MathUtils.damp(s.neon, neonT, dark ? 14 : 4, delta)
    u.uNeon.value = s.neon

    mesh.position.set(bx + s.px, by + s.py, position[2])
    mesh.rotation.set(
      rotation[0] + Math.sin(t * I.fr[0] + I.pr[0]) * M.idleSpin - s.py * 0.9,
      rotation[1] + Math.sin(t * I.fr[1] + I.pr[1]) * M.idleSpin * 1.2 + s.px * 0.9,
      rotation[2] + Math.sin(t * I.fr[2] + I.pr[2]) * M.idleSpin * 0.6 - m.vx * 0.1 * near,
    )
  })

  return (
    <mesh ref={ref} position={position} rotation={rotation} renderOrder={depth > 0 ? 2 : 0} material={material}>
      <planeGeometry args={[size[0], size[1], 24, 24]} />
    </mesh>
  )
}
