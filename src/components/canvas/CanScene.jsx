'use client'

import { Suspense, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import usePointer from '@/hooks/usePointer'
import SceneCanvas from './SceneCanvas'
import Lights from './Lights'
import CanModel from './CanModel'
import FlyingItems from './FlyingItems'
import LineupCans from './LineupCans'
import {
  BEANS,
  BEAN_IMAGES,
  CHOCOLATES,
  CHOCOLATE_IMAGES,
  FLOWERS,
  FLOWER_IMAGES,
} from '@/config/product'

const VANILLA_ONLY = ['toasted-vanilla']
const MOCHA_ONLY = ['smooth-mocha']

/** Shared 3D layer: the can (in front of the hero headline) and the product section's beans and flowers. */
export default function CanScene({ frameloop = 'always' }) {
  const pointer = usePointer()
  return (
    // Droplets refract via a second render pass; half resolution is visually identical.
    // pixel density capped at 1.5×: still sharp, far less GPU work per frame on Retina screens
    <SceneCanvas transmissionScale={0.5} dpr={[1, 1.5]} frameloop={frameloop}>
      <Lights />
      <Suspense fallback={null}>
        <CanModel pointer={pointer} />
      </Suspense>
      <LineupCans />
      <ScrollAway>
        <Suspense fallback={null}>
          <FlyingItems pointer={pointer} items={BEANS} images={BEAN_IMAGES} />
          {/* vanilla orchids join the beans for Toasted Vanilla only */}
          <FlyingItems
            pointer={pointer}
            items={FLOWERS}
            images={FLOWER_IMAGES}
            flavours={VANILLA_ONLY}
            seed={77}
          />
          {/* dark chocolate pieces join the beans for Smooth Mocha only */}
          <FlyingItems
            pointer={pointer}
            items={CHOCOLATES}
            images={CHOCOLATE_IMAGES}
            flavours={MOCHA_ONLY}
            seed={91}
          />
        </Suspense>
      </ScrollAway>
    </SceneCanvas>
  )
}

/**
 * The showcase's beans, flowers and chocolate belong to that section: once it starts
 * scrolling away (the range section coming up), they scroll up with it.
 */
function ScrollAway({ children }) {
  const group = useRef()
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const viewport = useThree((s) => s.viewport)
  useFrame(() => {
    const section = document.getElementById('flavours')
    if (!section) return
    const past = gl.domElement.getBoundingClientRect().top - section.getBoundingClientRect().top
    group.current.position.y = Math.max(0, past) * (viewport.width / size.width)
  })
  return <group ref={group}>{children}</group>
}
