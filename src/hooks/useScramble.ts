import { useCallback, useEffect, useRef, useState } from 'react'

const GLYPHS = '!<>-_\\/[]{}=+*^?#%@$&01'

/** Briefly scrambles `text` into random glyphs, resolving left→right. Returns [display, trigger]. */
export function useScramble(text: string, duration = 450) {
  const [display, setDisplay] = useState(text)
  const raf = useRef(0)

  const scramble = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    cancelAnimationFrame(raf.current)
    const start = performance.now()
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      const reveal = Math.floor(p * text.length)
      let out = ''
      for (let i = 0; i < text.length; i++) {
        out += i < reveal || text[i] === ' ' ? text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0]
      }
      setDisplay(out)
      if (p < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }, [text, duration])

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  return [display, scramble] as const
}

const DEVANAGARI = 'अआइईउएओकखगघचछजझटठडढणतथदधनपफबभमयरलवशसहक्षज्ञ'

/**
 * Like useScramble, but follows `target`: whenever it changes, the shown text
 * scrambles into the new value. Handles non-Latin scripts by code point.
 */
export function useScrambleTo(target: string, duration = 420) {
  const [display, setDisplay] = useState(target)
  const raf = useRef(0)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    // Reduced motion: still goes through rAF, just finishes on the first frame.
    const dur = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration
    const chars = Array.from(target)
    const pool = Array.from(/[ऀ-ॿ]/.test(target) ? DEVANAGARI : GLYPHS)
    const start = performance.now()
    cancelAnimationFrame(raf.current)
    const step = (now: number) => {
      const p = dur ? Math.min(1, (now - start) / dur) : 1
      const reveal = Math.floor(p * chars.length)
      let out = ''
      for (let i = 0; i < chars.length; i++) {
        out += i < reveal || chars[i] === ' ' ? chars[i] : pool[(Math.random() * pool.length) | 0]
      }
      setDisplay(out)
      if (p < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
  }, [target, duration])

  return display
}
