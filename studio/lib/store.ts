import {
  existsSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  renameSync,
  openSync,
  closeSync,
  unlinkSync,
} from 'node:fs'
import { join } from 'node:path'
import { validCitations } from './references.ts'
import { structure, ordered } from './circuit.ts'
import { preview, type Snapshot } from './blueprints.ts'
import { initial, type Workspace, models, checks, compute } from './models.ts'
const dir = process.env.STUDIO_DATA || join(process.cwd(), '..', 'local', 'workspace')
const path = join(dir, 'workspace.json')
export function read(): Workspace {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : initial()
}
const str = (s: unknown, max: number) => typeof s === 'string' && s.length <= max
function validTemplates(list: Snapshot[]) {
  return (
    Array.isArray(list) &&
    list.length <= 100 &&
    new Set(list.map((s) => s.id)).size === list.length &&
    list.every((s) => {
      const q = s.input
      if (
        !str(s.id, 64) ||
        !/^saved-[a-zA-Z0-9-]+$/.test(s.id) ||
        !str(s.name, 88) ||
        !s.name.trim() ||
        (q.model === 7 ? !Array.isArray(q.circuit) : q.circuit !== undefined) ||
        (q.model === 6 ? !Array.isArray(q.steps) : q.steps !== undefined)
      )
        return false
      preview(q)
      return true
    })
  )
}
export function valid(d: Workspace) {
  try {
    return (
      str(d.rev, 64) &&
      (d.templates === undefined || validTemplates(d.templates)) &&
      Array.isArray(d.projects) &&
      d.projects.length <= 300 &&
      new Set(d.projects.map((p) => p.id)).size === d.projects.length &&
      (d.projects.length === 0 ? d.pin === '' : d.projects.some((p) => p.id === d.pin)) &&
      d.projects.every(
        (p) =>
          validCitations(p.citations) &&
          str(p.id, 64) &&
          /^[a-zA-Z0-9-]+$/.test(p.id) &&
          str(p.name, 88) &&
          p.name.trim() &&
          Number.isInteger(p.model) &&
          models[p.model] &&
          Array.isArray(p.args) &&
          p.args.length === models[p.model].params.length &&
          p.args.every(Number.isFinite) &&
          (p.model === 6 ? Array.isArray(p.steps) : p.steps === undefined) &&
          (p.model === 7
            ? p.args.length === 0 && !!ordered(structure(p.circuit))
            : p.circuit === undefined && compute(p.model, p.args, p.steps) !== null) &&
          str(p.notes, 5000) &&
          Number.isSafeInteger(p.changed) &&
          p.changed >= 0 &&
          p.changed < 8e15 &&
          typeof p.checked === 'boolean' &&
          (!p.checked || checks(p.model, p.args, p.steps, p.circuit).every((t) => t.pass)) &&
          Array.isArray(p.tasks) &&
          p.tasks.length <= 100 &&
          p.tasks.every(
            (t) =>
              (t.solution === undefined || str(t.solution, 64)) &&
              str(t.text, 140) &&
              typeof t.done === 'boolean',
          ),
      )
    )
  } catch {
    return false
  }
}
export function save(d: Workspace) {
  mkdirSync(dir, { recursive: true })
  const lock = path + '.lock'
  let fd: number
  try {
    fd = openSync(lock, 'wx')
  } catch {
    return null
  }
  try {
    if (read().rev !== d.rev) return null
    d.rev = crypto.randomUUID()
    writeFileSync(path + '.tmp', JSON.stringify(d, null, 2))
    renameSync(path + '.tmp', path)
    return d.rev
  } finally {
    closeSync(fd)
    unlinkSync(lock)
  }
}
