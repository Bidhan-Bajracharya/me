import { useState, type KeyboardEvent, type RefObject } from 'react'
import { complete } from '../terminal/commands'
import { profile } from '../data/portfolio'

export function Prompt() {
  return (
    <span className="prompt">
      <span className="dim">{profile.handle}@portfolio:~</span>
      <span className="accent">$</span>
    </span>
  )
}

type Props = {
  run: (line: string) => void
  history: string[]
  inputRef?: RefObject<HTMLInputElement | null>
  placeholder?: string
}

/** Prompt + input with history (↑/↓), tab-completion and Enter to run. */
export default function PromptInput({ run, history, inputRef, placeholder }: Props) {
  const [value, setValue] = useState('')
  const [histIdx, setHistIdx] = useState(-1)

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      run(value)
      setValue('')
      setHistIdx(-1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!history.length) return
      const idx = histIdx === -1 ? history.length - 1 : Math.max(0, histIdx - 1)
      setHistIdx(idx)
      setValue(history[idx])
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (histIdx === -1) return
      const idx = histIdx + 1
      setHistIdx(idx >= history.length ? -1 : idx)
      setValue(idx >= history.length ? '' : history[idx])
    } else if (e.key === 'Tab') {
      const done = complete(value)
      if (done) {
        e.preventDefault()
        setValue(done)
      }
    } else if (e.key === 'Escape') {
      e.currentTarget.blur()
    }
  }

  return (
    <label className="input-line">
      <Prompt />
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        enterKeyHint="go"
        aria-label="Terminal command"
      />
    </label>
  )
}
