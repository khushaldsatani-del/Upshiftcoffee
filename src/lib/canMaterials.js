import { CAN_MATERIALS, WATER_LITE } from '@/config/canLook'
import { isTouchDevice } from '@/lib/device'

/**
 * Lights-off spotlight pool, shared by every can material. The top of the can sits
 * in the light; lower down it falls off into the dark, like a single stage lamp.
 *   uSpot     0..1 how much of the effect to apply
 *   uSpotTop  world y where the light is brightest (just above the lid)
 *   uSpotH    world height over which it fades out
 */
export const CAN_SPOT = {
  uSpot: { value: 0 },
  uSpotTop: { value: 1 },
  uSpotH: { value: 1 },
}

/** Apply CAN_MATERIALS overrides to the loaded GLB (matched by material name). */
export function tuneCanMaterials(scene) {
  scene.traverse((o) => {
    if (!o.isMesh) return
    const m = o.material
    const overrides = CAN_MATERIALS[m.name]
    if (overrides) Object.assign(m, overrides)
    if (m.name === 'Water' && isTouchDevice()) Object.assign(m, WATER_LITE)
    if (!m.userData.spotPatched) {
      m.userData.spotPatched = true
      m.onBeforeCompile = addSpotFalloff
      m.customProgramCacheKey = () => 'can-spot'
    }
    m.needsUpdate = true
  })
}

function addSpotFalloff(shader) {
  Object.assign(shader.uniforms, CAN_SPOT)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSpotPos;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvSpotPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSpotPos;\nuniform float uSpot, uSpotTop, uSpotH;')
    .replace(
      '#include <opaque_fragment>',
      `float spotH = clamp((vSpotPos.y - (uSpotTop - uSpotH)) / uSpotH, 0.0, 1.0);
      float pool = mix(0.42, 1.25, pow(spotH, 1.5)); // floor keeps some front light low on the can
      outgoingLight *= mix(1.0, pool, uSpot);
      #include <opaque_fragment>`,
    )
}
