import { experience, projects, stack, type StackItem } from '../data/portfolio'

export type Usage = { label: string; target: string }

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9#+]/g, '')

/** Where a stack item shows up on the page: projects (by `tech`) and jobs (by `skills`). */
export function usedIn(item: StackItem): Usage[] {
  const names = new Set([item.name, ...(item.aka ?? [])].map(norm))
  const hit = (list?: string[]) => !!list?.some((t) => names.has(norm(t)))
  return [
    ...projects.filter((p) => hit(p.tech)).map((p) => ({ label: p.name, target: `project-${p.slug}` })),
    ...experience.flatMap((x, i) => (hit(x.skills) ? [{ label: x.company, target: `exp-${i}` }] : [])),
  ]
}

export const allStackItems = stack.flatMap((g) => g.items)

/** Loose lookup for the `stack <name>` terminal command. */
export function findStackItem(query: string) {
  const q = norm(query)
  if (!q) return undefined
  return (
    allStackItems.find((i) => norm(i.name) === q || i.aka?.some((a) => norm(a) === q)) ??
    allStackItems.find((i) => norm(i.name).startsWith(q))
  )
}
