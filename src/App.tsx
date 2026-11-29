import { useEffect, useRef, useState } from 'react'
import AboutFacts from './components/AboutFacts'
import AsciiBackground from './components/AsciiBackground'
import CommandBar from './components/CommandBar'
import Contact from './components/Contact'
import Hero from './components/Hero'
import Projects from './components/Projects'
import Section from './components/Section'
import SkiGame from './components/SkiGame'
import SkiTeaser from './components/SkiTeaser'
import Stack from './components/Stack'
import Terminal from './components/Terminal'
import Timeline from './components/Timeline'
import { profile } from './data/portfolio'
import { goTo, openLink } from './lib/nav'
import { useTerminal } from './terminal/useTerminal'

const DAZZLE_MS = 14000

export default function App() {
  const [openSlug, setOpenSlug] = useState<string | null>(null)
  const [heroInView, setHeroInView] = useState(true)
  const [dazzling, setDazzling] = useState(false)
  const dazzleTimer = useRef<number | undefined>(undefined)
  // The ski game is hidden until opened; #ski in the URL makes the back button close it.
  const [skiing, setSkiing] = useState(() => window.location.hash === '#ski')
  const heroTerminalRef = useRef<HTMLDivElement>(null)
  const heroInputRef = useRef<HTMLInputElement>(null)
  const barInputRef = useRef<HTMLInputElement>(null)

  function openSki() {
    stopDazzle()
    ;(document.activeElement as HTMLElement | null)?.blur()
    if (window.location.hash !== '#ski') window.history.pushState({ ski: true }, '', '#ski')
    setSkiing(true)
  }

  function closeSki() {
    if (window.history.state?.ski) {
      window.history.back() // popstate below flips skiing off
    } else {
      // Arrived directly on #ski: just drop the hash.
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
      setSkiing(false)
    }
  }

  function stopDazzle() {
    window.clearTimeout(dazzleTimer.current)
    setDazzling(false)
  }

  const terminal = useTerminal({
    goTo,
    openLink,
    // `aurora` easter egg: fade the page away and let the sky show off for a while.
    dazzle: () => {
      ;(document.activeElement as HTMLElement | null)?.blur()
      setDazzling(true)
      window.clearTimeout(dazzleTimer.current)
      dazzleTimer.current = window.setTimeout(() => setDazzling(false), DAZZLE_MS)
    },
    ski: openSki,
    openProject: (slug) => {
      setOpenSlug(slug)
      // Wait a beat for the card to start expanding before scrolling to it.
      window.setTimeout(() => goTo(`project-${slug}`), 80)
    },
  })

  // Show the sticky command bar once the hero terminal leaves the viewport.
  useEffect(() => {
    const el = heroTerminalRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        setHeroInView(entry.isIntersecting)
        // A focused-but-offscreen hero input would yank the page back up on the next keypress.
        if (!entry.isIntersecting && document.activeElement === heroInputRef.current) heroInputRef.current?.blur()
      },
      { threshold: 0.15 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dazzling', dazzling)
    if (!dazzling) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        window.clearTimeout(dazzleTimer.current)
        setDazzling(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dazzling])

  useEffect(() => () => window.clearTimeout(dazzleTimer.current), [])

  useEffect(() => {
    const onPop = () => setSkiing(window.location.hash === '#ski')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('skiing', skiing)
  }, [skiing])

  // Press "/" anywhere to jump to the visible prompt.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input, textarea, [contenteditable]')
      if (e.key !== '/' || typing || skiing) return
      e.preventDefault()
      ;(heroInView ? heroInputRef : barInputRef).current?.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [heroInView, skiing])

  return (
    <>
      <AsciiBackground dazzle={dazzling} paused={skiing} />
      {skiing && <SkiGame onClose={closeSki} />}
      {dazzling && (
        <button className="dazzle-overlay" onClick={stopDazzle} aria-label="Return to the page">
          <span className="dazzle-caption">
            <span>
              <span className="accent">✦</span> aurora borealis <span className="accent">✦</span>
            </span>
            <span className="dim">click or press esc to return</span>
          </span>
        </button>
      )}
      <CommandBar visible={!heroInView} inputRef={barInputRef} {...terminal} />

      <main className="page">
        <Hero terminalRef={heroTerminalRef}>
          <Terminal inputRef={heroInputRef} {...terminal} />
        </Hero>

        <Section id="about" title="about">
          <div className="panel about">
            {profile.about.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <AboutFacts />
        </Section>

        <Section id="projects" title="projects">
          <Projects openSlug={openSlug} onToggle={(slug) => setOpenSlug((cur) => (cur === slug ? null : slug))} />
        </Section>

        <Section id="experience" title="experience">
          <div className="panel">
            <Timeline />
          </div>
        </Section>

        <Section id="stack" title="stack">
          <Stack />
        </Section>

        <Section id="contact" title="contact">
          <Contact />
        </Section>

        <SkiTeaser onOpen={openSki} />

        <footer className="footer dim">
          © {new Date().getFullYear()} {profile.name} · press <kbd>/</kbd> to type a command
        </footer>
      </main>
    </>
  )
}
