'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { Color, MathUtils } from 'three'
import useThemeMix from '@/hooks/useThemeMix'
import { LIGHTS_DARK as D } from '@/config/hero'
import { scrollState } from '@/store/scrollState'
import { LINEUP_DARK as LD, LINEUP_LIGHT as LL, PRODUCT_DARK as PD } from '@/config/product'
import { FLAVOURS } from '@/data/flavours'
import { useFlavour } from '@/store/useFlavour'

const flavourLight = FLAVOURS.map((f) => new Color(f.light))

const AT_CAN = [0, 0, 0]
const { lerp } = MathUtils

/**
 * Studio lighting for the can, built from local Lightformers (no HDR download).
 * Reference look: one big soft key from front-left (broad bright band left of centre),
 * nothing on the front-right (deep red shadow band), a thin rim strip on the far right.
 *
 * Lights off: the studio fades almost to black (the spotlight in CanSpotlight takes
 * over) and two coloured rims, matching the neon papers, trace the can's edges.
 */
export default function Lights() {
  const mix = useThemeMix(2.2)
  const ambient = useRef()
  const key = useRef()
  const back = useRef()
  const rimWarm = useRef()
  const rimCool = useRef()
  const front = useRef()
  const glowL = useRef()
  const glowR = useRef()
  const spot = useRef()
  const lineTop = useRef()

  useFrame((state, delta) => {
    // Lights off has two looks: the hero's spotlit can (m) and the product section's
    // dark studio (pd), blended by scroll progress.
    // The range section (l) adds a third: softer front light, or in the dark one lamp per can.
    const l = scrollState.l
    const m = mix.current * (1 - scrollState.p)
    const pd = mix.current * scrollState.p * (1 - l)
    const ld = mix.current * l
    const soft = (1 - mix.current) * l // light mode, range section
    state.scene.environmentIntensity = lerp(lerp(lerp(1, D.environment, m), PD.environment, pd), LD.environment, ld) * lerp(1, LL.environment, soft)
    ambient.current.intensity = lerp(0.15, D.ambient, m) * (1 - pd) * (1 - ld)
    key.current.intensity = lerp(lerp(0.9, D.key, m), PD.key, pd) * lerp(1, LL.key, soft) * (1 - ld)
    back.current.intensity = lerp(0.4, 0, m)
    rimWarm.current.intensity = D.rimWarm * m
    rimCool.current.intensity = D.rimCool * m
    front.current.intensity = D.front * m
    glowL.current.intensity = PD.rimLeft * pd
    glowR.current.intensity = PD.rimRight * pd
    // rim light takes the current flavour's colour, easing over when the flavour changes
    const want = flavourLight[useFlavour.getState().index]
    const ease = 1 - Math.exp(-delta * 5) // ~0.6 s, independent of frame rate
    glowL.current.color.lerp(want, ease)
    glowR.current.color.lerp(want, ease)
    spot.current.intensity = PD.top * pd
    lineTop.current.intensity = LD.top * ld
  })

  return (
    <>
      <ambientLight ref={ambient} intensity={0.15} />
      <directionalLight ref={key} position={[-3, 2, 5]} intensity={0.9} />
      <directionalLight ref={back} position={[4, 1, -2]} intensity={0.4} />
      {/* lights off: soft front fill (off in light mode) */}
      <directionalLight ref={front} position={[0, 0.6, 6]} intensity={0} color={D.frontColor} />
      {/* neon rims (off in light mode) */}
      <directionalLight ref={rimWarm} position={[-4, 1.5, -2.5]} intensity={0} color={D.rimWarmColor} />
      <directionalLight ref={rimCool} position={[4.5, 0.5, -2.5]} intensity={0} color={D.rimCoolColor} />

      {/* lights off, product section: rims from behind in the flavour's colour + cool light from the spotlight above */}
      <directionalLight ref={glowL} position={[-3, 0.5, -3]} intensity={0} color={FLAVOURS[0].light} />
      <directionalLight ref={glowR} position={[5, -0.5, -2]} intensity={0} color={FLAVOURS[0].light} />
      <directionalLight ref={spot} position={[-1.5, 5, 2.5]} intensity={0} color={PD.topColor} />
      {/* lights off, range section: straight down from the lamps over the cards */}
      <directionalLight ref={lineTop} position={[0, 6, 1.2]} intensity={0} color={LD.topColor} />

      <Environment resolution={512} environmentIntensity={1}>
        {/* near-black studio so the unlit side becomes a deep red band */}
        <color attach="background" args={['#110d0c']} />
        {/* key: big soft box, front-left */}
        <Lightformer form="rect" intensity={12} color="#fff1ee" position={[-2, 0.4, 4]} target={AT_CAN} scale={[4, 10, 1]} />
        {/* rim: narrow strip behind-right */}
        <Lightformer form="rect" intensity={5} position={[4, 0, -0.6]} target={AT_CAN} scale={[1, 10, 1]} />
        {/* soft top light for the lid */}
        <Lightformer form="rect" intensity={2} position={[0, 6, 1]} target={AT_CAN} scale={[5, 3, 1]} />
        {/* faint warm fill, back-left */}
        <Lightformer form="rect" intensity={1} color="#ffe2d6" position={[-4, 0, -2]} target={AT_CAN} scale={[2, 10, 1]} />
      </Environment>
    </>
  )
}
