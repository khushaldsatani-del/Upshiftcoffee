import { create } from 'zustand'

/** Where the lights-off choice is remembered (read early by the layout's inline script). */
export const THEME_KEY = 'upshift-theme'

/**
 * "Lights off" mode. Read it in React with useTheme((s) => s.dark), or inside
 * useFrame with useTheme.getState() so 3D scenes never re-render on toggle.
 * switchedAt (performance.now) lets the scenes play power-on flickers in sync.
 */
export const useTheme = create((set) => ({
  dark: false,
  switchedAt: 0,
  toggle: () => set((s) => ({ dark: !s.dark, switchedAt: performance.now() })),
}))

/** Seconds since the last toggle. */
export const sinceSwitch = () => (performance.now() - useTheme.getState().switchedAt) / 1000

/**
 * Neon-tube style power-on: off before `t` reaches 0, a short burst of
 * stutters, then steady on. `seed` gives each element its own pattern.
 */
export function flicker(t, seed = 0) {
  if (t <= 0) return 0
  if (t > 0.5) return 1
  const n = Math.sin(t * 71 + seed * 12.9) + Math.sin(t * 137 + seed * 4.1)
  return n > -0.35 ? 1 : 0.12
}
