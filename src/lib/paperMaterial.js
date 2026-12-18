import { DoubleSide, MeshBasicMaterial, Vector3 } from 'three'
import { PAPER_ASPECT, PAPER_PAD_UV } from './paperTexture'

/**
 * MeshBasicMaterial whose vertices bend/fold/flutter on the GPU.
 * Works on a subdivided plane in its local XY space. Uniforms live on
 * material.userData.uniforms; update their .value every frame.
 *
 *  uBend  – cylindrical curl along the width (edges lift)
 *  uFold  – diagonal fold (opposite corners go opposite ways)
 *  uWave  – travelling flutter amplitude
 *  uNeon  – 0 = printed paper, 1 = "lights off": a dark glass sheet with a glowing
 *           neon outline and faintly lit text lines (blends smoothly in between)
 *
 * Output is premultiplied, so the neon glow adds light over the dark page.
 */
export function createPaperMaterial({ map, color, halfSize, neonColor, softness = 1 }) {
  const uniforms = {
    uHalf: { value: halfSize },
    uBend: { value: 0 },
    uFold: { value: 0 },
    uWave: { value: 0 },
    uTime: { value: 0 },
    uPhase: { value: Math.random() * 10 },
    uNeon: { value: 0 },
    // sRGB values: the neon is mixed after the colour-space conversion
    uNeonColor: { value: new Vector3(...neonColor) },
    uPadUv: { value: PAPER_PAD_UV },
    uAspect: { value: PAPER_ASPECT },
    uSoft: { value: softness },
  }

  const material = new MeshBasicMaterial({
    map,
    color,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
  })

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec2 uHalf;
        uniform float uBend, uFold, uWave, uTime, uPhase;
        varying float vShade;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec2 n = position.xy / uHalf;                 // -1..1 across the sheet
        float w = sin(n.x * 2.4 + uTime * 1.7 + uPhase);
        float dz = uBend * n.x * n.x + uFold * n.x * n.y + w * uWave;
        transformed.z += dz * uHalf.x;
        // slope → fake light so curls read as real folds
        float slope = uBend * 2.0 * n.x + uFold * n.y + cos(n.x * 2.4 + uTime * 1.7 + uPhase) * 2.4 * uWave;
        vShade = clamp(1.0 - slope * 0.22, 0.72, 1.06);`,
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vShade;
        uniform float uNeon, uAspect, uSoft, uTime, uPhase;
        uniform vec3 uNeonColor;
        uniform vec2 uPadUv;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `vec4 paper = gl_FragColor;              // already premultiplied
        paper.rgb *= vShade;
        gl_FragColor = paper;

        // skipped entirely in light mode, so the papers stay cheap to draw
        if (uNeon > 0.001) {

        // --- neon: signed distance to the sheet's edge, in sheet widths ---
        vec2 q = (vMapUv - 0.5) / (0.5 - uPadUv);            // -1..1 at the edges
        vec2 p = q * vec2(0.5, 0.5 * uAspect);
        vec2 e = abs(p) - vec2(0.5, 0.5 * uAspect);
        float sd = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0);

        float tube = exp(-pow(sd / (0.0055 * uSoft), 2.0));            // hot thin line
        float halo = exp(-abs(sd) / (0.03 * uSoft)) * (sd > 0.0 ? 1.0 : 0.6);
        float inside = 1.0 - smoothstep(-0.003 * uSoft, 0.003 * uSoft, sd);

        // printed lines from the texture glow faintly, like backlit text
        vec3 tex = texture2D(map, vMapUv).rgb;
        float ink = inside * clamp((0.9 - dot(tex, vec3(0.333))) * 3.0, 0.0, 1.0);

        // a slow shimmer runs around the tube
        float shimmer = 0.85 + 0.15 * sin(atan(q.y, q.x) * 3.0 - uTime * 1.3 + uPhase);
        float lit = mix(1.0, vShade, 0.7);   // folds still catch light
        vec3 hot = mix(uNeonColor, vec3(1.0), 0.6);
        vec3 glow = (hot * tube * 1.4 + uNeonColor * halo * 0.75 * shimmer + uNeonColor * ink * 0.28) * lit;
        // dark tinted glass inside so sheets still read as solid
        float alpha = clamp(tube + halo * 0.5 + inside * 0.6, 0.0, 1.0);
        vec4 neon = vec4(glow + uNeonColor * 0.025 * inside, alpha);

        gl_FragColor = mix(paper, neon, uNeon);
        }
        #include <dithering_fragment>`,
      )
  }

  material.userData.uniforms = uniforms
  return material
}
