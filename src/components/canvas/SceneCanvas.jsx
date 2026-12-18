'use client'

import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { NeutralToneMapping } from 'three'
import { HERO_CAMERA } from '@/config/hero'

/**
 * Shared transparent canvas setup; both hero layers use the same camera so they line up.
 *   dpr               pixel-ratio range; lower = cheaper (the papers are soft anyway)
 *   antialias         MSAA; not needed when edges are drawn by textures/shaders
 *   transmissionScale resolution of the extra pass glass/water needs (1 = full)
 *   frameloop         'never' pauses rendering (e.g. while the layer is covered)
 */
export default function SceneCanvas({ children, dpr = [1, 2], antialias = true, transmissionScale = 1, frameloop = 'always' }) {
  const [ready, setReady] = useState(false)
  return (
    <Canvas
      camera={HERO_CAMERA}
      frameloop={frameloop}
      // don't re-measure on scroll (that's only for R3F pointer events, unused here): it would
      // re-render the whole scene many times a second while you scroll
      resize={{ scroll: false }}
      dpr={dpr}
      // Neutral tone mapping keeps the brand red saturated (ACES shifts it dark/orange)
      gl={{ antialias, alpha: true, powerPreference: 'high-performance', toneMapping: NeutralToneMapping }}
      style={{ pointerEvents: 'none', opacity: ready ? 1 : 0, transition: 'opacity 1s ease' }}
      onCreated={(state) => {
        state.gl.transmissionResolutionScale = transmissionScale
        setReady(true)
        // dev-only handle for inspecting/tuning scenes from the console
        if (process.env.NODE_ENV === 'development') (window.__scenes ||= []).push(state.get) // call it for live state
      }}
    >
      {children}
    </Canvas>
  )
}
