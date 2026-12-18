'use client'

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { Color, DoubleSide, MathUtils, MeshBasicMaterial, Object3D, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three'
import { BEAN_MOTION as BM, SWITCH } from '@/config/product'
import { FLAVOURS } from '@/data/flavours'
import { scrollState } from '@/store/scrollState'
import { useFlavour } from '@/store/useFlavour'
import useThemeMix from '@/hooks/useThemeMix'

const TAU = Math.PI * 2
const dummy = new Object3D()
dummy.rotation.order = 'ZYX' // roll about the item's own long axis (x) first, then its screen angle (z)
const tmp = new Vector3()
const white = new Color(1, 1, 1)
const DARK_TINT = new Color(0.6, 0.57, 0.55) // lights-off: items sink into the dark (neutral, no colour cast)
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const clamp01 = (v) => MathUtils.clamp(v, 0, 1)
const easeOut = (k) => 1 - (1 - k) ** 3
const markMatricesChanged = (mesh) => {
  mesh.instanceMatrix.needsUpdate = true
}

/**
 * A photo on a card, re-centred, turned so the item lies along +x, and stretched so it
 * fills a 1 × 1 box. Per-item scale then sets its exact length and width.
 */
function itemCard({ width, height, centre, length, thickness, angle }) {
  const g = new PlaneGeometry(width / length, height / length)
  g.translate(-(centre[0] - width / 2) / length, (centre[1] - height / 2) / length, 0)
  g.rotateZ(-MathUtils.degToRad(angle))
  g.scale(1, length / thickness, 1)
  return g
}

/**
 * Photographed items (coffee beans, vanilla flowers) floating around the can in the
 * product section, one instanced mesh per photo.
 *  - They fly in from the bottom-right as the section scrolls in, and again each time a
 *    flavour is picked; then they float, roll and dodge the cursor.
 *  - `flavours` (optional ids) limits them to those flavours: they fly in when one is
 *    picked and back out when another is.
 */
export default function FlyingItems({ pointer, items, images, flavours, seed = 42 }) {
  const meshes = useRef([])
  const size = useThree((s) => s.size)
  const viewport = useThree((s) => s.viewport)
  const camera = useThree((s) => s.camera)
  const darkMix = useThemeMix(2.2)

  const textures = useTexture(
    images.map((b) => b.url),
    (ts) => [ts].flat().forEach((t) => ((t.colorSpace = SRGBColorSpace), (t.anisotropy = 4))),
  )
  // upload the photos now, not the first time they appear (avoids a hitch on a flavour pick)
  const gl = useThree((s) => s.gl)
  useEffect(() => textures.forEach((t) => gl.initTexture(t)), [textures, gl])
  const geometries = useMemo(() => images.map(itemCard), [images])
  const materials = useMemo(
    () =>
      textures.map(
        (map) =>
          new MeshBasicMaterial({
            map,
            transparent: true,
            depthWrite: false, // soft edges blend cleanly; the can still hides items behind it
            side: DoubleSide,
            toneMapped: false, // keep the photos' own colours
          }),
      ),
    [textures],
  )
  useEffect(() => () => [...geometries, ...materials].forEach((x) => x.dispose()), [geometries, materials])

  const counts = images.map((_, i) => items.filter((b) => (b.img || 0) === i).length)

  // Per-item layout in world units (recomputed on resize).
  const layout = useMemo(() => {
    const r = seeded(seed)
    const small = size.width < 768 ? 0.8 : 1
    const slots = images.map(() => 0)
    return items.map((b) => {
      const vp = viewport.getCurrentViewport(camera, [0, 0, b.z])
      const img = b.img || 0
      // items nearest the bottom-right corner arrive first
      const fromCorner = Math.hypot(1 - b.x, 1 - b.y) / Math.SQRT2
      const len = b.s * vp.height * small
      return {
        img,
        slot: slots[img]++,
        fx: (b.x - 0.5) * vp.width,
        fy: (0.5 - b.y) * vp.height,
        z: b.z,
        sx: vp.width * (0.58 + r() * 0.2),
        sy: -vp.height * (0.62 + r() * 0.25),
        float: vp.height * BM.float,
        start: BM.enterFrom + fromCorner * BM.enterSpread,
        replayDelay: fromCorner * BM.replaySpread,
        len,
        thick: len * b.w * images[img].aspect * (b.f ? -1 : 1), // negative = mirrored
        angle: MathUtils.degToRad(b.a),
        tumble: (r() - 0.5) * 10,
        roll: (r() - 0.5) * 2.4,
        phase: r() * TAU,
        freq: 0.5 + r() * 0.6,
      }
    })
  }, [items, images, seed, size.width, viewport, camera])

  // Smoothed cursor reaction per item.
  const react = useRef(items.map(() => ({ x: 0, y: 0, near: 0 })))

  // Flavour picks: replay the fly-in (and for flavour-limited items, fly in/out).
  const isFor = (index) => !flavours || flavours.includes(FLAVOURS[index].id)
  const pick = useRef({ at: -Infinity, on: isFor(useFlavour.getState().index), offAt: -Infinity })
  useEffect(
    () =>
      useFlavour.subscribe((s, prev) => {
        if (s.index === prev.index) return
        const now = performance.now() / 1000
        const st = pick.current
        const on = !flavours || flavours.includes(FLAVOURS[s.index].id)
        // fly in again, with the background sweep (not for the silent swap back to the hero)
        if (on && !s.quiet) st.at = now + (s.drag ? 0 : SWITCH.lead)
        else if (st.on) st.offAt = now // was showing: fly out
        st.on = on
      }),
    [flavours],
  )

  // Slight tone variation between items.
  useLayoutEffect(() => {
    const r = seeded(seed + 7)
    const c = new Color()
    layout.forEach((b) => meshes.current[b.img]?.setColorAt(b.slot, c.setScalar(0.82 + r() * 0.22)))
    meshes.current.forEach((m) => m && (m.instanceColor.needsUpdate = true))
  }, [layout, seed])

  useFrame((state, delta) => {
    const p = scrollState.p
    const t = state.clock.elapsedTime
    const now = performance.now() / 1000
    const ptr = pointer.current
    const st = pick.current
    for (const m of meshes.current) m?.material.color.copy(white).lerp(DARK_TINT, darkMix.current)

    layout.forEach((b, i) => {
      // Arrival: from scroll (0 = waiting off-screen bottom-right, 1 = settled), replayed
      // on each flavour pick; flavour-limited items fly back out when deselected.
      const scrollK = clamp01((p - b.start) / BM.enterLength)
      const pickK = clamp01((now - st.at - b.replayDelay) / BM.replayLength)
      let k = Math.min(scrollK, pickK)
      if (!st.on) k = Math.min(k, 1 - clamp01((now - st.offAt) / BM.leaveLength))
      const e = st.on ? easeOut(k) : k * k // leaving accelerates away
      const s = react.current[i]

      const x = MathUtils.lerp(b.sx, b.fx, e)
      const y = MathUtils.lerp(b.sy, b.fy, e) + Math.sin(t * b.freq + b.phase) * b.float * e

      // Only items near the cursor react: they slide away and turn.
      tmp.set(x, y, b.z).project(state.camera)
      const dx = tmp.x - ptr.x
      const dy = tmp.y - ptr.y
      const near = Math.exp(-(dx * dx + dy * dy) / BM.radius) * e
      s.near = MathUtils.damp(s.near, near, BM.smoothing, delta)
      const len = Math.hypot(dx, dy) || 1
      s.x = MathUtils.damp(s.x, (dx / len) * s.near * BM.push, BM.smoothing, delta)
      s.y = MathUtils.damp(s.y, (dy / len) * s.near * BM.push, BM.smoothing, delta)

      dummy.position.set(x + s.x, y + s.y, b.z)
      // Settle onto the traced angle; then sway gently, and roll around the long axis
      // (which narrows/widens the item as if it were turning). Cursor adds a nudge.
      const wobble = (f, ph) => Math.sin(t * BM.spin * f + ph)
      dummy.rotation.set(
        (1 - e) * b.roll + wobble(1.1, b.phase) * BM.tilt - s.y * 1.2,
        s.x * 1.2,
        b.angle + (1 - e) * b.tumble + wobble(0.8, b.phase + 1) * BM.sway + s.x * 1.5,
      )
      const visible = k > 0 ? 1 : 0
      dummy.scale.set(b.len * visible, b.thick * visible, b.len * visible)
      dummy.updateMatrix()
      meshes.current[b.img]?.setMatrixAt(b.slot, dummy.matrix)
    })
    meshes.current.forEach((m) => m && markMatricesChanged(m))
  })

  // drawn after the can so items in front of it blend over it
  return images.map((img, i) => (
    <instancedMesh
      key={img.url}
      ref={(el) => (meshes.current[i] = el)}
      args={[geometries[i], materials[i], counts[i]]}
      frustumCulled={false}
      renderOrder={10}
    />
  ))
}
