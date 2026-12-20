import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
export const dynamic = 'force-dynamic'
const digest = (s: string) => createHash('sha256').update(s).digest('hex')
export function GET(req: Request) {
  if (
    req.headers.get('x-leanmath') !== 'studio' ||
    req.headers.get('sec-fetch-site') !== 'same-origin'
  )
    return new Response(null, { status: 403 })
  try {
    const root = process.env.STUDIO_DATA || join(process.cwd(), '..', 'local', 'workspace')
    const bundle = JSON.parse(readFileSync(join(root, 'engine', 'implementation.json'), 'utf8'))
    const files: Record<string, string> = {}
    for (const file of ['algorithm.ts', 'circuit.ts', 'LeanMath/Engine.lean', 'worker.mjs']) {
      const text = bundle.files[file]
      if (typeof text !== 'string') throw Error()
      files[file] = text
    }
    const compiler = digest(files['algorithm.ts'] + files['circuit.ts']),
      library = digest(files['LeanMath/Engine.lean']),
      workerHash = digest(files['worker.mjs'])
    if (
      compiler !== bundle.compiler ||
      library !== bundle.library ||
      workerHash !== bundle.workerHash
    )
      throw Error()
    const proofs = bundle.files['LeanMath/Blueprints.lean']
    if (typeof proofs === 'string' && bundle.blueprints === digest(proofs))
      files['LeanMath/Blueprints.lean'] = proofs
    const modules = [
      'Engine',
      'Blueprints',
      'References',
      'Histories',
      'Recovery',
      'TwoSided',
      'Limits',
      'Bell',
      'Gas',
      'Trials',
      'Vortex',
      'Sampling',
      'Pilot',
      'Foundations',
      'Kinetic',
      'Virial',
      'Readout',
      'Channels',
      'Instability',
      'Certainty',
      'Stopping',
      'Isolation',
      'SideInfo',
      'Horizon',
    ]
    const paths = modules.map((mod) => 'LeanMath/' + mod + '.lean')
    const audit = paths.every(
      (file) =>
        typeof bundle.files[file] === 'string' &&
        bundle.audit?.hashes?.[file] === digest(bundle.files[file]),
    )
      ? bundle.audit
      : undefined
    if (audit) for (const file of paths) files[file] = bundle.files[file]
    files['brain.ts'] = readFileSync(join(process.cwd(), 'lib', 'brain.ts'), 'utf8')
    return Response.json(
      { compiler, library, workerHash, files, audit },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch {
    return Response.json(
      { error: 'Source bundle unavailable. Rebuild the worker to inspect its implementation.' },
      { status: 503 },
    )
  }
}
