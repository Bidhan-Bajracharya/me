import { useEffect, useRef, useState, type RefObject } from 'react'
import type { Entry } from '../terminal/useTerminal'
import { QUICK_COMMANDS } from '../terminal/commands'
import PromptInput from './PromptInput'

type Props = {
  visible: boolean
  entries: Entry[]
  history: string[]
  run: (line: string) => void
  inputRef: RefObject<HTMLInputElement | null>
}

const POPOVER_MS = 5000

/** Slim sticky terminal that appears once the hero terminal scrolls out of view. */
export default function CommandBar({ visible, entries, history, run, inputRef }: Props) {
  const [showOutput, setShowOutput] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function runHere(line: string) {
    run(line)
    setShowOutput(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setShowOutput(false), POPOVER_MS)
  }

  const last = entries[entries.length - 1]

  return (
    <div className={`command-bar ${visible ? 'is-visible' : ''}`} aria-hidden={!visible} inert={!visible}>
      <div className="command-bar-inner">
        <PromptInput run={runHere} history={history} inputRef={inputRef} placeholder="type a command…" />
        {/* Swaps from "/ to type" to "typing" while the input has focus (pure CSS, :focus-within). */}
        <span className="bar-hint" aria-hidden="true">
          <span className="hint-idle">
            <kbd>/</kbd> to type
          </span>
          <span className="hint-active">
            <i className="live-dot" /> typing <kbd>esc</kbd>
          </span>
        </span>
        <nav className="bar-links" aria-label="Sections">
          {QUICK_COMMANDS.map((c) => (
            <button key={c} onClick={() => runHere(c)}>
              {c}
            </button>
          ))}
        </nav>
      </div>
      {showOutput && last?.output && (
        <div className="bar-output" role="status">
          {last.output}
          <button className="bar-close" aria-label="Dismiss" onClick={() => setShowOutput(false)}>
            ×
          </button>
        </div>
      )}
    </div>
  )
}
