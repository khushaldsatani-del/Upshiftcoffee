'use client'

import usePointer from '@/hooks/usePointer'
import SceneCanvas from './SceneCanvas'
import Papers from './Papers'
import { useStage } from '@/store/useStage'

/** Back layer: floating papers (sits behind the headline). */
export default function PapersScene() {
  const pointer = usePointer()
  // stop drawing once the product section fully covers the hero
  const heroHidden = useStage((s) => s.heroHidden)
  return (
    // Sheet edges and neon lines are anti-aliased in the texture/shader, so skip MSAA
    // and cap the pixel ratio: the cheapest layer to keep at a steady frame rate.
    <SceneCanvas dpr={[1, 1.5]} antialias={false} frameloop={heroHidden ? 'never' : 'always'}>
      <Papers pointer={pointer} />
    </SceneCanvas>
  )
}
