import { useEffect, useRef } from 'react'

type Ripple = { x: number; y: number; t: number; strength: number }

// Brightness ramp: index 0 = empty, last = brightest.
const RAMP = ' .:-=+*#%@'
const N = RAMP.length
const ALPHAS = Array.from(RAMP, (_, i) => 0.06 + 0.94 * (i / (N - 1)) ** 1.5)

// Tones: 0 = white field, 1 = aurora green (the site accent), 2 = teal, 3 = violet,
// 4 = magenta fringe (only appears in the `aurora` easter egg)
const TONES = ['255,255,255', '61,220,151', '45,212,191', '167,139,250', '244,114,182']
const BG = '#0a0a0a'
const FONT_STACK = '"JetBrains Mono", ui-monospace, Consolas, monospace'

const CFG = {
  baseAmp: 0.14, // strength of the ambient white wave field
  baseSpeed: 0.0004,
  rippleSpeed: 0.22, // px per ms
  rippleWidth: 28, // px thickness of a ripple ring
  rippleLife: 2400, // ms
  rippleStrength: 0.45,
  clickStrength: 0.9,
  spawnDist: 60, // px the cursor travels before emitting a ripple
  glowRadius: 110,
  glow: 0.5,
  auroraAmp: 0.95, // peak aurora brightness
  auroraBoost: 1.8, // how much cursor energy makes the aurora flare
}
const MAX_RIPPLES = 60

// Cheap deterministic hash → 0..1, for star placement.
function hash(x: number, y: number) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

/** `dazzle`: the `aurora` easter egg. The renderer eases into a full-sky aurora storm and back out. */
export default function AsciiBackground({ dazzle = false, paused = false }: { dazzle?: boolean; paused?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dazzleRef = useRef(dazzle)
  const pausedRef = useRef(paused)

  useEffect(() => {
    dazzleRef.current = dazzle
    pausedRef.current = paused // e.g. while the ski game covers the screen
  }, [dazzle, paused])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const ripples: Ripple[] = []
    const pointer = { x: 0, y: 0, last: -Infinity, touch: false }
    const focus = { x: NaN, y: NaN }
    const spawn = { x: -1e4, y: -1e4 }

    let w = 0
    let h = 0
    let charW = 8
    let lineH = 16
    let cols = 0
    let rows = 0
    let raf = 0
    // per-column / per-cell scratch buffers
    let ridgeTop = new Float32Array(0) // row index where the mountains start
    let ridgeEdgeEnd = new Float32Array(0) // edge glyphs run down to here on steep slopes
    let ridgeChar: string[] = []
    let auroraEdge = new Float32Array(0) // lower edge of curtain (0..1 of height)
    let auroraRay = new Float32Array(0) // vertical streak intensity per column
    let auroraEdge2 = new Float32Array(0)
    let auroraRay2 = new Float32Array(0)
    let auroraEdge3 = new Float32Array(0) // third, low curtain: dazzle mode only
    let auroraRay3 = new Float32Array(0)
    let D = 0 // eased dazzle amount 0..1
    let auroraT = 0 // aurora clock; runs faster while dazzling
    let lastNow = 0
    let cellChar: string[] = []
    let cellBucket = new Int16Array(0)
    const present = new Uint8Array(TONES.length * N)

    function ridgeHeight(x: number) {
      // Layered "peaks" (1-|sin|) give pointy mountain tops.
      return (
        0.085 * (1 - Math.abs(Math.sin(x * 3.3 + 0.7))) +
        0.045 * (1 - Math.abs(Math.sin(x * 8.9 + 2.1))) +
        0.006 * Math.sin(x * 41) +
        0.02
      )
    }

    function resize() {
      if (!canvas || !ctx) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      // Resizing the canvas resets context state, so (re)apply it here.
      const fontSize = w < 640 ? 12 : 14
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `${fontSize}px ${FONT_STACK}`
      ctx.textBaseline = 'top'
      // No ligatures: keep "==", "=>" etc. as separate ASCII cells.
      if ('textRendering' in ctx) (ctx as { textRendering: string }).textRendering = 'optimizeSpeed'
      charW = ctx.measureText('M').width
      lineH = Math.round(fontSize * 1.15)
      cols = Math.ceil(w / charW) + 1
      rows = Math.ceil(h / lineH) + 1

      cellChar = new Array(cols).fill(' ')
      cellBucket = new Int16Array(cols)
      auroraEdge = new Float32Array(cols)
      auroraRay = new Float32Array(cols)
      auroraEdge2 = new Float32Array(cols)
      auroraRay2 = new Float32Array(cols)
      auroraEdge3 = new Float32Array(cols)
      auroraRay3 = new Float32Array(cols)

      // Mountain ridge silhouette (static), with slope-aware edge glyphs.
      ridgeTop = new Float32Array(cols)
      ridgeEdgeEnd = new Float32Array(cols)
      ridgeChar = new Array(cols)
      const xs = (c: number) => (c / cols) * (w / 900) * 1.5 // scale peaks to viewport width
      const top = (c: number) => Math.round(rows * (1 - ridgeHeight(xs(c))))
      for (let c = 0; c < cols; c++) {
        const m = top(c)
        const l = top(c - 1)
        const r = top(c + 1)
        ridgeTop[c] = m
        // Extend the outline down steep slopes so it never has gaps.
        ridgeEdgeEnd[c] = Math.max(m, Math.max(l, r) - 1)
        ridgeChar[c] = l > m && r > m ? '^' : l > m || r < m ? '/' : r > m || l < m ? '\\' : '_'
      }
    }

    function addRipple(x: number, y: number, strength: number, now: number) {
      ripples.push({ x, y, t: now, strength })
      if (ripples.length > MAX_RIPPLES) ripples.splice(0, ripples.length - MAX_RIPPLES)
    }

    function frame(now: number) {
      if (!ctx) return
      if (pausedRef.current) {
        lastNow = now
        raf = requestAnimationFrame(frame)
        return
      }
      const motion = !reduceMotion.matches
      const idle = now - pointer.last > (pointer.touch ? 1500 : 4000)

      // Attention point: real cursor, a wandering ghost when idle, or nothing.
      let fx = pointer.x
      let fy = pointer.y
      let gain = 1
      if (idle) {
        if (motion) {
          fx = w * (0.5 + 0.38 * Math.sin(now * 0.00021))
          fy = h * (0.45 + 0.3 * Math.sin(now * 0.00029 + 1.3))
          gain = 0.6
        } else {
          gain = 0
        }
      }
      if (Number.isNaN(focus.x)) {
        focus.x = fx
        focus.y = fy
      }
      focus.x += (fx - focus.x) * 0.18
      focus.y += (fy - focus.y) * 0.18

      if (motion && gain > 0 && Math.hypot(focus.x - spawn.x, focus.y - spawn.y) > CFG.spawnDist) {
        addRipple(focus.x, focus.y, CFG.rippleStrength * gain, now)
        spawn.x = focus.x
        spawn.y = focus.y
      }
      while (ripples.length && now - ripples[0].t > CFG.rippleLife) ripples.shift()

      ctx.fillStyle = BG
      ctx.fillRect(0, 0, w, h)

      const t = motion ? now * 0.001 : 0
      const ts = motion ? now * CFG.baseSpeed : 0
      const glowR2 = CFG.glowRadius * CFG.glowRadius
      const rw2 = CFG.rippleWidth * CFG.rippleWidth

      // Dazzle: ease in fast-ish (~1.5s), ease out slower (~3s).
      const dt = Math.min(0.05, (now - lastNow) / 1000 || 0)
      lastNow = now
      const target = dazzleRef.current ? 1 : 0
      D += (target - D) * Math.min(1, dt * (target > D ? 1.8 : 1.1))
      if (D < 0.001) D = 0
      if (motion) auroraT += dt * (1 + 1.6 * D)
      const at = auroraT

      // Aurora drifts up and away as the page scrolls (not while dazzling: it owns the sky then).
      const scrollLift = Math.min(window.scrollY / Math.max(h, 1), 1.5) * 0.12 * (1 - D)
      const drop = 0.2 * D // curtains reach further down the sky
      const fall1 = 0.2 + 0.25 * D // how tall the curtains glow
      const fall2 = 0.12 + 0.2 * D
      const amp = CFG.auroraAmp * (1 + 0.45 * D)

      // Per-column aurora shape: overlapping curtains (a third joins in dazzle mode).
      for (let c = 0; c < cols; c++) {
        const x = c / cols
        auroraEdge[c] =
          0.34 + drop + (0.07 + 0.05 * D) * Math.sin(x * 3.1 + at * 0.15) + 0.04 * Math.sin(x * 7.3 - at * 0.23) - scrollLift
        auroraEdge2[c] =
          0.22 + drop + 0.06 * Math.sin(x * 2.3 - at * 0.12 + 2) + (0.03 + 0.04 * D) * Math.sin(x * 9.1 + at * 0.3) - scrollLift
        // Envelope: where along the sky the curtain is bright (drifts slowly); dazzle fills the whole sky.
        let band = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(x * 2.4 + at * 0.09)) ** 1.5
        let band2 = 0.15 + 0.85 * (0.5 + 0.5 * Math.sin(x * 1.7 - at * 0.07 + 1.4)) ** 2
        band += (1 - band) * 0.7 * D
        band2 += (1 - band2) * 0.6 * D
        // Fine vertical rays that shimmer sideways.
        const sway = Math.sin(x * 9 + at * 0.4) * (2.5 + 2 * D)
        const ray = 0.5 + 0.5 * Math.sin(x * 95 + sway + at * 0.5)
        const ray2 = 0.5 + 0.5 * Math.sin(x * 61 - sway * 1.3 - at * 0.35)
        // Bright pulses rolling sideways through the curtains (dazzle only).
        const surge = 1 + 0.7 * D * Math.max(0, Math.sin(x * 5 - at * 2.2))
        auroraRay[c] = band * surge * (0.35 + 0.65 * ray * (0.6 + 0.4 * Math.sin(x * 23 - at * 0.2)))
        auroraRay2[c] = band2 * surge * (0.3 + 0.7 * ray2)
        if (D > 0) {
          auroraEdge3[c] = 0.66 + 0.09 * Math.sin(x * 4.2 + at * 0.2 + 4) + 0.03 * Math.sin(x * 13 - at * 0.5)
          const ray3 = 0.5 + 0.5 * Math.sin(x * 77 + sway * 0.8 + at * 0.6)
          auroraRay3[c] = D * 1.15 * surge * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(x * 3.3 - at * 0.15))) * (0.3 + 0.7 * ray3)
        }
      }

      for (let row = 0; row < rows; row++) {
        const py = row * lineH + lineH / 2
        const y = row / rows
        present.fill(0)

        for (let col = 0; col < cols; col++) {
          const px = col * charW + charW / 2

          // Interaction energy: cursor glow + expanding ripple rings
          let e = 0
          if (gain > 0) {
            const dx = px - focus.x
            const dy = py - focus.y
            const d2 = dx * dx + dy * dy
            if (d2 < glowR2 * 4) e += CFG.glow * gain * Math.exp(-d2 / glowR2)
          }
          for (let i = 0; i < ripples.length; i++) {
            const r = ripples[i]
            const dx = px - r.x
            const dy = py - r.y
            const age = now - r.t
            const dd = Math.sqrt(dx * dx + dy * dy) - age * CFG.rippleSpeed
            if (dd * dd < rw2 * 9) {
              const life = 1 - age / CFG.rippleLife
              e += r.strength * life * life * Math.exp(-(dd * dd) / rw2)
            }
          }

          let ch: string
          let tone = 0
          let L: number

          if (row >= ridgeTop[col]) {
            // ── mountains: dark solid silhouette, lightly lit by ripples
            if (row <= ridgeEdgeEnd[col]) {
              ch = ridgeChar[col] === '^' || ridgeChar[col] === '_' ? (row === ridgeTop[col] ? ridgeChar[col] : '|') : ridgeChar[col]
              L = 5 + Math.round(3 * D)
              if (D > 0.3) tone = 1 // snowy ridgeline catches the aurora's glow
            } else {
              const v = 0.12 + 0.1 * hash(col, row) + e * 0.35
              L = Math.min(N - 1, (v * (N - 1)) | 0)
              ch = RAMP[L]
            }
          } else {
            // ── sky: white wave field + aurora + stars
            const b =
              (Math.sin(col * 0.09 + ts) +
                Math.sin(row * 0.17 - ts * 1.3) +
                Math.sin((col + row * 1.8) * 0.045 + ts * 0.6)) /
              3
            const white = ((b + 1) / 2) ** 2.2 * CFG.baseAmp * (1 - 0.7 * D) + e

            // Aurora curtain: sharp bright lower edge, fading upward.
            let a = 0
            let height = 0 // how far above the lower edge (for colour)
            const d1 = auroraEdge[col] - y
            const d2 = auroraEdge2[col] - y
            if (d1 > -0.03) {
              const f = d1 >= 0 ? Math.exp(-d1 / fall1) : Math.exp(-(d1 * d1) / 0.00018)
              a = f * auroraRay[col]
              height = Math.max(d1, 0)
            }
            if (d2 > -0.03) {
              const f = d2 >= 0 ? Math.exp(-d2 / fall2) : Math.exp(-(d2 * d2) / 0.00015)
              const a2 = f * auroraRay2[col] * 0.75
              if (a2 > a) height = Math.max(d2, 0)
              a = Math.max(a, a2)
            }
            if (D > 0) {
              const d3 = auroraEdge3[col] - y
              if (d3 > -0.03) {
                const f = d3 >= 0 ? Math.exp(-d3 / 0.22) : Math.exp(-(d3 * d3) / 0.00015)
                const a3 = f * auroraRay3[col]
                if (a3 > a) height = Math.max(d3, 0)
                a = Math.max(a, a3)
              }
            }
            a *= amp * (1 + e * CFG.auroraBoost)

            if (a > 0.08) {
              const v = Math.min(1, a + e * 0.15)
              L = (v * (N - 1) + 0.5) | 0
              // green at the lower edge → teal → violet → (dazzle) magenta crown
              const k = 1 + 0.9 * D
              tone = height < 0.07 * k ? 1 : height < 0.18 * k ? 2 : height < 0.3 * k || D < 0.25 ? 3 : 4
              ch = RAMP[L]
            } else {
              const v = Math.min(1, white)
              L = (v * (N - 1) + 0.5) | 0
              ch = RAMP[L]
              // Sparse twinkling stars in the empty upper sky
              if (L <= 1 && y < 0.65) {
                const hs = hash(col, row)
                if (hs > 0.993 - 0.007 * D) {
                  const tw = 0.5 + 0.5 * Math.sin(t * (1 + hs * 3) * (1 + 2 * D) + hs * 100)
                  L = tw > 0.8 ? 5 : tw > 0.4 ? 3 : 1
                  ch = tw > 0.92 ? '+' : '.'
                }
              }
            }
          }

          if (L === 0) {
            cellBucket[col] = -1
            continue
          }
          const bucket = tone * N + L
          cellBucket[col] = bucket
          cellChar[col] = ch
          present[bucket] = 1
        }

        // Draw one string per (tone, brightness) bucket per row.
        // Monospace + space padding keeps every glyph in its grid column.
        for (let bucket = 0; bucket < present.length; bucket++) {
          if (!present[bucket]) continue
          let s = ''
          for (let col = 0; col < cols; col++) s += cellBucket[col] === bucket ? cellChar[col] : ' '
          const tone = (bucket / N) | 0
          ctx.fillStyle = `rgba(${TONES[tone]},${ALPHAS[bucket % N]})`
          ctx.fillText(s, 0, row * lineH)
        }
      }

      raf = requestAnimationFrame(frame)
    }

    const setPointer = (x: number, y: number, touch: boolean) => {
      pointer.x = x
      pointer.y = y
      pointer.last = performance.now()
      pointer.touch = touch
    }
    const onMove = (e: PointerEvent) => setPointer(e.clientX, e.clientY, e.pointerType === 'touch')
    // Touch scrolling cancels pointer events, so follow the finger via touchmove too.
    const onTouchMove = (e: TouchEvent) => {
      const tch = e.touches[0]
      if (tch) setPointer(tch.clientX, tch.clientY, true)
    }
    const onDown = (e: PointerEvent) => {
      onMove(e)
      if (!reduceMotion.matches) addRipple(e.clientX, e.clientY, CFG.clickStrength, performance.now())
    }
    const onLeave = () => {
      pointer.last = -Infinity
    }

    resize()
    // Re-measure once the web font has loaded (glyph width may change).
    document.fonts?.ready.then(resize).catch(() => {})
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('touchmove', onTouchMove)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return <canvas ref={canvasRef} className="ascii-bg" aria-hidden="true" />
}
