'use client'

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Center, useGLTF } from '@react-three/drei'
import { markModelReady, useLoad } from '@/store/useLoad'
import { MathUtils } from 'three'
import { gsap, useGSAP } from '@/lib/gsap'
import { CAN, headlineAnchor } from '@/config/hero'
import {
  LINEUP,
  PRODUCT_POSE as PP,
  SWITCH,
  cardPose,
  hoverFlip,
  productPose,
} from '@/config/product'
import { FLAVOURS } from '@/data/flavours'
import { CAN_SPOT, tuneCanMaterials } from '@/lib/canMaterials'
import { scrollState } from '@/store/scrollState'
import { useStage } from '@/store/useStage'
import { canDrag, useFlavour } from '@/store/useFlavour'
import useThemeMix from '@/hooks/useThemeMix'
import Spotlight from './Spotlight'

const URLS = FLAVOURS.map((f) => f.model)
const TAU = Math.PI * 2
const HERO_SPOT_SPREAD = 1.6 // the hero's light opens a little wider at the bottom (the top stays narrow)
const { lerp } = MathUtils
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const smooth = (t) => t * t * (3 - 2 * t)
const frameError = { reported: false }
const LINEUP_LAND_MOBILE = 0.42 // phones: landed once the range section's top is 42% down the screen
// Phones: the hero spot and the red section's spot are almost the same place on a tall
// screen, so a straight move barely shifts the can while the whole section slides past
// (it looks left behind in the hero). Instead it rises with your swipe as the hero
// scrolls away, peaking near the top, then drops into its place as the red section arrives.
const PHONE_FLIGHT = { peakAt: 0.42, peakY: 0.3 } // peak: at 42% of the trip, centre 30% down the screen
const easeOut = (t) => 1 - (1 - t) ** 1.4 // starts close to the finger's speed, slows into the peak
/**
 * How far a section has risen into view, measured from the page itself right now:
 * 0 when its top is at the bottom of the screen, 1 when its top reaches the top (or,
 * with `clampToEnd`, when the page can't scroll any further). Measuring every frame
 * means it's never stale, whatever loads or shifts and however fast you scroll.
 */
const els = {}
function liveProgress(selector, clampToEnd, endAt = 0) {
  const el = (els[selector] ||= document.querySelector(selector))
  if (!el || !el.isConnected) {
    els[selector] = null
    return null
  }
  const vh = window.innerHeight
  const y = window.scrollY
  const top = el.getBoundingClientRect().top + y // where the section starts on the page
  const start = top - vh
  let end = top - vh * endAt // endAt: finish when the top is this far down the screen (0 = at the top)
  if (clampToEnd) end = Math.min(end, document.documentElement.scrollHeight - vh)
  return MathUtils.clamp((y - start) / Math.max(1, end - start), 0, 1)
}

/**
 * The can rides exactly with the page: its flight is the section's live position, with no
 * extra easing of its own (Lenis already smooths the scroll), so it can never trail the
 * red section, at any speed.
 */
const follow = (current, target) => target

/**
 * Fade a whole can in or out (k: 1 = solid, 0 = gone). While fading it's drawn see-through
 * on top of the incoming can — same shape in the same place — so the two blend like a
 * cross-dissolve instead of popping from one to the other.
 */
function setCanOpacity(group, k) {
  group.traverse((o) => {
    if (!o.isMesh) return
    ;[o.material].flat().forEach((m) => {
      const base = (m.userData.base ||= {
        opacity: m.opacity,
        transparent: m.transparent,
        depthWrite: m.depthWrite,
      })
      const transparent = k < 1 || base.transparent
      if (m.transparent !== transparent) {
        m.transparent = transparent
        m.needsUpdate = true
      }
      m.opacity = base.opacity * k
      m.depthWrite = k < 1 ? false : base.depthWrite
    })
  })
  group.scale.setScalar(k < 1 ? 1.004 : 1) // a hair larger, so it never z-fights the can under it
}

/**
 * The can. Scroll moves it from its hero spot (in front of the headline) to the
 * product section (right side, tilted), spinning twice on the way. Picking another
 * flavour spins it once more and swaps the model at the half-turn.
 */
export default function CanModel({ pointer }) {
  const stage = useRef() // position + scale along the scroll path
  const pose = useRef() // tilt + scroll spins
  const intro = useRef() // rise-in animation offset
  const inner = useRef() // mouse tilt + idle motion
  const swap = useRef() // flavour-change spin
  const models = useRef([])
  const [initial] = useState(() => useFlavour.getState().index)
  // shown: the can being shown; from: the can fading out over it (-1 = none), fade 0 → 1
  const swapState = useRef({
    shown: initial,
    spin: 0,
    dir: 1,
    drag: 0,
    from: -1,
    fade: 1,
    fadeFor: 0.3,
  })
  const progress = useRef(0)
  const landing = useRef(0) // smoothed scrollState.lineup

  const viewport = useThree((s) => s.viewport)
  const size = useThree((s) => s.size)
  const darkMix = useThemeMix(2.2)

  // Spin about the can's own axis first, then tilt (so the spins look like a spinning can).
  useLayoutEffect(() => void (pose.current.rotation.order = 'ZXY'), [])
  // In its card it can be dragged round (y) and tipped (x) in free-rotate mode.
  useLayoutEffect(() => void (stage.current.rotation.order = 'YXZ'), [])

  const px = viewport.width / size.width

  // The navbar logo's centre (px): the flavour section's spotlight shines from it.
  const [logo, setLogo] = useState(null)
  useEffect(() => {
    const measure = () => {
      const r = document.querySelector('[data-logo]')?.getBoundingClientRect()
      if (r) setLogo([r.left + r.width / 2, r.top + r.height / 2])
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [size.width, size.height])

  // A: hero — sized and placed from the headline.
  const anchor = headlineAnchor(size.width, size.height)
  const L = anchor.mobile ? CAN.layout.mobile : CAN.layout.desktop
  const canW = size.width * L.width(size.width) * px
  const scale = canW / CAN.rawDiameter
  const canH = CAN.rawHeight * scale
  const topPx = anchor.mobile
    ? size.height * L.topPct
    : anchor.capTop + anchor.fontSize * L.topBelowCap
  const ax = (size.width * L.centerX - size.width / 2) * px
  const ay = (size.height / 2 - topPx) * px - canH / 2

  // B: product section — right of centre, bigger.
  const B = productPose(size.width, size.height)
  const bx = (B.x - size.width / 2) * px
  const by = (size.height / 2 - B.y) * px
  const bScale = (B.canH * px) / canH

  // Intro: rise up from below the fold the moment the loader starts lifting away (not
  // after it has gone), so the can is already arriving as the page is revealed.
  useGSAP(() => {
    const rise = () => gsap.fromTo(intro.current.position, { y: -1.5 }, { y: 0, duration: 1.3, ease: 'expo.out' })
    if (useLoad.getState().lifting || useLoad.getState().done) return void rise()
    intro.current.position.y = -1.5
    return useLoad.subscribe((s, prev) => s.lifting && !prev.lifting && rise())
  }, [])

  // Flavour change: one quick turn, swapping the model when it's edge-on.
  useEffect(
    () =>
      useFlavour.subscribe((s, prev) => {
        if (s.index === prev.index) return
        const st = swapState.current
        gsap.killTweensOf(st)
        // Cross-dissolve from the current can to `to` over `secs`.
        const dissolve = (to, secs) => {
          if (st.shown === to) return
          if (st.from >= 0 && models.current[st.from]) {
            setCanOpacity(models.current[st.from], 1) // finish any fade still running
          }
          st.from = st.shown
          st.shown = to
          st.fade = 0
          st.fadeFor = secs
        }
        // Silent swap (heading back to the hero, mid-flight while the can is spinning
        // fastest): no extra turn, just a slow dissolve into Original Black.
        if (s.quiet) {
          dissolve(s.index, 0.9)
          if (st.spin > 0 && st.spin < 1)
            gsap.to(st, { spin: 1, duration: 0.4, ease: 'power2.out' }) // finish a turn in progress
          return
        }
        st.dir = s.dir || 1
        // After a drag, carry on from where the hand let go instead of starting over.
        st.spin = Math.min(Math.abs(canDrag.handoff) / TAU, 0.45)
        st.drag = 0
        canDrag.handoff = 0
        gsap.to(st, {
          spin: 1,
          // a click lets the title change first; a drag carries on from the hand at once
          delay: s.drag ? 0 : SWITCH.lead,
          duration: 1.1 * (1 - st.spin * 0.6),
          ease: 'power3.inOut',
          // dissolve into the new can around the half-turn, while it's edge-on and fastest
          onUpdate: () => {
            if (st.spin >= 0.38) dissolve(s.index, 0.32)
          },
        })
      }),
    [],
  )

  useFrame((state, delta) => {
    // A single bad frame must never freeze the can (it would sit wherever it was while
    // the rest of the page moves on): report it once and carry on with the next frame.
    try {
      const t = state.clock.elapsedTime

      // Scroll progress, eased once more on top of Lenis for a silky glide.
      // (measured live from the page every frame, and followed exactly)
      const productNow = liveProgress('[data-scroll="product"]', false) ?? scrollState.product
      progress.current = follow(progress.current, productNow, delta)
      // The hero's paper layer pauses while the red section covers the hero, and wakes up
      // while the hero is still covered (half a screen early), so any start-up cost is paid
      // before you see it.
      const productEl = document.querySelector('[data-scroll="product"]')
      const coverTop = productEl ? productEl.getBoundingClientRect().top / window.innerHeight : 1
      const hidden = coverTop < -0.5
      if (useStage.getState().heroHidden !== hidden) useStage.setState({ heroHidden: hidden })
      scrollState.p = progress.current
      // mostly linear, so the can moves (and spins) from the very first pixel the red section
      // moves, with just a touch of easing at the ends
      const e = MathUtils.lerp(progress.current, easeInOut(progress.current), 0.3)
      const mid = Math.sin(Math.PI * e) // 0 at both ends, 1 halfway

      // Heading back to the hero: dissolve back into Original Black mid-flight, while the
      // can spins fastest, with no extra turn — the change just isn't noticed.
      if (e <= SWITCH.backToRed && useFlavour.getState().index !== 0)
        useFlavour.getState().select(0, 1, { quiet: true })

      // Path: A → B with an upward arc, coming toward the camera mid-way.
      // (phones: up with the swipe, then down into the red section; see PHONE_FLIGHT)
      let pathY = lerp(ay, by, e) + mid * PP.midLift * canH
      if (anchor.mobile) {
        const peakY = (size.height / 2 - size.height * PHONE_FLIGHT.peakY) * px
        const k = PHONE_FLIGHT.peakAt
        pathY =
          e < k
            ? lerp(ay, peakY, easeOut(e / k))
            : lerp(peakY, by, easeInOut((e - k) / (1 - k)))
      }
      stage.current.position.set(lerp(ax, bx, e), pathY, mid * PP.midZ)
      stage.current.scale.setScalar(lerp(1, bScale, e))

      // Two full spins about the can's axis while it travels, plus a lean that peaks mid-way.
      const [rx, ry, rz] = CAN.rotation
      pose.current.rotation.set(
        lerp(rx, PP.rotation[0], e),
        lerp(ry, PP.rotation[1], e) + e * PP.spins * TAU,
        lerp(rz, PP.rotation[2], e) - mid * PP.midTilt,
      )

      // Range section rising: drop down into the last card, flipping forward on the way,
      // and settle upright, front on. Once there it rides along with the card.
      // (on phones the whole row of cards is in view long before the section's top reaches
      // the top of the screen, so the can lands earlier: it's settled in its card by the time
      // you'd stop to look, never left hanging half-flipped outside it)
      const lineupNow = liveProgress('[data-scroll="lineup"]', true, size.width < 768 ? LINEUP_LAND_MOBILE : 0) ?? scrollState.lineup
      landing.current = follow(landing.current, lineupNow, delta)
      scrollState.l = landing.current
      const q = easeInOut(landing.current)
      const card = q > 0 ? cardPose(scrollState.cards[2], state.gl.domElement, size, px) : null
      if (card) {
        const arc = Math.sin(Math.PI * q)
        stage.current.position.set(lerp(bx, card.x, q), lerp(by, card.y, q), arc * LINEUP.drift)
        stage.current.scale.setScalar(lerp(bScale, card.canH / canH, q))
        const R = LINEUP.rotation
        pose.current.rotation.set(
          lerp(PP.rotation[0], R[0], q) + q * LINEUP.flips * TAU,
          lerp(PP.rotation[1], R[1], q) + PP.spins * TAU,
          lerp(PP.rotation[2], R[2], q),
        )
      }

      // Tilt toward the cursor: turn (y), nod (x), lean (z). Damped for smoothness.
      // (none once the can stands in its card)
      const g = inner.current
      const { lean, nod, turn, smoothing } = CAN.tilt
      const p = pointer.current
      const free = 1 - q
      g.rotation.y = MathUtils.damp(
        g.rotation.y,
        (p.x * turn + Math.sin(t * 0.5) * 0.04) * free,
        smoothing,
        delta,
      )
      g.rotation.x = MathUtils.damp(g.rotation.x, -p.y * nod * free, smoothing, delta)
      g.rotation.z = MathUtils.damp(g.rotation.z, -p.x * lean * free, smoothing, delta)
      g.position.y = Math.sin(t * 0.9) * canH * 0.008 * free

      // Flavour swap: spin, a slight dip in size, and show the chosen model.
      const sw = swapState.current
      // Live drag follows the hand closely; when released it springs back softly.
      sw.drag = MathUtils.damp(sw.drag, canDrag.rot, canDrag.active ? 18 : 6, delta)
      swap.current.rotation.y = sw.dir * sw.spin * TAU + sw.drag
      // standing in its card: a hover makes it hop and flip end over end, like the others
      const h = card && landing.current > 0.98 ? hoverFlip(2, performance.now() / 1000) : null
      // free-rotate turns (eased in as it lands, so a turned can unwinds as it flies off)
      const held = card ? MathUtils.smoothstep(landing.current, 0.9, 1) : 0
      const ft = scrollState.turn[2]
      stage.current.rotation.set((h ? h.turn * TAU : 0) + ft.x * held, ft.y * held, 0)
      if (h) stage.current.position.y += h.lift * LINEUP.flipLift * card.canH

      swap.current.scale.setScalar(1 - Math.sin(Math.PI * sw.spin) * 0.08)
      if (sw.from >= 0) {
        sw.fade = Math.min(1, sw.fade + delta / sw.fadeFor)
        const old = models.current[sw.from]
        if (old) setCanOpacity(old, sw.fade < 1 ? 1 - smooth(sw.fade) : 1)
        if (sw.fade >= 1) sw.from = -1
      }
      models.current.forEach((m, i) => m && (m.visible = i === sw.shown || i === sw.from))

      // Lights off: the can is lit from above and falls off into shadow lower down
      // (following it from the hero spot to the product spot).
      const hNow = lerp(canH, B.canH * px, e)
      CAN_SPOT.uSpot.value = darkMix.current
      CAN_SPOT.uSpotTop.value = (anchor.mobile ? pathY : lerp(ay, by, e)) + hNow * 0.55
      CAN_SPOT.uSpotH.value = hNow * 1.05
      // in the range section every can stands at the same height, each under its own lamp
      if (card) {
        // (a gentle fall-off: the whole label stays readable, only the base sinks a little)
        CAN_SPOT.uSpotTop.value = lerp(CAN_SPOT.uSpotTop.value, card.y + card.canH * 0.6, q)
        CAN_SPOT.uSpotH.value = lerp(CAN_SPOT.uSpotH.value, card.canH * 2.2, q)
      }
    } catch (err) {
      if (!frameError.reported) console.error('Can frame failed:', err)
      frameError.reported = true
    }
  })

  return (
    <>
      {/* Lights off — hero: a lamp just above the screen, straight down onto the can.
          It switches off as soon as you start scrolling away. */}
      <Spotlight
        apex={[ax, viewport.height / 2 + canH * 0.15]}
        target={[ax, ay + canH * 0.15]}
        canW={canW}
        canH={canH}
        when={(p) => p < 0.1}
        spread={HERO_SPOT_SPREAD}
      />
      {/* Lights off — product section: shines from the Upshift logo onto the can, and
          strikes once the section has settled. */}
      <Spotlight
        apex={
          logo
            ? [(logo[0] - size.width / 2) * px, (size.height / 2 - logo[1]) * px]
            : [0, viewport.height / 2]
        }
        target={[bx - B.canW * px * 0.1, by + B.canH * px * 0.12]}
        canW={B.canW * px}
        canH={B.canH * px}
        when={(p) => p > 0.92 && scrollState.lineup < 0.02}
        seed={5}
      />

      <group ref={stage} position={[ax, ay, 0]}>
        <group ref={pose} rotation={CAN.rotation}>
          <group ref={intro}>
            <group ref={inner}>
              <group ref={swap}>
                {/* each flavour loads on its own; all three are ready (on the GPU, shaders compiled)
                    before the loader lifts, so switching or scrolling never stalls on a first upload */}
                {URLS.map((url, i) => (
                  <group key={url} ref={(el) => (models.current[i] = el)} visible={i === initial}>
                    {(
                      <Suspense fallback={null}>
                        <FlavourCan url={url} scale={scale} />
                      </Suspense>
                    )}
                  </group>
                ))}
              </group>
            </group>
          </group>
        </group>
      </group>
    </>
  )
}

function FlavourCan({ url, scale }) {
  const { scene } = useGLTF(url)
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const root = useThree((s) => s.scene)
  // Re-tune the exported Blender materials for the web lighting setup.
  useLayoutEffect(() => tuneCanMaterials(scene), [scene])
  // Warm up the GPU as soon as a flavour loads (textures uploaded, shaders compiled) even
  // while it's hidden, so switching to it later doesn't stall the can mid-spin.
  useEffect(() => {
    scene.traverse((o) => {
      if (!o.material) return
      ;[o.material]
        .flat()
        .forEach((m) => Object.values(m).forEach((v) => v?.isTexture && gl.initTexture(v)))
    })
    let live = true
    gl.compileAsync(scene, camera, root)
      .catch(() => {})
      .finally(() => live && markModelReady())
    return () => void (live = false)
  }, [scene, gl, camera, root])
  return (
    <Center scale={scale}>
      <primitive object={scene} />
    </Center>
  )
}

useGLTF.preload(URLS[0])
