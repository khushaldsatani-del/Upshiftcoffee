'use client'

import { useEffect, useRef, useState } from 'react'
import { useTheme } from '@/store/useTheme'

/**
 * The pour photo, brought to life in a small WebGL shader that moves its own pixels.
 *
 * The coffee pours continuously (the mouse doesn't affect it): it drifts down the stream (two staggered phases, so it never
 *    stretches), sways a little, glints; the surface churns where it lands.
 * Where the stream isn't, a copy of the photo with the stream painted out shows through.
 *
 * Lights off: the room goes black; the coffee becomes a neon tube (white-hot core,
 * amber glow, wide bloom), and the glass and can keep only
 * their highlights, warmed where the neon is close.
 *
 * A flow map (R = stream, G = landing surface, B = the stream's full width) says where
 * each effect applies. The photo is fitted like `object-fit: cover`, centred on `focus` (fractions of the photo).
 */

// The stream's centre line in photo coordinates (x, y as fractions), traced from the photo.
const PATH = [
  [412, 140], [402, 160], [388, 182], [375, 205], [366, 235], [359, 270],
  [352, 305], [346, 340], [341, 375], [338, 405], [337, 435],
].map(([x, y]) => [x / 1000, y / 629.7])
const MOUTH = 0.25 // where the coffee leaves the can (photo y)
const LAND = 0.69 // where it lands on the coffee
const GRAVITY = 4.4 // photo heights / s² (the fall takes ~0.4 s, like the photo's scale)
const EXIT = 0.35 // speed leaving the can
const DROPS = 10

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uImage, uFlow, uClean;
uniform vec2 uView, uImg, uFocus;
uniform float uTime, uDark, uOn, uHead, uTail, uOldTail;
uniform vec2 uPath[${PATH.length}];
uniform vec4 uDrop[${DROPS}]; // y, half-length, width (0 = none), seed
out vec4 color;

vec2 photoUV(vec2 frag) {
  float s = max(uView.x / uImg.x, uView.y / uImg.y);
  vec2 size = uImg * s;
  vec2 off = (uView - size) * uFocus;
  return (vec2(frag.x, uView.y - frag.y) - off) / size;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
float centreX(float y) {
  for (int i = 0; i < ${PATH.length - 1}; i++) {
    vec2 a = uPath[i], b = uPath[i + 1];
    if (y >= a.y && y <= b.y) return mix(a.x, b.x, (y - a.y) / (b.y - a.y));
  }
  return y < uPath[0].y ? uPath[0].x : uPath[${PATH.length - 1}].x;
}
// How much of the stream exists at q: the running column between tail and head, plus drops.
float present(vec2 q, float aspect) {
  float col = smoothstep(uTail - 0.004, uTail + 0.004, q.y) * (1.0 - smoothstep(uHead - 0.006, uHead + 0.004, q.y));
  // the end of the previous pour, still falling when a new one starts
  col = max(col, smoothstep(uOldTail - 0.004, uOldTail + 0.004, q.y));
  float d = 0.0;
  float dx = (q.x - centreX(q.y)) * aspect;
  for (int i = 0; i < ${DROPS}; i++) {
    vec4 k = uDrop[i];
    if (k.z <= 0.0) continue;
    float dy = (q.y - k.x) / k.y;
    float wob = (hash(vec2(k.w, 3.0)) - 0.5) * 0.006;
    float e = pow((dx - wob) / k.z, 2.0) + dy * dy;
    d = max(d, 1.0 - smoothstep(0.55, 1.0, e));
  }
  return max(col, d);
}

void main() {
  vec2 uv = photoUV(gl_FragCoord.xy);
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) { color = vec4(vec3(0.0), 1.0); return; }
  float aspect = uImg.x / uImg.y;
  vec3 m0 = texture(uFlow, uv).rgb;
  float surf = m0.g;

  // a little sway along the falling stream (more while it's gushing)
  float sway = (sin(uv.y * 70.0 - uTime * 9.0) * 0.0011 + sin(uv.y * 23.0 - uTime * 4.3) * 0.0008) * (0.4 + 0.6 * uOn);
  vec2 p = uv - vec2(sway * step(uv.y, 0.53), 0.0);
  float stream = texture(uFlow, p).r;

  // the photo without its stream (painted out ahead of time)
  vec3 clean = texture(uClean, uv).rgb;

  // the coffee drifting down the stream: two staggered phases, blended
  vec2 dir = normalize(vec2(mix(-0.75, -0.08, smoothstep(0.2, 0.5, uv.y)), 1.0));
  float t1 = fract(uTime * 0.9), t2 = fract(uTime * 0.9 + 0.5);
  vec2 o1 = dir * (t1 - 0.5) * 0.03 * stream;
  vec2 o2 = dir * (t2 - 0.5) * 0.03 * stream;
  vec3 flowing = mix(texture(uImage, p - o1).rgb, texture(uImage, p - o2).rgb, abs(t1 - 0.5) * 2.0);
  float glint = noise(vec2(p.x * 260.0, p.y * 40.0 - uTime * 18.0));
  flowing *= 1.0 + stream * (smoothstep(0.55, 0.95, glint) * 0.35 - 0.06);

  float solid = texture(uFlow, p).b; // the stream's whole width
  float here = solid > 0.002 ? present(p, aspect) : 0.0;
  vec3 c = clean;                                    // stream removed...
  c = mix(c, flowing, solid * here);                  // ...and put back where it exists

  // the landing surface: rings from the hit and churn, calmer when it's only dripping
  vec2 hit = vec2(0.343, 0.69);
  vec2 rp = (uv - hit) * vec2(aspect, aspect * 3.2);
  float r = length(rp);
  float rings = sin(r * 110.0 - uTime * 11.0) * exp(-r * 6.0);
  vec2 churn = vec2(noise(uv * 90.0 + uTime * 1.6) - 0.5, noise(uv * 90.0 - uTime * 1.3 + 7.0) - 0.5);
  float stir = 0.25 + 0.75 * uOn;
  vec2 ripple = (normalize(rp + 1e-5) * rings * 0.0016 + churn * 0.0024) * surf * stir;
  if (surf > 0.002) c = mix(c, texture(uImage, uv + ripple).rgb * (1.0 + rings * 0.06 * surf * stir), surf * (1.0 - solid * here));

  // --- lights off: neon coffee in a black room
  if (uDark > 0.001) {
    float l = luma(c);
    // only light-catching edges remain (glass rim, ice, droplets, the can's lid)
    vec3 night = c * smoothstep(0.4, 0.85, l) * 0.85 * vec3(0.9, 0.94, 1.06);
    // a whisper of the can's red so its shape still reads
    night += c * smoothstep(0.08, 0.25, c.r - c.b) * (1.0 - m0.r) * (1.0 - surf) * 0.13;

    float core = stream * here;
    // bloom: the existing stream, blurred at three widths
    float b1 = 0.0, b2 = 0.0, b3 = 0.0;
    // (only near the stream: the blur taps are the expensive part)
    float nearStream = abs(p.x - centreX(clamp(p.y, 0.22, 0.72))) * aspect;
    bool inBloom = nearStream < 0.075 && p.y > 0.2 && p.y < 0.75;
    for (int k = 0; k < 10; k++) {
      if (!inBloom) break;
      float a = float(k) * 0.6283;
      vec2 o = vec2(cos(a) / aspect, sin(a));
      vec2 q1 = p + o * 0.005, q2 = p + o * 0.013, q3 = p + o * 0.03;
      b1 += texture(uFlow, q1).r * present(q1, aspect);
      b2 += texture(uFlow, q2).r * present(q2, aspect);
      b3 += texture(uFlow, q3).r * present(q3, aspect);
    }
    b1 /= 10.0; b2 /= 10.0; b3 /= 10.0;
    // a tube of light: white-hot centre, saturated amber skin, warm air around it
    float hum = 0.92 + 0.08 * sin(uTime * 50.0) * sin(uTime * 7.3); // faint neon hum
    float flowLine = 0.7 + 0.3 * noise(vec2(p.x * 30.0, p.y * 18.0 - uTime * 6.0));
    vec3 white = vec3(1.0, 0.95, 0.86);
    vec3 amber = vec3(1.0, 0.55, 0.16);
    vec3 ember = vec3(0.95, 0.24, 0.04);
    float hot = smoothstep(0.55, 0.95, core);
    vec3 neon = white * hot * 1.1 + amber * core * 0.9 * flowLine;
    neon += amber * b1 * 0.7 + ember * b2 * 0.65 + ember * b3 * 0.4;
    neon *= hum;
    // the coffee lights up where it's fed: glowing rings, dimmer while it only drips
    float ringGlow = surf * (0.18 + 0.32 * max(rings, 0.0)) * (0.35 + 0.65 * uOn);
    neon += amber * ringGlow * 0.8 + ember * surf * 0.12 * uOn;
    // the glass and the can pick up the neon's colour near it
    night *= 1.0 + vec3(0.9, 0.45, 0.15) * (b3 * 2.5);
    c = mix(c, night + neon, uDark);
  }
  color = vec4(c, 1.0);
}`

function compile(gl, type, src) {
  const s = gl.createShader(type)
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
  return s
}

// Textures are uploaded on a spare unit, so a late upload can never replace one the
// shader is reading (units 0-2 are re-bound every frame anyway).
const SPARE_UNIT = 7

function loadTexture(gl, url, isAlive) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      // the effect was torn down meanwhile (remount, hot reload): leave the context alone
      if (!isAlive()) return resolve(null)
      const t = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0 + SPARE_UNIT)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      resolve({ t, w: img.naturalWidth, h: img.naturalHeight })
    }
    img.onerror = reject
    img.src = url
  })
}

/**
 * The pour, as falling coffee. A running column from `tail` to `head` (photo y): opening
 * the can sends the head down from the opening under gravity; closing it lets the tail
 * go and fall after it. While closed, drops break off the opening every so often.
 */
function createPour() {
  const s = {
    on: true,
    head: LAND, headV: 0, // start mid-pour
    tail: MOUTH, tailV: 0, tailFalling: false,
    oldTail: 2, oldV: 0, // the previous pour's tail, if it's still falling (2 = none)
    drops: [],
    nextDrop: 0,
    since: 0, // seconds since it stopped
    amount: 1, // smoothed on/off, for the churn
  }
  s.set = (on) => {
    if (on === s.on) return
    s.on = on
    if (on) {
      // a new gush: the head leaves the opening; whatever is still falling keeps falling
      if (s.tailFalling && s.tail < LAND) {
        s.oldTail = s.tail
        s.oldV = s.tailV
      }
      s.head = MOUTH
      s.headV = EXIT
      s.tail = MOUTH
      s.tailV = 0
      s.tailFalling = false
    } else {
      s.tailFalling = true
      s.tailV = EXIT
      s.since = 0
      s.nextDrop = 0.25
    }
  }
  s.step = (dt) => {
    s.amount += ((s.on ? 1 : 0) - s.amount) * (1 - Math.exp(-dt * 3))
    if (s.head < LAND) {
      s.headV += GRAVITY * dt
      s.head = Math.min(LAND, s.head + s.headV * dt)
    }
    if (s.oldTail < LAND) {
      s.oldV += GRAVITY * dt
      s.oldTail += s.oldV * dt
      if (s.oldTail >= LAND) s.oldTail = 2
    }
    if (s.tailFalling) {
      s.tailV += GRAVITY * dt
      s.tail = Math.min(LAND + 0.01, s.tail + s.tailV * dt)
    }
    if (!s.on) {
      s.since += dt
      s.nextDrop -= dt
      if (s.nextDrop <= 0) {
        // drops come quickly at first, then slow to an occasional drip
        s.nextDrop = 0.12 + Math.random() * 0.25 + Math.min(1.4, s.since * 0.18)
        s.drops.push({ y: MOUTH + 0.004, v: 0.05 + Math.random() * 0.12, len: 0.006 + Math.random() * 0.008, w: 0.006 + Math.random() * 0.006, seed: Math.random() * 100 })
      }
    }
    for (const d of s.drops) {
      d.v += GRAVITY * dt
      d.y += d.v * dt
    }
    s.drops = s.drops.filter((d) => d.y < LAND + 0.01).slice(-DROPS)
  }
  return s
}

export default function FlowImage({ src, flow, clean, focus = [0.5, 0.5], className = '', alt = '' }) {
  const canvas = useRef()
  const box = useRef()
  const focusX = focus[0]
  const focusY = focus[1]
  // Nothing downloads until the section is about a screen away: on a slow connection the
  // photos would otherwise compete with what the top of the page needs. (A plain
  // loading="lazy" isn't enough: browsers start "lazy" images several screens early.)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '100% 0px' })
    io.observe(box.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!near) return
    const el = canvas.current
    const gl = el.getContext('webgl2', { antialias: false, alpha: false })
    // no WebGL, or reduced motion: the still photo underneath stays
    if (!gl || gl.isContextLost() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const prog = gl.createProgram()
    try {
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT))
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG))
    } catch (err) {
      console.warn('Pour shader unavailable, showing the still photo.', err)
      return
    }
    gl.linkProgram(prog)
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const u = (n) => gl.getUniformLocation(prog, n)
    gl.uniform2fv(u('uPath'), PATH.flat())

    let raf = 0
    let alive = true
    let visible = true
    let photo = null
    let textures = null // [photo, flow map, clean plate], bound to units 0, 1, 2
    const pour = createPour()
    let dark = useTheme.getState().dark ? 1 : 0
    const dropData = new Float32Array(DROPS * 4)

    const resize = () => {
      const r = el.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
      el.width = Math.max(1, Math.round(r.width * dpr))
      el.height = Math.max(1, Math.round(r.height * dpr))
      gl.viewport(0, 0, el.width, el.height)
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) raf = requestAnimationFrame(frame)
    })
    io.observe(el)

    let last = performance.now()
    const frame = (now) => {
      raf = 0
      if (!alive || !visible) return
      // real elapsed time (capped), stepped in small slices so the falling stays right
      // even when frames come slowly
      const dt = Math.min(0.5, (now - last) / 1000)
      last = now

      // it simply keeps pouring; the mouse doesn't change it
      for (let left = dt; left > 1e-6; left -= 1 / 60) pour.step(Math.min(left, 1 / 60))
      dark += ((useTheme.getState().dark ? 1 : 0) - dark) * (1 - Math.exp(-dt * 2.2))

      dropData.fill(0)
      pour.drops.forEach((d, i) => {
        // drops stretch a little as they speed up
        dropData.set([d.y, d.len * (1 + d.v * 0.6), d.w, d.seed], i * 4)
      })

      // React can run this effect twice on the same canvas (it reuses one WebGL context),
      // so always draw with OUR program and OUR three pictures on their own units
      gl.useProgram(prog)
      textures.forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i)
        gl.bindTexture(gl.TEXTURE_2D, t)
      })
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      gl.uniform2f(u('uView'), el.width, el.height)
      gl.uniform2f(u('uImg'), photo.w, photo.h)
      gl.uniform2f(u('uFocus'), focusX, focusY)
      gl.uniform1f(u('uTime'), now / 1000)
      gl.uniform1f(u('uDark'), dark)
      gl.uniform1f(u('uOn'), pour.amount)
      gl.uniform1f(u('uHead'), pour.head)
      gl.uniform1f(u('uTail'), pour.tail)
      gl.uniform1f(u('uOldTail'), pour.oldTail)
      gl.uniform4fv(u('uDrop'), dropData)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      raf = requestAnimationFrame(frame)
    }

    const isAlive = () => alive
    Promise.all([loadTexture(gl, src, isAlive), loadTexture(gl, flow, isAlive), loadTexture(gl, clean, isAlive)]).then((loaded) => {
      if (!alive || loaded.some((x) => !x)) {
        loaded.forEach((x) => x && gl.deleteTexture(x.t))
        return
      }
      photo = loaded[0]
      textures = loaded.map((x) => x.t)
      gl.useProgram(prog)
      gl.uniform1i(u('uImage'), 0)
      gl.uniform1i(u('uFlow'), 1)
      gl.uniform1i(u('uClean'), 2)
      resize()
      el.dataset.ready = 'true' // fades the canvas in over the plain photo
      raf = requestAnimationFrame(frame)
    })

    const ro = new ResizeObserver(resize)
    ro.observe(el)

    // if the browser drops the GPU context, hide the canvas: the still photo shows instead
    const lost = (e) => {
      e.preventDefault()
      alive = false
      cancelAnimationFrame(raf)
      delete el.dataset.ready
    }
    el.addEventListener('webglcontextlost', lost)
    return () => {
      el.removeEventListener('webglcontextlost', lost)
      delete el.dataset.ready
      textures?.forEach((t) => gl.deleteTexture(t))
      gl.deleteBuffer(buf)
      alive = false
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      gl.deleteProgram(prog)
    }
  }, [near, src, flow, clean, focusX, focusY])

  return (
    <div ref={box} className={className}>
      {/* the still photo underneath: shows at once, and stays if WebGL isn't available */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={near ? src : undefined}
        alt={alt}
        // far down the page: fetched as it comes near, not alongside the page's scripts
        loading="lazy"
        decoding="async"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: `${focusX * 100}% ${focusY * 100}%`,
        }}
      />
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="flow-canvas"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      />
    </div>
  )
}
