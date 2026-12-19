import { existsSync, readFileSync, mkdirSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { ask, budget, windowMs, allowance, model } from '../../../lib/brain.ts'
export const dynamic = 'force-dynamic'
const runtime = globalThis as typeof globalThis & {
  leanMathSession?: { secret: string; expires: number }
  leanMathBusy?: boolean
}
const dir = process.env.STUDIO_DATA || join(process.cwd(), '..', 'local', 'workspace')
const file = join(dir, 'assistant-usage.json')
function usage() {
  const data = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
  if (!Array.isArray(data) || !data.every(Number.isSafeInteger)) throw Error()
  return budget(data)
}
function reply(data: object, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}
function local(req: Request) {
  if (process.env.LEANMATH_DEMO === '1') return false
  const host = req.headers.get('host')
  return (
    !!host &&
    /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) &&
    req.headers.get('x-leanmath') === 'studio' &&
    req.headers.get('sec-fetch-site') === 'same-origin' &&
    (req.method === 'GET' ||
      req.headers.get('origin') === 'http://' + host ||
      req.headers.get('origin') === 'https://' + host)
  )
}
function info() {
  const { remaining, next } = usage()
  if (runtime.leanMathSession && runtime.leanMathSession.expires <= Date.now())
    delete runtime.leanMathSession
  return { model, remaining, next, allowance, expires: runtime.leanMathSession?.expires ?? null }
}
export function GET(req: Request) {
  if (!local(req)) return reply({ error: 'Open LeanMath on localhost.' }, 403)
  try {
    return reply(info())
  } catch {
    return reply({ error: 'Cannot read the local request budget.' }, 503)
  }
}
export async function POST(req: Request) {
  if (!local(req) || !req.headers.get('content-type')?.startsWith('application/json'))
    return reply({ error: 'Only the local Studio can use this endpoint.' }, 403)
  if (Number(req.headers.get('content-length') ?? 0) > 30000)
    return reply({ error: 'Request too large.' }, 413)
  const d = await req.json().catch(() => null)
  try {
    if (d?.action === 'disconnect') {
      delete runtime.leanMathSession
      return reply(info())
    }
    if (d?.action === 'connect') {
      if (typeof d.key !== 'string' || !/^sk-[A-Za-z0-9_-]{16,500}$/.test(d.key))
        return reply({ error: 'Enter an OpenAI API key.' }, 400)
      const expires = Date.now() + windowMs
      runtime.leanMathSession = { secret: d.key, expires }
      setTimeout(() => {
        if (runtime.leanMathSession?.expires === expires) delete runtime.leanMathSession
      }, windowMs).unref()
      return reply(info())
    }
    if (
      d?.action !== 'ask' ||
      !['Review', 'Design'].includes(d.task) ||
      typeof d.context !== 'string' ||
      d.context.length > 5000 ||
      typeof d.question !== 'string' ||
      !d.question.trim() ||
      d.question.length > 900
    )
      return reply({ error: 'Review your question and context.' }, 400)
    const current = info(),
      session = runtime.leanMathSession
    if (!session) return reply({ error: 'Connect a key first.' }, 401)
    if (runtime.leanMathBusy || current.remaining === 0)
      return reply({ error: 'The local request limit is active or a request is running.' }, 429)
    // Reserve before sending. Provider errors also consume a slot to avoid retry loops.
    mkdirSync(dir, { recursive: true })
    writeFileSync(file + '.tmp', JSON.stringify([...usage().recent, Date.now()]))
    renameSync(file + '.tmp', file)
    runtime.leanMathBusy = true
    try {
      const advice = await ask(session.secret, {
        task: d.task,
        question: d.question,
        context: d.context,
      })
      return reply({ advice, ...info() })
    } catch (e) {
      const code = e instanceof Error ? e.message : ''
      return reply(
        {
          error:
            code === '401'
              ? 'OpenAI rejected the key. Disconnect and reconnect.'
              : code === '429'
                ? 'OpenAI reported a usage or rate limit. Check your API account.'
                : code === '403' || code === '404'
                  ? 'The API project lacks access to GPT-6.3 Astra.'
                  : 'The response was unavailable, incomplete or failed local validation. No changes were applied.',
        },
        502,
      )
    } finally {
      runtime.leanMathBusy = false
    }
  } catch {
    return reply({ error: 'The local request budget is unavailable. Request blocked.' }, 503)
  }
}
