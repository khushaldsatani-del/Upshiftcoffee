/**
 * Scroll positions shared with the 3D scenes. Plain mutable values (not React state)
 * so ScrollTrigger can write them every frame without re-rendering anything.
 *   product   0 → 1 while the product section slides up over the hero (raw)
 *   p         the same, smoothed once per frame by the can (read this in 3D)
 *   lineup    0 → 1 while the "3 products" section scrolls up into view (raw): the can
 *             flies down into its card
 *   l         the same, smoothed once per frame by the can (read this in 3D)
 *   cards     the lineup's card elements, so 3D cans can sit exactly on them
 *   hover     when each card was last hovered (seconds, performance clock): its can flips
 *   triggers  the ScrollTriggers behind product / lineup, read live by the 3D can each frame
 *   rotate    free-rotate mode (hover flip switched off): drag a can to turn it
 *   turn      each card can's free rotation: x (tip toward/away), y (turn round), their
 *             speeds (rad/s) and whether it's held right now
 */
const turn = () => ({ x: 0, y: 0, vx: 0, vy: 0, held: false })
export const scrollState = {
  product: 0,
  p: 0,
  lineup: 0,
  l: 0,
  cards: [],
  hover: [-1e9, -1e9, -1e9],
  triggers: {},
  rotate: false,
  turn: [turn(), turn(), turn()],
}
