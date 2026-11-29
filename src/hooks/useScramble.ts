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
