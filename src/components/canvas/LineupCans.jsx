'use client'

import { Suspense, useLayoutEffect, useMemo, useRef } from 'react'
import { useFirstScroll } from '@/lib/useFirstScroll'
import { useFrame, useThree } from '@react-three/fiber'
import { Center, useGLTF } from '@react-three/drei'
import { CAN } from '@/config/hero'
import { LINEUP, cardPose, hoverFlip, stepTurns } from '@/config/product'
import { FLAVOURS } from '@/data/flavours'
import { scrollState } from '@/store/scrollState'
import { useFlavour } from '@/store/useFlavour'

const TAU = Math.PI * 2
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// The cards stand in one row, so one floor line serves every reflection.
const FLOOR = { uFloor: { value: 0 }, uFadeH: { value: 1 }, uStrength: { value: 0 } }

/** A see-through copy of a can material that fades out with depth below the floor. */
function reflectionMaterial(source) {
  const m = source.clone()
  m.transparent = true
  m.depthWrite = false
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, FLOOR)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vFloorY;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvFloorY = (modelMatrix * vec4(transformed, 1.0)).y;',
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vFloorY;\nuniform float uFloor, uFadeH, uStrength;',
      )
      .replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\ngl_FragColor.a *= uStrength * smoothstep(uFloor - uFadeH, uFloor, vFloorY);',
      )
  }
  m.customProgramCacheKey = () => 'can-reflection'
  return m
}

/**
 * The range section's cans. The first two cards hold the two flavours you're not
 * holding (the third is where your can lands). Every card also gets a faint mirror image
 * of its can on the glossy floor, which follows the can when it flips.
 */
export default function LineupCans() {
  const index = useFlavour((s) => s.index)
  const others = FLAVOURS.map((_, i) => i).filter((i) => i !== index)
  useFrame((_, delta) => stepTurns(delta)) // free-rotate: throws slow down, or cans head home

  // the lineup is screens below the hero: its cans (other flavours' models) wait for the
  // first scroll, so a visitor who only sees the hero doesn't download them
  const armed = useFirstScroll()
  if (!armed) return null

  return (
    <>
      {others.map((i, slot) => (
        <Suspense key={`can-${slot}`} fallback={null}>
          <CardCan url={FLAVOURS[i].model} slot={slot} />
        </Suspense>
      ))}
      {[...others, index].map((i, slot) => (
        <Suspense key={`reflection-${slot}`} fallback={null}>
          <CardCan url={FLAVOURS[i].model} slot={slot} mirror />
        </Suspense>
      ))}
    </>
  )
}

function CardCan({ url, slot, mirror = false }) {
  const { scene } = useGLTF(url)
  // its own copy of the model (the original belongs to the travelling can)
  const copy = useMemo(() => {
    const c = scene.clone(true)
    if (mirror) {
      c.traverse((o) => {
        if (!o.isMesh) return
        if (o.material.name === 'Water')
          o.visible = false // droplets: too fine to read in a reflection
        else o.material = reflectionMaterial(o.material)
      })
    }
    return c
  }, [scene, mirror])

  const base = useRef() // on the floor, under the can
  const hop = useRef()
  const turn = useRef() // free-rotate: dragged round (y) and tipped (x)
  const flip = useRef()
  useLayoutEffect(() => void (turn.current.rotation.order = 'YXZ'), [])
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const viewport = useThree((s) => s.viewport)

  useFrame(() => {
    const g = base.current
    const pose = cardPose(scrollState.cards[slot], gl.domElement, size, viewport.width / size.width)
    // the third card's can is the one that flew in: only its reflection lives here,
    // and only once it has landed
    const landed = slot < 2 ? 1 : smooth(0.993, 1, scrollState.l)
    g.visible = !!pose?.onScreen && landed > 0
    if (!g.visible) return

    const floor = pose.y - pose.canH / 2
    const s = pose.canH / CAN.rawHeight
    g.position.set(pose.x, floor, 0)
    g.scale.set(s, mirror ? -s : s, s) // the reflection is the same can, mirrored in the floor

    const h = hoverFlip(slot, performance.now() / 1000)
    hop.current.position.y = CAN.rawHeight * (0.5 + h.lift * LINEUP.flipLift)
    flip.current.rotation.x = h.turn * TAU
    const t = scrollState.turn[slot]
    turn.current.rotation.set(t.x, t.y, 0)

    if (mirror) {
      FLOOR.uFloor.value = floor
      FLOOR.uFadeH.value = pose.canH * LINEUP.reflectionDepth
      FLOOR.uStrength.value = LINEUP.reflection
    }
  })

  return (
    <group ref={base} visible={false}>
      <group ref={hop}>
        <group ref={turn}>
          <group ref={flip}>
            <group rotation={LINEUP.rotation}>
              <Center>
                <primitive object={copy} />
              </Center>
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}
