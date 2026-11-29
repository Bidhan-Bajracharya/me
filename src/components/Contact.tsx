import { contact, resume } from '../data/portfolio'

const resumeUrl = `${import.meta.env.BASE_URL}${resume.file}`

export default function Contact() {
  const links = [
    { label: 'email', text: contact.email, href: `mailto:${contact.email}` },
    { label: 'github', text: 'github.com/Bidhan-Bajracharya', href: contact.github },
    { label: 'linkedin', text: 'in/bidhan-bajracharya', href: contact.linkedin },
  ]

  return (
    <div className="panel contact">
      <p className="contact-lead">
        Got an idea, a role, or a good running route? <span className="accent">Let’s talk.</span>
      </p>
      <ul className="contact-links">
        {links.map((l) => (
          <li key={l.label}>
            <span className="dim contact-label">{l.label}</span>
            <a href={l.href} {...(l.href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noreferrer' })}>
              {l.text} <span className="arrow">↗</span>
            </a>
          </li>
        ))}
      </ul>

      {/* Resume: flip `resume.visible` in src/data/portfolio.ts to show this. */}
      {resume.visible && (
        <div id="resume" className="resume">
          <a className="btn" href={resumeUrl} target="_blank" rel="noreferrer" download>
            ↓ download resume.pdf
          </a>
        </div>
      )}
    </div>
  )
}
