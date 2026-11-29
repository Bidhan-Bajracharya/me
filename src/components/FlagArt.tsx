import { useEffect, useRef } from 'react'

/**
 * ASCII flag journey: idle shows a flat, monochrome Thai flag. When `active`,
 * the Nepal flag flickers in, a little plane sweeps across turning it into the
 * Thai flag, which then waves in full colour.
 */

const COLS = 22
const ROWS = 12
const CW = 6 // cell width (px)
const CH = 7.5 // cell height (px)
const W = COLS * CW
const H = ROWS * CH

type RGB = [number, number, number]
type Cell = { ch: string; rgb: RGB; mono: number } | null

const THAI_RED: RGB = [226, 58, 79]
const THAI_WHITE: RGB = [242, 242, 242]
const THAI_BLUE: RGB = [86, 102, 230]
const NP_CRIMSON: RGB = [236, 48, 79]
const NP_BLUE: RGB = [70, 118, 245]
const WHITE: RGB = [255, 255, 255]

function thaiCell(_x: number, y: number): Cell {
  const v = (y + 0.5) / ROWS // stripes 1:1:2:1:1
  if (v < 1 / 6 || v > 5 / 6) return { ch: '#', rgb: THAI_RED, mono: 0.32 }
  if (v < 2 / 6 || v > 4 / 6) return { ch: '=', rgb: THAI_WHITE, mono: 0.6 }
  return { ch: '%', rgb: THAI_BLUE, mono: 0.2 }
}

// Nepal: two stacked pennants, crimson with a blue border, moon above and sun below.
const NP_W = 12
const NP_X0 = 5
function inNepal(x: number, y: number) {
  const u = (x - NP_X0 + 0.5) / NP_W
  const v = (y + 0.5) / ROWS
  if (u < 0 || u > 1 || v < 0 || v > 1) return false
  const upper = v <= 0.47 && u <= (v / 0.47) * 0.92
  const lower = v >= 0.4 && u <= (v - 0.4) / 0.56
  return upper || lower
}
const NEPAL: Cell[][] = Array.from({ length: ROWS }, (_, y) =>
  Array.from({ length: COLS }, (_, x): Cell => {
    if (!inNepal(x, y)) return null
    const edge = !inNepal(x - 1, y) || !inNepal(x + 1, y) || !inNepal(x, y - 1) || !inNepal(x, y + 1)
    if (edge) return { ch: '@', rgb: NP_BLUE, mono: 0.25 }
    const px = (x - NP_X0 + 0.5) * CW
    const py = (y + 0.5) * CH
    const moon = Math.hypot(px - 0.22 * NP_W * CW, py - 0.29 * H) < 6
    const sun = Math.hypot(px - 0.24 * NP_W * CW, py - 0.74 * H) < 8
    if (moon || sun) return { ch: '*', rgb: WHITE, mono: 0.7 }
    return { ch: '#', rgb: NP_CRIMSON, mono: 0.32 }
  }),
)

// Cheap per-cell hash for the flicker-in.
const hash = (x: number, y: number) => ((Math.imul(x * 374761393 + y * 668265263, 1274126177) >>> 0) % 1000) / 1000

const NP_IN = 0.25 // seconds for Nepal to flicker in
const SWEEP_AT = 0.7 // plane starts
const SWEEP_DUR = 0.75

export default function FlagArt({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const activeRef = useRef(active)
  const kick = useRef<() => void>(() => {})

  useEffect(() => {
    activeRef.current = active
    kick.current()
  }, [active])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    let raf = 0
    let last = 0
    let t = 0 // time since becoming active
    let sat = 0 // colour amount
    let amp = 0 // wave amount
    let clock = 0

    const draw = () => {
      ctx.clearRect(0, 0, W, H)
      ctx.font = `600 10px 'JetBrains Mono', ui-monospace, monospace`
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      const on = activeRef.current
      const front = on && !reduced ? ((t - SWEEP_AT) / SWEEP_DUR) * (COLS + 4) - 2 : Infinity

      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const nepalHere = on && x >= front && hash(x, y) < t / NP_IN
          const cell = nepalHere ? NEPAL[y][x] : thaiCell(x, y)
          if (!cell) continue
          const phase = x * 0.5 - clock * 3.4 + y * 0.12
          const pin = Math.pow(x / COLS, 0.7) // the hoist side stays put
          const dy = nepalHere ? 0 : Math.sin(phase) * 2.4 * amp * pin
          const light = nepalHere ? 1 : 1 + Math.cos(phase) * 0.28 * amp * pin
          const m = cell.mono * 255
          const r = Math.min(255, (m + (cell.rgb[0] - m) * sat) * light)
          const g = Math.min(255, (m + (cell.rgb[1] - m) * sat) * light)
          const b = Math.min(255, (m + (cell.rgb[2] - m) * sat) * light)
          ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`
          ctx.fillText(cell.ch, x * CW + CW / 2, y * CH + CH / 2 + dy)
        }
      }

      // The plane and its dotted trail.
      if (on && front > -2 && front < COLS + 2) {
        const py = H / 2
        ctx.fillStyle = 'rgba(255,255,255,0.55)'
        for (let x = Math.max(0, Math.floor(front) - 6); x < front - 1; x++) ctx.fillText('·', x * CW + CW / 2, py)
        ctx.font = `14px 'Segoe UI Symbol', 'Apple Symbols', 'Noto Sans Symbols 2', sans-serif`
        ctx.fillStyle = '#3ddc97'
        ctx.shadowColor = 'rgba(61,220,151,0.8)'
        ctx.shadowBlur = 8
        ctx.fillText('✈︎', front * CW, py)
        ctx.shadowBlur = 0
      }
    }

    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
      last = now
      const on = activeRef.current
      if (on) t += dt
      clock += dt
      const ease = (cur: number, to: number, k: number) => cur + (to - cur) * Math.min(1, dt * k)
      sat = ease(sat, on ? 1 : 0, on ? 5 : 3)
      amp = reduced ? 0 : ease(amp, on && t > SWEEP_AT + SWEEP_DUR * 0.6 ? 1 : 0, 2.5)
      draw()
      const settled = !on && sat < 0.01 && amp < 0.01
      if (settled) {
        sat = amp = 0
        draw()
        raf = 0
        last = 0
        return
      }
      raf = requestAnimationFrame(frame)
    }

    kick.current = () => {
      if (activeRef.current) t = reduced ? SWEEP_AT + SWEEP_DUR : 0
      if (!raf) raf = requestAnimationFrame(frame)
    }

    // Make sure the font is in before the first paint, otherwise the glyphs fall back.
    document.fonts?.ready.then(draw)
    draw()
    if (activeRef.current) kick.current()
    return () => {
      cancelAnimationFrame(raf)
      kick.current = () => {}
    }
  }, [])

  return <canvas ref={canvasRef} className="flag-art" style={{ width: W, height: H }} aria-hidden="true" />
}
