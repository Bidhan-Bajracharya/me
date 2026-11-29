import { useEffect, useRef, useState } from 'react'

// ─────────────────────────────────────────────────────────────
//  Endless downhill ski game, drawn in ASCII on a canvas.
//  Steer around trees and rocks, grab green flags for bonus points.
// ─────────────────────────────────────────────────────────────

const FONT = '"JetBrains Mono", ui-monospace, Consolas, monospace'
const COLORS = {
  bg: '#0a0a0a',
  skier: '#ffffff',
  snow: 'rgba(255,255,255,0.13)',
  trail: 'rgba(255,255,255,0.22)',
  canopy: 'rgba(61,220,151,0.78)',
  trunk: 'rgba(255,255,255,0.4)',
  rock: 'rgba(255,255,255,0.55)',
  flag: '#3ddc97',
  hud: 'rgba(255,255,255,0.85)',
  hudDim: 'rgba(255,255,255,0.4)',
}

type Kind = 'tree' | 'bigtree' | 'rock' | 'flag'
type Obj = { kind: Kind; x: number; y: number; taken?: boolean } // x: left column, y: top world-row
type Box = { x0: number; x1: number; y0: number; y1: number } // relative to sprite origin

const SPRITES: Record<Kind, string[]> = {
  tree: [' ^ ', '/^\\', ' | '],
  bigtree: ['  ^  ', ' /^\\ ', '/^^^\\', '  |  '],
  rock: ['()'],
  flag: ['|>', '| '],
}
// Forgiving hitboxes (a bit smaller than the drawn sprite).
const HITBOX: Record<Kind, Box> = {
  tree: { x0: 0.6, x1: 2.4, y0: 1, y1: 3 },
  bigtree: { x0: 0.8, x1: 4.2, y0: 1.6, y1: 4 },
  rock: { x0: 0.2, x1: 1.8, y0: 0.1, y1: 0.9 },
  flag: { x0: -0.3, x1: 2.3, y0: -0.3, y1: 2.3 },
}
const SKIER = {
  straight: [' o ', '/|\\', '| |'],
  left: [' o ', '/|\\', '/ /'],
  right: [' o ', '/|\\', '\\ \\'],
  crashed: ['\\o/', ' * ', '/ \\'],
}
const FLAG_BONUS = 50
const BEST_KEY = 'ski-best'

type Phase = 'ready' | 'playing' | 'crashed'

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0
  } catch {
    return 0
  }
}
function saveBest(n: number) {
  try {
    localStorage.setItem(BEST_KEY, String(n))
  } catch {
    /* storage unavailable */
  }
}
function hash(x: number, y: number) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

export default function SkiGame({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<Phase>('ready')
  const [result, setResult] = useState({ score: 0, best: loadBest(), newBest: false, flags: 0 })
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    // ── state (kept outside React so the loop doesn't re-render) ──
    let phaseNow: Phase = 'ready'
    let crashedAt = 0
    let w = 0
    let h = 0
    let charW = 9
    let lineH = 18
    let cols = 0
    let rows = 0
    let skierRow = 0

    let worldY = 0 // rows travelled
    let x = 0 // skier centre column
    let vx = 0
    let objs: Obj[] = []
    let genY = 0
    let trail: { x: number; y: number }[] = []
    let popups: { x: number; y: number; t: number }[] = []
    let bonus = 0
    let flags = 0
    let best = loadBest()
    const input = { left: false, right: false, touchDir: 0 }
    let last = performance.now()
    let raf = 0

    function resize() {
      if (!canvas || !ctx) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      const fontSize = w < 640 ? 14 : 16
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `${fontSize}px ${FONT}`
      ctx.textBaseline = 'top'
      if ('textRendering' in ctx) (ctx as { textRendering: string }).textRendering = 'optimizeSpeed'
      charW = ctx.measureText('M').width
      lineH = Math.round(fontSize * 1.25)
      cols = Math.floor(w / charW)
      rows = Math.ceil(h / lineH)
      skierRow = Math.max(4, Math.floor(rows * 0.28))
      if (phaseNow === 'ready') x = cols / 2
      x = Math.min(Math.max(x, 1.5), cols - 1.5)
    }

    function reset() {
      worldY = 0
      x = cols / 2
      vx = 0
      objs = []
      trail = []
      popups = []
      bonus = 0
      flags = 0
      genY = skierRow + Math.max(16, Math.floor(rows * 0.8)) // keep the first stretch clear
    }

    const distanceScore = () => Math.floor(worldY * 0.5)
    const score = () => distanceScore() + bonus

    // Fill the slope ahead with obstacles. Density ramps up with distance.
    function generate() {
      while (genY < worldY + rows + 8) {
        const density = Math.min(0.018, 0.0035 + worldY * 0.00001)
        const tries = cols * density
        let n = Math.floor(tries) + (Math.random() < tries % 1 ? 1 : 0)
        while (n-- > 0) {
          const r = Math.random()
          const kind: Kind = r < 0.5 ? 'tree' : r < 0.72 ? 'bigtree' : 'rock'
          placeObj(kind)
        }
        if (Math.random() < 0.035) placeObj('flag')
        genY++
      }
    }
    function placeObj(kind: Kind) {
      const width = SPRITES[kind][0].length
      const ox = Math.floor(Math.random() * Math.max(1, cols - width))
      // Avoid stacking sprites on top of each other.
      for (const o of objs) {
        if (Math.abs(o.y - genY) < 4 && Math.abs(o.x - ox) < 5) return
      }
      objs.push({ kind, x: ox, y: genY })
    }

    function start() {
      reset()
      generate()
      phaseNow = 'playing'
      setPhase('playing')
    }

    function crash() {
      phaseNow = 'crashed'
      crashedAt = performance.now()
      const s = score()
      const newBest = s > best && best > 0 // first-ever run isn't a "new best"
      if (s > best) {
        best = s
        saveBest(s)
      }
      setResult({ score: s, best, newBest, flags })
      setPhase('crashed')
    }

    function update(dt: number) {
      const dir = input.touchDir || (input.right ? 1 : 0) - (input.left ? 1 : 0)
      const speed = Math.min(30, 9 + worldY * 0.012) // rows per second
      const forward = speed * (1 - 0.12 * Math.abs(dir)) // carving bleeds a little speed
      const targetVx = dir * (11 + speed * 0.55)
      vx += (targetVx - vx) * Math.min(1, dt * 9)
      x += vx * dt
      if (x < 1.5 || x > cols - 1.5) {
        x = Math.min(Math.max(x, 1.5), cols - 1.5)
        vx *= -0.3
      }
      worldY += forward * dt

      // Ski tracks
      const ty = worldY + skierRow + 2.6
      if (!trail.length || ty - trail[trail.length - 1].y > 0.5) trail.push({ x, y: ty })
      while (trail.length && trail[0].y < worldY - 2) trail.shift()

      generate()
      objs = objs.filter((o) => o.y - worldY > -6)

      // Collisions (skier hitbox: torso + skis)
      const sx0 = x - 0.65
      const sx1 = x + 0.65
      const sy0 = worldY + skierRow + 1
      const sy1 = worldY + skierRow + 3
      for (const o of objs) {
        if (o.taken) continue
        const b = HITBOX[o.kind]
        if (sx1 > o.x + b.x0 && sx0 < o.x + b.x1 && sy1 > o.y + b.y0 && sy0 < o.y + b.y1) {
          if (o.kind === 'flag') {
            o.taken = true
            bonus += FLAG_BONUS
            flags++
            popups.push({ x: o.x, y: o.y, t: performance.now() })
          } else {
            crash()
            return
          }
        }
      }
    }

    function drawText(s: string, col: number, row: number, color: string) {
      if (!ctx) return
      ctx.fillStyle = color
      ctx.fillText(s, col * charW, row * lineH)
    }

    function draw(now: number) {
      if (!ctx) return
      ctx.fillStyle = COLORS.bg
      ctx.fillRect(0, 0, w, h)

      // Snow speckle, scrolling with the slope so speed is felt.
      const baseRow = Math.floor(worldY)
      const frac = worldY - baseRow
      ctx.fillStyle = COLORS.snow
      for (let r = 0; r <= rows; r++) {
        let s = ''
        for (let c = 0; c < cols; c++) s += hash(c, baseRow + r) < 0.018 ? '.' : ' '
        ctx.fillText(s, 0, (r - frac) * lineH)
      }

      // Ski tracks: two thin lines under the skis
      ctx.fillStyle = COLORS.trail
      for (const p of trail) {
        const r = p.y - worldY
        // skis sit in the sprite's outer columns: x-1.5 and x+0.5
        ctx.fillText(':', (p.x - 1.5) * charW, r * lineH)
        ctx.fillText(':', (p.x + 0.5) * charW, r * lineH)
      }

      // Obstacles + flags
      for (const o of objs) {
        if (o.taken) continue
        const r = o.y - worldY
        if (r < -5 || r > rows + 1) continue
        const sprite = SPRITES[o.kind]
        sprite.forEach((line, i) => {
          let color = COLORS.rock
          if (o.kind === 'tree' || o.kind === 'bigtree') color = i === sprite.length - 1 ? COLORS.trunk : COLORS.canopy
          if (o.kind === 'flag') color = COLORS.flag
          drawText(line, o.x, r + i, color)
        })
      }

      // "+50" popups
      popups = popups.filter((p) => now - p.t < 900)
      for (const p of popups) {
        const age = (now - p.t) / 900
        ctx.globalAlpha = 1 - age
        drawText(`+${FLAG_BONUS}`, p.x, p.y - worldY - age * 2, COLORS.flag)
        ctx.globalAlpha = 1
      }

      // Skier
      const dir = input.touchDir || (input.right ? 1 : 0) - (input.left ? 1 : 0)
      const sprite =
        phaseNow === 'crashed' ? SKIER.crashed : dir < 0 ? SKIER.left : dir > 0 ? SKIER.right : SKIER.straight
      sprite.forEach((line, i) => drawText(line, x - 1.5, skierRow + i, COLORS.skier))

      // HUD
      if (phaseNow !== 'ready') {
        const s = String(score()).padStart(5, '0')
        drawText(`score ${s}`, 2, 1.2, COLORS.hud)
        drawText(`best  ${String(best).padStart(5, '0')}   flags ${flags}`, 2, 2.2, COLORS.hudDim)
      }
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (phaseNow === 'playing') update(dt)
      draw(now)
      raf = requestAnimationFrame(frame)
    }

    // ── input ──
    const canRetry = () => phaseNow === 'ready' || (phaseNow === 'crashed' && performance.now() - crashedAt > 600)

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === 'escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (k === 'arrowleft' || k === 'a') input.left = true
      else if (k === 'arrowright' || k === 'd') input.right = true
      else if (k !== ' ' && k !== 'enter' && k !== 'arrowdown' && k !== 'arrowup') return
      e.preventDefault() // keep the page from scrolling underneath
      if ((k === ' ' || k === 'enter' || k === 'arrowdown') && canRetry()) start()
      else if ((k === 'arrowleft' || k === 'arrowright' || k === 'a' || k === 'd') && phaseNow === 'ready') start()
    }
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === 'arrowleft' || k === 'a') input.left = false
      if (k === 'arrowright' || k === 'd') input.right = false
    }
    const sideOf = (e: PointerEvent) => (e.clientX < w / 2 ? -1 : 1)
    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button')) return
      if (phaseNow !== 'playing') {
        if (canRetry()) start()
        return
      }
      input.touchDir = sideOf(e)
    }
    const onPointerMove = (e: PointerEvent) => {
      if (input.touchDir && e.buttons) input.touchDir = sideOf(e)
    }
    const onPointerUp = () => {
      input.touchDir = 0
    }
    const onBlur = () => {
      input.left = input.right = false
      input.touchDir = 0
    }

    resize()
    reset()
    document.fonts?.ready.then(resize).catch(() => {})
    const root = rootRef.current
    window.addEventListener('resize', resize)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    root?.addEventListener('pointerdown', onPointerDown)
    root?.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      root?.removeEventListener('pointerdown', onPointerDown)
      root?.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }
  }, [])

  // Move focus into the game while it's open; restore it afterwards.
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    rootRef.current?.focus({ preventScroll: true })
    return () => prev?.focus?.({ preventScroll: true })
  }, [])

  return (
    <div className="ski" ref={rootRef} role="dialog" aria-modal="true" aria-label="Ski mini game" tabIndex={-1}>
      <canvas ref={canvasRef} className="ski-canvas" />

      <button className="ski-exit" onClick={onClose}>
        ← back <kbd>esc</kbd>
      </button>

      {phase === 'ready' && (
        <div className="ski-card">
          <p className="ski-title">
            <span className="accent">~/</span>slopes
          </p>
          <p>
            steer with <kbd>←</kbd> <kbd>→</kbd> or <kbd>A</kbd> <kbd>D</kbd>
            <span className="touch-only"> · tap/hold left or right</span>
          </p>
          <p>
            dodge trees <span className="tree-glyph">^</span> and rocks, grab <span className="accent">|&gt;</span> flags
            for +{FLAG_BONUS}
          </p>
          <p className="ski-cta">
            <kbd>space</kbd> or tap to start
          </p>
        </div>
      )}

      {phase === 'crashed' && (
        <div className="ski-card" role="status">
          <p className="ski-title">wipeout!</p>
          <p className="ski-score">
            {result.score} {result.newBest && <span className="accent">· new best!</span>}
          </p>
          <p className="dim">
            best {result.best} · flags {result.flags}
          </p>
          <p className="ski-cta">
            <kbd>space</kbd> or tap to ride again · <kbd>esc</kbd> to head back
          </p>
        </div>
      )}
    </div>
  )
}
