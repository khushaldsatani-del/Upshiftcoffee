'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils } from 'three'
import { useTheme } from '@/store/useTheme'

/** A ref that eases 0 → 1 when dark mode turns on (and back). Use inside a Canvas. */
export default function useThemeMix(speed = 3) {
  const mix = useRef(0)
  useFrame((_, delta) => {
    mix.current = MathUtils.damp(mix.current, useTheme.getState().dark ? 1 : 0, speed, delta)
  })
  return mix
}
