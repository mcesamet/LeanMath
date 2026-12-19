import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile, normalize, compare } from '../lib/algorithm.ts'
import { analyze, arrange, bayesGraph, make, preset, wire, structure } from '../lib/circuit.ts'
const model = (circuit) => ({ model: 7, args: [], circuit })
test('posterior graph certifies the exact result and bounds', () => {
  const c = bayesGraph(),
    a = analyze(c)
  assert.equal(a.values.get('update').evidence, '7/20')
  assert.equal(a.result.exact, '4/7')
  assert.match(compile(model(c)), /Event.posterior/)
  assert.match(compile(model(c)), /output.fast = \(4\/7 : ℚ\)/)
  assert.throws(() => compile(model(bayesGraph(0.5, 0, 0))), /zero/)
  assert.equal(analyze(bayesGraph(1, 0.3, 0)).result.exact, '1')
  assert.equal(analyze(bayesGraph(0, 0.3, 0.4)).result.exact, '0')
})
test('layout, labels, order and unused nodes do not affect proof identity', () => {
  const c = bayesGraph(),
    source = compile(model(c))
  const moved = arrange(c)
    .reverse()
    .map((n) => ({
      ...n,
      id: 'r' + n.id,
      inputs: n.inputs.map((i) => 'r' + i),
      label: 'axiom bad : False',
    }))
  moved.push(make('unused', 'flip', 5, 5))
  assert.deepEqual(normalize(model(moved)), normalize(model(c)))
  assert.equal(compile(model(moved)), source)
  assert.notEqual(compile(model(bayesGraph(0.3))), source)
  assert.notEqual(compile(model(wire(c, 'positive', 'result', 0))), source)
})
test('drafts, cycles, malformed graphs and oversized powers fail safely', () => {
  const c = bayesGraph()
  assert.throws(() => wire(c, 'update', 'update', 1), /loop/)
  assert.throws(() => wire(c, 'result', 'update', 1))
  assert.throws(() => wire(c, 'bad', 'result', 0))
  assert.throws(() => structure([...c, c[0]]))
  assert.throws(() => structure([...c, { ...c[0], id: 'x', op: '__proto__' }]))
  assert.throws(() => structure(Array(41).fill(c[0])))
  assert.throws(() => compile(model(preset('blank'))), /Connect/)
  assert.throws(() => compile(model(bayesGraph(-0.1))))
  const r = preset('reliability')
  r[1].value = 64
  r[0].value = 0.12345678
  assert.throws(() => compile(model(r)), /512/)
})
test('mixtures, trials, fan-out and sharing agree with the reference', () => {
  const r = preset('reliability')
  assert.equal(analyze(r).result.exact, '7/16')
  assert.equal(analyze(r).aliases.size, 1)
  assert.equal(analyze(preset('mixture')).result.exact, '23/50')
  for (const op of ['both', 'either', 'flip', 'every', 'anyOf']) {
    const c = [
      make('x', 'atom', 0, 0),
      make('f', op, 2, 1, op === 'both' || op === 'either' ? ['x', 'x'] : ['x']),
      make('z', 'result', 2, 2, ['f']),
    ]
    assert.ok(compare(model(c)).delta < 1e-12)
    assert.ok(compile(model(c)).includes('Event.' + op))
  }
})

test('the published example regenerates its checked certificate', async () => {
  const { readFileSync } = await import('node:fs')
  const fixture = (name) =>
    readFileSync(new URL('./fixtures/' + name, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  const graph = JSON.parse(fixture('posterior.graph.json'))
  assert.deepEqual(graph, bayesGraph())
  assert.equal(compile(model(graph)), fixture('Posterior.lean'))
  const a = analyze(graph)
  assert.equal(a.base, 6)
  assert.equal(a.fast, 5)
})
