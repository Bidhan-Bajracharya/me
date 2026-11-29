import type { ReactNode, RefObject } from 'react'
import { profile } from '../data/portfolio'

// ASCII banner, assembled per letter so columns stay aligned.
const LETTERS: Record<string, string[]> = {
  B: [' ___ ', '| _ )', '| _ \\', '|___/'],
  I: [' ___ ', '|_ _|', ' | | ', '|___|'],
  D: [' ___  ', '|   \\ ', '| |) |', '|___/ '],
  H: [' _  _ ', '| || |', '| __ |', '|_||_|'],
  A: ['   _   ', '  /_\\  ', ' / _ \\ ', '/_/ \\_\\'],
  N: [' _  _ ', '| \\| |', '| .` |', '|_|\\_|'],
}
const BANNER = [0, 1, 2, 3].map((row) => Array.from('BIDHAN', (ch) => LETTERS[ch][row]).join(' ')).join('\n')

type Props = { terminalRef: RefObject<HTMLDivElement | null>; children: ReactNode }

export default function Hero({ terminalRef, children }: Props) {
  return (
    <header id="top" className="hero">
      <pre className="banner" aria-label={profile.name}>
        {BANNER}
      </pre>
      <h1 className="hero-name">{profile.name}</h1>
      <p className="hero-tagline">
        <span className="accent">&gt;</span> {profile.tagline}
        <span className="caret" aria-hidden="true" />
      </p>
      <div className="hero-terminal" ref={terminalRef}>
        {children}
      </div>
      <p className="scroll-hint dim" aria-hidden="true">
        scroll ↓
      </p>
    </header>
  )
}
