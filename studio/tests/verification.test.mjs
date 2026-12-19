import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, unlinkSync, rmdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { compile, auditReports, starter } from '../lib/algorithm.ts'
import { bayesGraph, make } from '../lib/circuit.ts'
import { review } from '../lib/verification.ts'
import { budget, windowMs, validateAdvice } from '../lib/brain.ts'
const project = { model: 7, args: [], circuit: bayesGraph() }
const source = compile(project)
const log = [...source.matchAll(/^#print axioms (\w+)$/gm)]
  .map((m) => "'LeanMath.Generated." + m[1] + "' depends on axioms: [propext, Quot.sound]")
  .join('\n')
const record = { current: true, status: 'verified', source, log }
test('Every connected obligation needs its own axiom report', () => {
  const t = review(
    { ...project, circuit: [...project.circuit, make('scratch', 'flip', 0, 0)] },
    record,
  )
  assert.equal(t.total, 5)
  assert.equal(t.checked, 5)
  assert.equal(t.unused, 1)
  assert.equal(t.nodes.at(-1).state, 'Unused')
  assert.equal(t.nodes[3].evidence, '7/20')
  assert.equal(t.nodes[3].theorem, 'check_g3')
  assert.match(t.nodes[3].code, /Event.posterior/)
  assert.equal(auditReports(source, log.replace('check_g2', 'irrelevant')).ok, false)
  assert.equal(auditReports(source, log.replace('propext', 'sorryAx')).ok, false)
  assert.equal(review(project, { ...record, current: false }, true).nodes[0].state, 'Stale')
  assert.equal(review(project, { ...record, source: 'different' }).checked, 0)
  assert.equal(review(project, { ...record, status: 'cancelled' }).checked, 0)
  assert.equal(review(project, { ...record, log: '' }).checked, 0)
})
test('Lean source locations and graph diagnostics map to the right nodes', () => {
  const line = review(project).nodes[3].line
  const failed = review(project, {
    ...record,
    status: 'failed',
    log: '/tmp/Proof.lean:' + line + ':10: error: rejected\nmore details',
  })
  assert.equal(failed.diagnostics[0].node, 'update')
  assert.equal(failed.nodes[3].state, 'Failed')
  assert.equal(failed.nodes[0].state, 'Unproven')
  const invalid = review({ ...project, circuit: bayesGraph(0.25, 0, 0) })
  assert.match(invalid.error, /Evidence/)
  assert.equal(invalid.nodes[3].state, 'Invalid')
  assert.equal(invalid.nodes.at(-1).state, 'Blocked')
  const t = review({ model: 6, args: [0.5], steps: starter })
  assert.equal(t.total, 4)
  assert.ok(t.nodes.every((x) => x.line && x.code))
  assert.equal(t.nodes.at(-1).value, '7/16')
})
const example = {
  answer: 'Try the complement',
  nodes: [
    { op: 'atom', value: 0.2, inputs: [], label: 'Input' },
    { op: 'flip', value: 0, inputs: [0], label: 'Complement' },
    { op: 'result', value: 0, inputs: [1], label: 'Result' },
  ],
}
test('Astra designs must be valid untrusted graphs and review mode cannot modify them', () => {
  const proposal = validateAdvice(example, 'Design')
  assert.equal(proposal.exact, '4/5')
  assert.equal(review({ ...project, circuit: proposal.graph }).checked, 0)
  assert.equal(validateAdvice(example, 'Review').graph, undefined)
  for (const patch of [
    { op: 'rawLean' },
    { inputs: [1] },
    { inputs: [0, 0] },
    { op: 'unknown' },
    { label: 'x'.repeat(49) },
  ]) {
    const changed = structuredClone(example)
    Object.assign(changed.nodes[1], patch)
    assert.throws(() => validateAdvice(changed, 'Design'))
  }
  assert.equal(budget([0, 5, 6], windowMs - 1).remaining, 0)
  assert.equal(budget([0, 5, 6], windowMs).remaining, 1)
})
test('Local BYOK API restricts origins, hides keys and limits requests even after errors', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'leanmath-'))
  process.env.STUDIO_DATA = dir
  const { GET, POST } = await import('../app/api/brain/route.ts')
  const headers = {
    host: '127.0.0.1:3210',
    origin: 'http://127.0.0.1:3210',
    'sec-fetch-site': 'same-origin',
    'x-leanmath': 'studio',
    'content-type': 'application/json',
  }
  const post = (body, patch = {}) =>
    POST(
      new Request(headers.origin + '/api/brain', {
        method: 'POST',
        headers: { ...headers, ...patch },
        body: JSON.stringify(body),
      }),
    )
  const key = 'sk-' + 'example'.repeat(5)
  const request = { action: 'ask', question: 'Build this', context: '', task: 'Design' }
  let calls = 0
  const mock = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://api.openai.com/v1/responses')
    assert.equal(init.headers.Authorization, 'Bearer ' + key)
    const body = JSON.parse(init.body)
    assert.equal(body.model, 'gpt-6.3-astra')
    assert.equal(body.store, false)
    assert.equal(body.text.format.strict, true)
    if (++calls === 2) return new Response('do not echo ' + key, { status: 429 })
    return Response.json({
      status: 'completed',
      usage: { total_tokens: 68 },
      output: [
        { type: 'message', content: [{ type: 'output_text', text: JSON.stringify(example) }] },
      ],
    })
  })
  assert.equal((await post(request)).status, 401)
  assert.equal(
    (await post({ action: 'connect', key }, { origin: 'https://other.example' })).status,
    403,
  )
  const connected = await post({ action: 'connect', key })
  assert.equal(connected.status, 200)
  assert.ok(!(await connected.text()).includes(key))
  assert.equal(mock.mock.callCount(), 0)
  const data = await (await post(request)).json()
  assert.equal(data.advice.exact, '4/5')
  assert.equal(data.advice.usage, 68)
  const failure = await post(request)
  assert.equal(failure.status, 502)
  assert.ok(!(await failure.text()).includes(key))
  assert.equal((await post(request)).status, 200)
  assert.equal((await post(request)).status, 429)
  assert.equal(mock.mock.callCount(), 3)
  await post({ action: 'disconnect' })
  assert.equal((await post(request)).status, 401)
  const file = join(dir, 'assistant-usage.json')
  assert.ok(JSON.parse(readFileSync(file, 'utf8')).every(Number.isSafeInteger))
  unlinkSync(file)
  rmdirSync(dir)
})
