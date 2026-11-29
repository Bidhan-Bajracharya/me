/** Little bouncing invitation below Contact that opens the hidden ski game. */
export default function SkiTeaser({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="ski-teaser-wrap">
      <button className="ski-teaser" onClick={onOpen} aria-label="Play a little ski game">
        <pre className="ski-teaser-art" aria-hidden="true">{` o\n/|\\\n/ /`}</pre>
        <span className="ski-teaser-text">
          <span className="dim">the slope keeps going…</span>
          <span className="accent">hit the slopes ↓</span>
        </span>
      </button>
    </div>
  )
}
