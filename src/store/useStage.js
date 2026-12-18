import { create } from 'zustand'

/** Page-level scroll flags that React needs (e.g. pausing the hidden hero canvas). */
export const useStage = create(() => ({ heroHidden: false }))
