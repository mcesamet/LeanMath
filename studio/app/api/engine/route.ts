import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  readdirSync,
  existsSync,
  unlinkSync,
} from 'node:fs'
import { join } from 'node:path'
import { inspect, sha } from '../../../lib/evidence'
import { randomUUID } from 'node:crypto'
import { read } from '../../../lib/store'
import { normalize, compile, version } from '../../../lib/algorithm'
import type { EngineRecord } from '../../../lib/records'

export const dynamic = 'force-dynamic'
const dir = join(
  process.env.STUDIO_DATA || join(process.cwd(), '..', 'local', 'workspace'),
  'engine',
)
const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
function health(): {
  online: boolean
  version?: string
  library?: string
  manifest?: string
  compiler?: string
} {
  try {
    const r = JSON.parse(readFileSync(join(dir, 'health.json'), 'utf8'))
    return { ...r, online: r.version === version && Math.abs(Date.now() - r.time) < 25000 }
  } catch {
    return { online: false }
  }
}
function records(): EngineRecord[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((s) => /^[0-9a-f-]{36}\.json$/.test(s))
    .flatMap((s) => {
      try {
        const row = JSON.parse(readFileSync(join(dir, s), 'utf8'))
        return row.id + '.json' === s ? [row] : []
      } catch {
        return []
      }
    })
    .sort((a, b) => b.created - a.created)
}
const pending = (r: EngineRecord) => ['running', 'queued'].includes(r.status)
export function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('project')
  const worker = health()
  const db = read(),
    all = records()
  if (id === null) {
    const verified: string[] = []
    const byProject = new Map<string, EngineRecord[]>()
    for (const row of all) {
      const list = byProject.get(row.project) ?? []
      list.push(row)
      byProject.set(row.project, list)
    }
    for (const project of db.projects) {
      const list = byProject.get(project.id)
      if (!list) continue
      try {
        const latest = inspect(project, list, worker).history.find((j) => j.current)
        if (latest?.status === 'verified') verified.push(project.id)
      } catch {
        continue
      }
    }
    return reply({ rev: db.rev, verified })
  }
  const p = db.projects.find((x) => x.id === id)
  if (!p) return reply({ error: 'Project not found.' }, 404)
  try {
    return reply({ worker, ...inspect(p, all, worker), queued: all.filter(pending).length })
  } catch {
    if (p.model === 7)
      return reply({ worker, history: [], key: '', queued: all.filter(pending).length })
    return reply({ error: 'Project cannot be compiled. Check the saved inputs.' }, 400)
  }
}
export async function POST(req: Request) {
  if (
    req.headers.get('x-leanmath') !== 'studio' ||
    req.headers.get('sec-fetch-site') === 'cross-site' ||
    !req.headers.get('content-type')?.startsWith('application/json')
  )
    return reply({ error: 'Invalid origin.' }, 403)
  const data = await req.json().catch(() => null)
  if (!data || !['submit', 'cancel'].includes(data.action))
    return reply({ error: 'Unknown action.' }, 400)
  const db = read()
  const p = db.projects.find((v) => v.id === data.project)
  if (!p || data.rev !== db.rev)
    return reply({ error: 'The saved project changed. Reload before submitting.' }, 409)
  const all = records()
  if (data.action === 'cancel') {
    const job = all.find((j) => j.id === data.id && j.project === p.id && pending(j))
    if (!job) return reply({ error: 'This run has already finished.' }, 409)
    writeFileSync(join(dir, job.id + '.cancel'), '')
    return reply({ id: job.id })
  }
  const worker = health()
  if (!worker.online)
    return reply({ error: 'Proof worker offline. Start the engine with Open Studio.cmd.' }, 503)
  try {
    const input = normalize(p)
    const key = sha(JSON.stringify(input)),
      hash = sha(compile(input))
    const active = all.filter(pending)
    const duplicate = active.find((j) => j.project === p.id && j.key === key)
    if (duplicate) return reply({ id: duplicate.id })
    const demo = process.env.LEANMATH_DEMO === '1'
    if (active.length >= (demo ? 2 : 12))
      return reply({ error: 'Queue is full. Try again after a run finishes.' }, 429)
    if (demo) {
      if (all.filter((j) => j.created > Date.now() - 3600000).length >= 24)
        return reply({ error: 'Hourly demo proof limit reached.' }, 429)
      for (const old of all.filter((j) => !pending(j)).slice(79)) {
        try {
          unlinkSync(join(dir, old.id + '.json'))
        } catch {}
      }
    }
    const id = randomUUID()
    const record = {
      id,
      project: p.id,
      input,
      key,
      hash,
      status: 'queued',
      created: Date.now(),
      version,
      library: worker.library,
      compiler: worker.compiler,
      manifest: worker.manifest,
    }
    mkdirSync(dir, { recursive: true })
    const path = join(dir, id)
    writeFileSync(path + '.submit', JSON.stringify(record))
    renameSync(path + '.submit', path + '.json')
    // Keep the latest 40 completed runs per project. The UI shows the latest twelve.
    for (const job of all.filter((j) => j.project === p.id && !pending(j)).slice(39)) {
      try {
        unlinkSync(join(dir, job.id + '.json'))
      } catch {}
    }
    return reply({ id }, 202)
  } catch {
    return reply(
      {
        error: 'Could not write a valid proof request. Check the model and local data permissions.',
      },
      400,
    )
  }
}
