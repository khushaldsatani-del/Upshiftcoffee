/**
 * Phones and tablets: touch-first screens with mobile GPUs. They get a lighter 3D setup
 * (lower pixel ratio, no refraction pass for the droplets) so scrolling stays smooth.
 */
export const isTouchDevice = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768)
