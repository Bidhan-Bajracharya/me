import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { facts } from '../data/portfolio'
import { useScrambleTo } from '../hooks/useScramble'
import FlagArt from './FlagArt'

const canHover = () => window.matchMedia('(hover: hover)').matches

/** True while the element is (mostly) on screen. Used to animate only when visible. */
function useInView(ref: RefObject<HTMLElement | null>, threshold = 0.5) {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, threshold])
  return inView
}

/** Rotates through `count` items every `ms` while `running`. */
function useCycle(count: number, ms: number, running: boolean) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setI((n) => (n + 1) % count), ms)
    return () => window.clearInterval(id)
  }, [count, ms, running])
  return [i, setI] as const
}

export default function AboutFacts() {
  return (
    <div className="facts">
      <LocationCard />
      <LanguagesCard />
      <InterestsCard />
    </div>
  )
}

function FactCard({
  label,
  stage,
  children,
  className = '',
  cardRef,
  ...handlers
}: {
  label: string
  stage: ReactNode
  children: ReactNode
  className?: string
  cardRef?: RefObject<HTMLDivElement | null>
} & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div ref={cardRef} className={`fact ${className}`} {...handlers}>
      <div className="fact-stage">{stage}</div>
      <p className="fact-label">
        <span className="accent">▸</span> {label}
      </p>
      {children}
    </div>
  )
}

// ── location ────────────────────────────────────────────────
function LocalTime({ timeZone }: { timeZone: string }) {
  const fmt = () => new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date())
  const [time, setTime] = useState(fmt)
  useEffect(() => {
    const id = window.setInterval(() => setTime(fmt()), 15000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeZone])
  return <span className="accent">{time}</span>
}

function LocationCard() {
  const { now, from } = facts.location
  const ref = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState(false)
  const inView = useInView(ref, 0.7)
  // Touch screens have no hover, so play the journey when the card scrolls into view.
  const active = hover || (inView && !canHover())

  return (
    <FactCard
      cardRef={ref}
      label="based in"
      className={active ? 'is-active' : ''}
      stage={<FlagArt active={active} />}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(false)}
    >
      <p className="fact-main">
        {now.city}, {now.country}
      </p>
      <p className="fact-sub dim">
        from {from.city}, {from.country} <span className="fact-route">→</span>
      </p>
      <p className="fact-sub dim">
        <LocalTime timeZone={now.timeZone} /> in {now.city.toLowerCase()} right now
      </p>
    </FactCard>
  )
}

// ── languages ───────────────────────────────────────────────
function LanguagesCard() {
  const langs = facts.languages
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref)
  const [picked, setPicked] = useState<number | null>(null)
  const [cycled] = useCycle(langs.length, 2600, inView && picked === null)
  const i = picked ?? cycled
  const word = useScrambleTo(langs[i].native)

  return (
    <FactCard
      cardRef={ref}
      label="speaks"
      stage={
        <span className="fact-word" lang={langs[i].lang}>
          {word}
        </span>
      }
      onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}
    >
      <ul className="chips">
        {langs.map((l, j) => (
          <li key={l.name}>
            <button
              className={`chip ${j === i ? 'is-on' : ''}`}
              onPointerEnter={() => setPicked(j)}
              onFocus={() => setPicked(j)}
              onClick={() => setPicked(j)}
            >
              {l.name}
            </button>
          </li>
        ))}
      </ul>
    </FactCard>
  )
}

// ── interests ───────────────────────────────────────────────
const RUNNER = [
  ['  o  ', ' /|\\ ', ' / \\ '],
  ['  o  ', ' <|\\ ', '  |\\ '],
  ['  o  ', ' /|> ', ' < \\ '],
  ['  o  ', ' -|\\ ', '  |> '],
]
const GROUND = '_  .  _ _   .  _  _ .   _  '

function runFrame(tick: number): ReactNode {
  const r = RUNNER[tick % RUNNER.length]
  const off = tick % GROUND.length
  const ground = (GROUND + GROUND).slice(off, off + 17)
  return (
    <>
      {r.map((line, k) => (
        <span key={k}>{`      ${line}      `}</span>
      ))}
      <span className="dim">{ground}</span>
    </>
  )
}

function cameraFrame(tick: number): ReactNode {
  const f = tick % 10
  const lens = f === 7 ? '@' : f === 6 || f === 8 ? 'O' : 'o'
  return (
    <>
      <span>{f === 7 ? '  *  .-[_]-.     ' : '     .-[_]-.     '}</span>
      <span>
        {'     | ('}
        <span className={f === 7 ? 'accent' : ''}>{lens}</span>
        {') |     '}
      </span>
      <span>{"     '-----'     "}</span>
      <span className="dim">{f >= 7 && f <= 9 ? '      click.     ' : ' '}</span>
    </>
  )
}

const STROKE = '~≈~-~≈~~-≈~~≈~' // 14 wide, so stroke + brush fits the 17-col stage
function brushFrame(tick: number): ReactNode {
  const n = tick % (STROKE.length + 5)
  const len = Math.min(n, STROKE.length)
  const pad = (s: string, col: number) => ' '.repeat(Math.max(0, col)) + s
  return (
    <>
      <span>{pad('/', len + 2)}</span>
      <span>{pad('/', len + 1)}</span>
      <span>
        <span className="accent">{STROKE.slice(0, len)}</span>
        {n <= STROKE.length ? '*' : ''}
      </span>
      <span className="dim"> </span>
    </>
  )
}

const ANIMS: Record<string, (tick: number) => ReactNode> = {
  Running: runFrame,
  Photography: cameraFrame,
  Art: brushFrame,
}

function InterestsCard() {
  const items = facts.interests
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref)
  const [picked, setPicked] = useState<number | null>(null)
  const [cycled] = useCycle(items.length, 4200, inView && picked === null)
  const i = picked ?? cycled
  const [tick, setTick] = useState(0)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (!inView || reduced) return
    const id = window.setInterval(() => setTick((t) => t + 1), 140)
    return () => window.clearInterval(id)
  }, [inView, reduced])

  const anim = ANIMS[items[i]] ?? runFrame
  const flash = items[i] === 'Photography' && tick % 10 === 7

  return (
    <FactCard
      cardRef={ref}
      label="into"
      className={flash ? 'is-flash' : ''}
      stage={<pre className="fact-ascii">{anim(tick)}</pre>}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}
    >
      <ul className="chips">
        {items.map((name, j) => (
          <li key={name}>
            <button
              className={`chip ${j === i ? 'is-on' : ''}`}
              onPointerEnter={() => setPicked(j)}
              onFocus={() => setPicked(j)}
              onClick={() => setPicked(j)}
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
    </FactCard>
  )
}
