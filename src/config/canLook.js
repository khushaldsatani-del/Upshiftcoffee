// Material overrides for the exported can, tuned to the satin studio look of the reference.
export const CAN_MATERIALS = {
  Label_GLB: {
    roughnessMap: null, // uniform satin finish instead of the baked map
    roughness: 0.17,
    metalness: 0.85, // metalnessMap still keeps the cream print non-metallic
    clearcoat: 0.15,
    clearcoatRoughness: 0.25,
    envMapIntensity: 2.2,
  },
  // Smooth Mocha: a satin cream print, so less metallic than the red label
  Label_Mocha_GLB: {
    roughness: 0.32,
    metalness: 0.5,
    clearcoat: 0.2,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.6,
  },
  // Toasted Vanilla: metallic caramel label, finished like Original Black
  Label_Vanilla_GLB: {
    roughnessMap: null,
    roughness: 0.17,
    metalness: 0.85,
    clearcoat: 0.15,
    clearcoatRoughness: 0.25,
    envMapIntensity: 2.2,
  },
  Aluminum_GLB: {
    roughness: 0.3,
    envMapIntensity: 1.2,
  },
  Water: {
    transmission: 1, // refracts the can behind each droplet (see WATER_LITE for phones)
    thickness: 0.002,
    ior: 1.33,
    roughness: 0.02,
    metalness: 0,
    envMapIntensity: 2,
  },
}

// Phones: refraction needs a second render of the whole scene every frame, which is what
// makes the can stutter on a mobile GPU. Glossy see-through drops read the same at that size.
export const WATER_LITE = {
  transmission: 0,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
  roughness: 0.04,
  metalness: 0,
  envMapIntensity: 2.6,
}
