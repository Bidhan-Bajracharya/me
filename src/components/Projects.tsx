import { projects, type Project } from '../data/portfolio'
import { useScramble } from '../hooks/useScramble'

type Props = { openSlug: string | null; onToggle: (slug: string) => void }

export default function Projects({ openSlug, onToggle }: Props) {
  return (
    <div className="project-grid">
      {projects.map((p) => (
        <ProjectCard key={p.slug} project={p} open={openSlug === p.slug} onToggle={() => onToggle(p.slug)} />
      ))}
    </div>
  )
}

function ProjectCard({ project: p, open, onToggle }: { project: Project; open: boolean; onToggle: () => void }) {
  const [title, scramble] = useScramble(p.name)
  const detailsId = `project-${p.slug}-details`

  return (
    <article
      id={`project-${p.slug}`}
      className={`card ${open ? 'is-open' : ''}`}
      onMouseEnter={scramble}
      onClick={(e) => {
        // Toggle when clicking the card itself, but not its links/buttons.
        if (!(e.target as HTMLElement).closest('a, button')) onToggle()
      }}
    >
      <div className="card-head">
        <h3 className="card-title">
          <span className="accent">▸</span> <span aria-label={p.name}>{title}</span>
        </h3>
        <button className="card-toggle" aria-expanded={open} aria-controls={detailsId} onClick={onToggle}>
          {open ? 'less −' : 'more +'}
        </button>
      </div>
      <p className="card-summary">{p.summary}</p>

      <div className="collapse" id={detailsId}>
        <div className="collapse-inner">
          <p className="card-desc">{p.description}</p>
          {p.highlights && (
            <ul className="card-highlights">
              {p.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card-foot">
        <ul className="tags" aria-label="Tech used">
          {p.tech.map((t) => (
            <li key={t} className="tag">
              {t}
            </li>
          ))}
        </ul>
        <div className="card-links">
          <a href={p.repo} target="_blank" rel="noreferrer">
            ↗ source
          </a>
          {p.live && (
            <a href={p.live} target="_blank" rel="noreferrer">
              ↗ live
            </a>
          )}
        </div>
      </div>
    </article>
  )
}
