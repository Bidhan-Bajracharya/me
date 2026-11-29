import { useState } from 'react'
import { stack, type StackItem } from '../data/portfolio'
import { useScramble } from '../hooks/useScramble'
import { goTo } from '../lib/nav'
import { usedIn } from '../lib/stack'

/**
 * Grouped badges. Hover/focus one and the readout underneath says where on this
 * page it was used, with links that jump there.
 */
export default function Stack() {
  const [current, setCurrent] = useState<StackItem | null>(null)
  const uses = current ? usedIn(current) : []

  return (
    <div className="panel stack">
      <div className="stack-groups">
        {stack.map((g) => (
          <div key={g.group} className="stack-group">
            <p className="stack-label dim">{g.group}</p>
            <ul className="stack-badges">
              {g.items.map((item) => (
                <li key={item.name}>
                  <Badge item={item} on={current?.name === item.name} onPick={() => setCurrent(item)} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="stack-readout" aria-live="polite">
        {!current ? (
          <span className="dim">hover a badge to see where i’ve used it</span>
        ) : uses.length ? (
          <>
            <span className="accent">▸ {current.name.toLowerCase()}</span> <span className="dim">used in</span>{' '}
            {uses.map((u, k) => (
              <span key={u.target}>
                {k > 0 && <span className="dim"> · </span>}
                <button className="stack-link" onClick={() => goTo(u.target)}>
                  {u.label}
                </button>
              </span>
            ))}
          </>
        ) : (
          <>
            <span className="accent">▸ {current.name.toLowerCase()}</span>{' '}
            <span className="dim">in the toolbox, ask me about it</span>
          </>
        )}
      </p>
    </div>
  )
}

function Badge({ item, on, onPick }: { item: StackItem; on: boolean; onPick: () => void }) {
  const [text, scramble] = useScramble(item.name, 380)
  return (
    <button
      className={`badge ${on ? 'is-on' : ''}`}
      onPointerEnter={() => {
        scramble()
        onPick()
      }}
      onFocus={onPick}
      onClick={onPick}
    >
      <span aria-label={item.name}>{text}</span>
    </button>
  )
}
