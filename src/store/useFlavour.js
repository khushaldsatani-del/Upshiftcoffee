import { create } from 'zustand'

/**
 * Which flavour the product section shows (index into FLAVOURS).
 *   dir   which way the can spins to the new flavour (+1 / −1)
 *   quiet a silent swap (no extra spin, no replays): used when the can heads back to the
 *         hero and turns red mid-flight, so nobody notices the change
 *   drag  picked by dragging the can: the spin carries on from the hand straight away
 */
export const useFlavour = create((set) => ({
  index: 0,
  dir: 1,
  quiet: false,
  drag: false,
  select: (index, dir = 1, { quiet = false, drag = false } = {}) => set({ index, dir, quiet, drag }),
}))

/**
 * Live drag on the can (written by the grab area, read by the 3D can each frame).
 *   rot      current drag rotation (radians)
 *   handoff  on a release that switches flavour: the rotation the spin continues from
 */
export const canDrag = { rot: 0, active: false, handoff: 0 }
