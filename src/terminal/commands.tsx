import type { ReactNode } from 'react'
import { contact, profile, projects, resume } from '../data/portfolio'
import { findStackItem, usedIn } from '../lib/stack'

export type CommandContext = {
  args: string[]
  goTo: (id: string) => void
  openProject: (slug: string) => void
  openLink: (url: string) => void
  dazzle: () => void
  ski: () => void
}

export type CommandResult = { output?: ReactNode; clear?: boolean }

type Command = {
  description: string
  hidden?: boolean
  run: (ctx: CommandContext) => CommandResult
}

const said = (text: ReactNode): CommandResult => ({
  output: (
    <p>
      <span className="accent">→</span> {text}
    </p>
  ),
})

const jump =
  (id: string, label = id) =>
  ({ goTo }: CommandContext): CommandResult => {
    goTo(id)
    return said(label)
  }

function findProject(query: string) {
  const q = query.toLowerCase()
  return projects.find((p) => p.slug === q || p.name.toLowerCase() === q || p.name.toLowerCase().startsWith(q))
}

export const COMMANDS: Record<string, Command> = {
  help: {
    description: 'list commands',
    run: () => ({
      output: (
        <div className="help">
          {Object.entries(COMMANDS)
            .filter(([, c]) => !c.hidden)
            .map(([name, c]) => (
              <p key={name} className="help-row">
                <span className="accent">{name}</span>
                <span className="dim">{c.description}</span>
              </p>
            ))}
        </div>
      ),
    }),
  },
  about: { description: 'who i am', run: jump('about') },
  projects: { description: 'things i’ve built', run: jump('projects') },
  experience: { description: 'where i’ve worked', run: jump('experience') },
  stack: {
    description: 'what i build with (try: stack python)',
    run: (ctx) => {
      if (!ctx.args[0]) return jump('stack')(ctx)
      const item = findStackItem(ctx.args.join(' '))
      if (!item) return { output: <p>“{ctx.args.join(' ')}” isn’t in my stack (yet).</p> }
      const uses = usedIn(item)
      return said(
        uses.length ? (
          <>
            {item.name}: used in {uses.map((u) => u.label).join(', ')}
          </>
        ) : (
          <>{item.name}: in the toolbox</>
        ),
      )
    },
  },
  contact: { description: 'say hi', run: jump('contact') },
  resume: {
    description: 'grab my resume',
    hidden: !resume.visible,
    run: (ctx) => (resume.visible ? jump('resume', 'resume')(ctx) : notFound('resume')),
  },
  open: {
    description: `open a project: ${projects.map((p) => p.slug).join(' | ')}`,
    run: ({ args, openProject }) => {
      if (!args[0]) return { output: <p>usage: open &lt;{projects.map((p) => p.slug).join('|')}&gt;</p> }
      const p = findProject(args.join(' '))
      if (!p) return { output: <p>no project called “{args.join(' ')}”. try: {projects.map((x) => x.slug).join(', ')}</p> }
      openProject(p.slug)
      return said(`opening ${p.name}`)
    },
  },
  github: {
    description: 'open my github',
    run: ({ openLink }) => {
      openLink(contact.github)
      return said('opening github')
    },
  },
  linkedin: {
    description: 'open my linkedin',
    run: ({ openLink }) => {
      openLink(contact.linkedin)
      return said('opening linkedin')
    },
  },
  email: {
    description: 'write me an email',
    run: ({ openLink }) => {
      openLink(`mailto:${contact.email}`)
      return said(contact.email)
    },
  },
  ski: {
    description: 'hit the slopes (mini game)',
    run: ({ ski }) => {
      ski()
      return said('grab your skis…')
    },
  },
  top: { description: 'back to the top', run: jump('top', 'top') },
  clear: { description: 'clear the terminal', run: () => ({ clear: true }) },

  // ── hidden extras ──
  aurora: {
    description: '',
    hidden: true,
    run: ({ dazzle }) => {
      dazzle()
      return { output: <p className="accent">✦ look up.</p> }
    },
  },
  whoami: { description: '', hidden: true, run: () => ({ output: <p>{profile.name}, {profile.tagline.toLowerCase()}.</p> }) },
  ls: {
    description: '',
    hidden: true,
    run: () => ({ output: <p>about/ projects/ experience/ stack/ contact/{resume.visible && ' resume.pdf'}</p> }),
  },
  cd: {
    description: '',
    hidden: true,
    run: (ctx) => {
      const dir = (ctx.args[0] ?? '').replace(/[~/.]/g, '')
      if (!dir) return jump('top', 'top')(ctx)
      return COMMANDS[dir] && ['about', 'projects', 'experience', 'stack', 'contact'].includes(dir)
        ? jump(dir)(ctx)
        : { output: <p>cd: no such directory: {ctx.args[0]}</p> }
    },
  },
  run: {
    description: '',
    hidden: true,
    run: () => ({
      output: (
        <pre className="ascii">{`   o
  /|\\_   keep moving.
  _/ \\   one commit, one kilometre at a time.`}</pre>
      ),
    }),
  },
  sudo: { description: '', hidden: true, run: () => ({ output: <p>nice try. this incident will be reported.</p> }) },
  date: { description: '', hidden: true, run: () => ({ output: <p>{new Date().toString()}</p> }) },
  echo: { description: '', hidden: true, run: ({ args }) => ({ output: <p>{args.join(' ')}</p> }) },
}

export function notFound(cmd: string): CommandResult {
  return {
    output: (
      <p>
        command not found: {cmd}. type <span className="accent">help</span>.
      </p>
    ),
  }
}

/** Tab-completion: command names, or project slugs after `open `. */
export function complete(input: string): string | null {
  const text = input.trimStart().toLowerCase()
  if (text.startsWith('open ')) {
    const q = text.slice(5).trim()
    const hits = projects.map((p) => p.slug).filter((s) => s.startsWith(q))
    return hits.length === 1 ? `open ${hits[0]}` : null
  }
  const hits = Object.keys(COMMANDS).filter((c) => !COMMANDS[c].hidden && c.startsWith(text))
  return hits.length === 1 ? `${hits[0]} ` : null
}

export const QUICK_COMMANDS = ['about', 'projects', 'experience', 'stack', 'contact', ...(resume.visible ? ['resume'] : [])]
