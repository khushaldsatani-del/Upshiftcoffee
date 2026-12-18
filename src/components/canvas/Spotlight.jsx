'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  PlaneGeometry,
  Object3D,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from 'three'
import { SPOTLIGHT as S } from '@/config/hero'
import { flicker, useTheme } from '@/store/useTheme'
import { scrollState } from '@/store/scrollState'

// "Screen" light: colour is added and alpha = brightness, so once the browser composites
// the canvas, whatever is behind (papers, page) is brightened, never darkened.
const SCREEN = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendSrcAlpha: OneFactor,
  blendDstAlpha: OneMinusSrcAlphaFactor,
}
const SCREEN_OUT = 'gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)));'
const DOWN = new Vector3(0, -1, 0)

/**
 * Lights-off spotlight: a real spot light plus a soft glow of light (no visible beam edges)
 * with dust drifting
 * through it, shining from `apex` onto `target` (world x/y, z = 0).
 * It switches itself: on (with a stutter, like a stage lamp striking) while lights are off
 * and `when(scrollProgress)` is true; off (quick fade) otherwise.
 */
export default function Spotlight({ apex, target, canW, canH, when, seed = 3, spread: bottomSpread = 1 }) {
  const light = useRef()
  const beam = useRef()
  const dust = useRef()
  const sw = useRef({ on: false, at: 0, k: 0 })
  const aim = useMemo(() => new Object3D(), [])

  // Beam runs from the lamp through the target and a little past it.
  const [ax, ay] = apex
  const [tx, ty] = target
  const dist = Math.hypot(tx - ax, ty - ay)
  const length = dist + canH * S.beamPastCan
  const radiusTop = canW * S.lampRadius
  const radiusBottom = canW * S.beamRadius * 0.7 * bottomSpread // spread: widens only the far (bottom) end
  const quaternion = useMemo(
    () => new Quaternion().setFromUnitVectors(DOWN, new Vector3(tx - ax, ty - ay, 0).normalize()),
    [ax, ay, tx, ty],
  )

  // A flat card facing the camera, wide enough that the glow fades out long before its
  // edges: only brightness shows, never the shape of a cone.
  const spread = radiusBottom * 2.6
  const pad = radiusTop * 2.5 // card reaches a little above the lamp, for the glow around it
  const beamGeometry = useMemo(() => {
    const g = new PlaneGeometry(spread, length + pad)
    g.translate(0, (pad - length) / 2, 0) // lamp at the origin, light falling down (−y)
    return g
  }, [spread, length, pad])
  const dustGeo = useMemo(() => dustGeometry(radiusTop, radiusBottom, length), [radiusTop, radiusBottom, length])
  useEffect(() => () => beamGeometry.dispose(), [beamGeometry])
  useEffect(() => () => dustGeo.dispose(), [dustGeo])

  const beamMaterial = useMemo(
    () =>
      new ShaderMaterial({
        ...SCREEN,
        uniforms: {
          uOpacity: { value: 0 },
          uTime: { value: 0 },
          uColor: { value: new Vector3(...S.beamColor) },
          uTop: { value: 0 }, // beam half-width at the lamp / at the end, as fractions of the card's half-width
          uBottom: { value: 0 },
          uApexV: { value: 1 }, // the lamp's v on the card
          uCard: { value: new Vector3(1, 1, 1) }, // card width, card height, lamp glow radius (world)
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uOpacity, uTime, uTop, uBottom, uApexV;
          uniform vec3 uCard;
          uniform vec3 uColor;
          varying vec2 vUv;
          void main() {
            float t = (uApexV - vUv.y) / uApexV;                // 0 at the lamp → 1 at the far end
            float halfW = mix(uTop, uBottom, max(t, 0.0));       // the light widens as it falls
            float x = (vUv.x - 0.5) * 2.0 / halfW;
            float across = exp(-x * x * 2.4);                    // gaussian: no edge anywhere
            // natural falloff: light thins with distance (≈ inverse-square), eases in below
            // the lamp and dissolves past the can
            // starts right at the lamp (no gap), thins with distance and dissolves past the can
            // (above the lamp it fades out smoothly too: no hard line anywhere)
            float start = t < 0.0 ? exp(-pow(t / 0.035, 2.0)) : 1.0;
            float along = start / (1.0 + 3.5 * max(t, 0.0) * max(t, 0.0)) * smoothstep(1.0, 0.65, t);
            float drift = 0.95 + 0.05 * sin(vUv.x * 7.0 + uTime * 0.2 + t * 4.0);
            // soft glow around the lamp itself, so the light visibly comes from it
            vec2 fromLamp = vec2((vUv.x - 0.5) * uCard.x, (vUv.y - uApexV) * uCard.y) / uCard.z;
            float halo = exp(-dot(fromLamp, fromLamp)) * 0.9;
            vec3 c = uColor * (across * along * drift + halo) * uOpacity;
            ${SCREEN_OUT}
          }`,
      }),
    [], // widths/positions are set in the effect below when they change
  )
  useEffect(() => {
    const u = beam.current.material.uniforms
    u.uTop.value = radiusTop / (spread / 2)
    u.uBottom.value = radiusBottom / (spread / 2)
    u.uApexV.value = length / (length + pad)
    u.uCard.value.set(spread, length + pad, radiusTop * 1.1)
  }, [radiusTop, radiusBottom, spread, length, pad])

  const dustMaterial = useMemo(
    () =>
      new ShaderMaterial({
        ...SCREEN,
        uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 }, uSize: { value: 1 }, uColor: { value: new Vector3(...S.beamColor) } },
        vertexShader: /* glsl */ `
          attribute float aSeed;
          uniform float uTime, uSize;
          varying float vTwinkle;
          void main() {
            vec3 p = position;
            float t = uTime * (0.05 + aSeed * 0.07);
            p.x += sin(t * 6.0 + aSeed * 40.0) * 0.05;
            p.y += sin(t * 4.0 + aSeed * 17.0) * 0.08;
            p.z += cos(t * 5.0 + aSeed * 23.0) * 0.05;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            vTwinkle = 0.4 + 0.6 * sin(uTime * (0.7 + aSeed) + aSeed * 60.0);
            gl_PointSize = uSize * (0.6 + aSeed) * (6.0 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uOpacity;
          uniform vec3 uColor;
          varying float vTwinkle;
          void main() {
            float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
            vec3 c = uColor * a * a * vTwinkle * uOpacity;
            ${SCREEN_OUT}
          }`,
      }),
    [],
  )
  useEffect(() => () => [beamMaterial, dustMaterial].forEach((m) => m.dispose()), [beamMaterial, dustMaterial])

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime
    const s = sw.current
    // Switch: lights off AND this light's part of the scroll.
    const want = useTheme.getState().dark && when(scrollState.p)
    if (want !== s.on) {
      s.on = want
      s.at = time
    }
    const goal = s.on ? flicker(time - s.at - S.delay, seed) : 0
    s.k += (goal - s.k) * Math.min(1, delta * (s.on ? 14 : 7))
    const k = s.k
    const visible = k > 0.002

    light.current.intensity = k * S.intensity
    light.current.visible = visible
    const b = beam.current.material.uniforms
    b.uOpacity.value = k * S.beamOpacity
    b.uTime.value = time
    beam.current.visible = visible
    const d = dust.current.material.uniforms
    d.uOpacity.value = k * S.dustOpacity
    d.uTime.value = time
    d.uSize.value = state.gl.getPixelRatio() * S.dustSize
    dust.current.visible = visible
  })

  return (
    <>
      <primitive object={aim} position={[tx, ty, 0]} />
      <spotLight
        ref={light}
        position={[ax, ay, canH * S.lampZ]}
        target={aim}
        angle={S.angle}
        penumbra={S.penumbra}
        decay={0}
        intensity={0}
        color={S.lightColor}
      />
      <group position={[ax, ay, 0]} quaternion={quaternion}>
        <mesh ref={beam} geometry={beamGeometry} material={beamMaterial} renderOrder={5} />
        <points ref={dust} geometry={dustGeo} material={dustMaterial} renderOrder={6} />
      </group>
    </>
  )
}

/** Dust motes scattered through the cone (seeded, so the same every load). */
function dustGeometry(radiusTop, radiusBottom, length) {
  const count = S.dust
  const pos = new Float32Array(count * 3)
  const seed = new Float32Array(count)
  let r = 7
  const rand = () => ((r = (r * 16807) % 2147483647) - 1) / 2147483646
  for (let i = 0; i < count; i++) {
    const h = rand()
    const rad = (radiusTop + (radiusBottom - radiusTop) * h) * Math.sqrt(rand()) * 0.8
    const a = rand() * Math.PI * 2
    pos.set([Math.cos(a) * rad, -h * length, Math.sin(a) * rad], i * 3)
    seed[i] = rand()
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('aSeed', new BufferAttribute(seed, 1))
  return g
}
