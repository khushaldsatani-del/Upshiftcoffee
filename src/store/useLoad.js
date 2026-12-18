import { create } from 'zustand'

/**
 * The home page's 3D loading state, shown by the Loader.
 *   bytes   0 → 1: how much of the can models has downloaded
 *   ready   how many flavours are parsed and on the GPU (out of `total`)
 *   lifting the loader has started to lift away: the hero plays its entrance now
 *   done    the loader has finished and gone
 */
export const useLoad = create(() => ({ bytes: 0, ready: 0, total: 3, lifting: false, done: false }))

/** One flavour's can is parsed, uploaded and its shaders compiled. */
export const markModelReady = () => useLoad.setState((s) => ({ ready: Math.min(s.total, s.ready + 1) }))

/** Overall progress 0 → 1: downloading is most of the wait, getting it onto the GPU the rest. */
export const loadProgress = ({ bytes, ready, total }) => bytes * 0.85 + (ready / total) * 0.15
