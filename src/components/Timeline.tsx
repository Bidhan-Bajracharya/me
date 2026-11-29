import { useEffect, useRef, useState } from 'react'
import { experience } from '../data/portfolio'

/**
 * Vertical timeline: the line fills with the accent colour as you scroll,
 * the entry nearest the reading line lights up, and entries expand on click.
 */
export default function Timeline() {
  const listRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(-1)
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]))

  useEffect(() => {
    const el = listRef.current
    if (!el) return
    let raf = 0
    const update = () => {
      raf = 0
      const rect = el.getBoundingClientRect()
      const mid = window.innerHeight * 0.4 // the "reading line"
      const progress = Math.min(1, Math.max(0, (mid - rect.top) / rect.height))
      el.style.setProperty('--progress', progress.toFixed(4))
      let a = -1
      el.querySelectorAll<HTMLElement>('.tl-dot').forEach((dot, i) => {
        if (dot.getBoundingClientRect().top < mid) a = i
      })
      setActive(a)
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    const ro = new ResizeObserver(schedule) // entries expanding/collapsing
    ro.observe(el)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    schedule()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  function toggle(i: number) {
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })
  }

  return (
    <div className="timeline" ref={listRef}>
      <span className="tl-track" aria-hidden="true">
        <span className="tl-fill" />
      </span>
      <ol className="tl-list">
      {experience.map((x, i) => {
        const isOpen = open.has(i)
        const state = i === active ? 'is-current' : i < active ? 'is-past' : ''
        return (
          <li key={i} id={`exp-${i}`} className={`tl-item ${state} ${isOpen ? 'is-open' : ''}`}>
            <span className="tl-dot" aria-hidden="true" />
            <button className="tl-head" aria-expanded={isOpen} aria-controls={`tl-${i}`} onClick={() => toggle(i)}>
              <span className="tl-period">{x.period}</span>
              <span className="tl-role">
                {x.role} <span className="dim">@ {x.company}</span>
              </span>
              <span className="tl-chevron" aria-hidden="true">
                {isOpen ? '−' : '+'}
              </span>
            </button>
            <div className="collapse" id={`tl-${i}`}>
              <div className="collapse-inner">
                <ul className="tl-points">
                  {x.points.map((pt, j) => (
                    <li key={j}>{pt}</li>
                  ))}
                </ul>
                {x.skills && (
                  <ul className="tags">
                    {x.skills.map((s, j) => (
                      <li key={j} className="tag">
                        {s}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </li>
        )
      })}
      </ol>
    </div>
  )
}
