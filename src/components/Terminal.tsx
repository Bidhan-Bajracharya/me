import { useEffect, useRef, type RefObject } from 'react'
import type { Entry } from '../terminal/useTerminal'
import { QUICK_COMMANDS } from '../terminal/commands'
import PromptInput, { Prompt } from './PromptInput'

type Props = {
  entries: Entry[]
  history: string[]
  run: (line: string) => void
  inputRef: RefObject<HTMLInputElement | null>
}

/** The compact terminal that lives in the hero. Output stays short; content renders on the page. */
export default function Terminal({ entries, history, run, inputRef }: Props) {
  const logRef = useRef<HTMLDivElement>(null)

  // Auto-focus on desktop only, so phones don't pop the keyboard up on load.
  useEffect(() => {
    if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus({ preventScroll: true })
  }, [inputRef])

  // Keep the newest line in view (scrolls the log box, not the page).
  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [entries])

  function focusInput() {
    if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true })
  }

  return (
    <div className="terminal" aria-label="Interactive terminal">
      <div className="term-bar" aria-hidden="true">
        <span className="dots">
          <i />
          <i />
          <i />
        </span>
        <span className="term-title">~/bidhan</span>
      </div>

      <div className="term-log" ref={logRef} onClick={focusInput}>
        <p className="dim">
          type <span className="accent">help</span>, or try <span className="accent">projects</span>,{' '}
          <span className="accent">open utod</span>…
        </p>
        {entries.map((e) => (
          <div key={e.id} className="entry">
            <p className="cmd-line">
              <Prompt /> <span className="accent">{e.command}</span>
            </p>
            {e.output && <div className="output">{e.output}</div>}
          </div>
        ))}
        <PromptInput run={run} history={history} inputRef={inputRef} />
      </div>

      <nav className="quick" aria-label="Quick commands">
        {QUICK_COMMANDS.map((c) => (
          <button key={c} onClick={() => run(c)}>
            {c}
          </button>
        ))}
        <button className="ghost" onClick={() => run('help')}>
          help
        </button>
      </nav>
    </div>
  )
}
