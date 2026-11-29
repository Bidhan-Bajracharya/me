import { useRef, useState, type ReactNode } from 'react'
import { COMMANDS, notFound, type CommandContext } from './commands'

export type Entry = { id: number; command: string; output?: ReactNode }

/** Shared terminal state, used by both the hero terminal and the sticky command bar. */
export function useTerminal(ctx: Omit<CommandContext, 'args'>) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [history, setHistory] = useState<string[]>([])
  const nextId = useRef(0)

  function run(raw: string) {
    const line = raw.trim()
    if (!line) return
    setHistory((h) => [...h.filter((x) => x !== line), line])

    const [name, ...args] = line.split(/\s+/)
    const cmd = COMMANDS[name.toLowerCase()]
    const result = cmd ? cmd.run({ ...ctx, args }) : notFound(name)

    if (result.clear) {
      setEntries([])
      return
    }
    setEntries((e) => [...e.slice(-30), { id: nextId.current++, command: line, output: result.output }])
  }

  return { entries, history, run }
}
