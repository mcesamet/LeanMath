import test from 'node:test'
import assert from 'node:assert/strict'
import {
  blueprints,
  preview,
  collection,
  parameters,
  configure,
  instance,
  snapshot,
  insert,
  theorems,
} from '../lib/blueprints.ts'
import { analyze, preset, make } from '../lib/circuit.ts'
import { valid } from '../lib/store.ts'
import { initial } from '../lib/models.ts'
const entry = (id) => blueprints.find((b) => b.id === id)
const graph = (id) => entry(id).input.circuit
test('all catalog defaults lower to real engine obligations and round-trip', () => {
  assert.equal(new Set(blueprints.map((b) => b.id)).size, blueprints.length)
  assert.equal(new Set(blueprints.map((b) => b.input.model)).size, 8)
  for (const b of blueprints) {
    const { input, obligations, value, source } = configure(
      b.input,
      parameters(b.input).map((f) => String(f.value)),
    )
    assert.deepEqual(input, b.input)
    assert.ok(Number.isFinite(value) && obligations >= 1, b.id)
    for (const t of theorems[input.model]) assert.ok(source.includes(t), b.id)
    const p = instance(b, input, b.name)
    assert.ok(valid({ ...initial(), projects: [p], pin: p.id, templates: [snapshot(p)] }), b.id)
  }
})
test('graph recipes agree with independent closed forms', () => {
  const expected = {
    posterior: 4 / 7,
    sequential: 4.8 / 6,
    'false-discovery': (0.99 * 0.05) / (0.01 * 0.95 + 0.99 * 0.05),
    'negative-test': 0.81 / 0.815,
    total: 0.35,
    mixture: 0.4 * 0.8 + 0.6 * (0.7 * 0.5 + 0.3 * 0.1),
    markov: 0.3 + 0.55 * (0.3 + 0.55 * 0.2),
    majority: 3 * 0.7 ** 2 - 2 * 0.7 ** 3,
    standby: 0.9 + 0.1 * 0.98 * 0.8,
    'parallel-series': 0.96 * 0.973,
    'series-parallel': 1 - (1 - 0.9 ** 4) ** 3,
    all: 0.3 ** 4,
    'at-least': 1 - 0.7 ** 5,
    wait: 0.7 ** 5,
    'first-window': 0.7 ** 2 - 0.7 ** 5,
    complement: 0.4,
    intersection: 0.24,
    union: 0.76,
    neither: 0.24,
    xor: 0.52,
    agreement: 0.48,
    joint: 0.28,
  }
  for (const b of blueprints.filter((b) => b.input.circuit)) {
    assert.ok(Math.abs(expected[b.id] - preview(b.input).value) < 1e-12, b.id)
  }
})
test('custom inputs recompute exact values and reject invalid proof instances', () => {
  const q = entry('posterior').input
  assert.equal(configure(q, ['.5', '.8', '.2']).exact, '4/5')
  assert.equal(preview(q).exact, '4/7')
  assert.throws(() => configure(q, ['.5', '0', '0']), /Evidence/)
  assert.throws(() => configure(q, ['', '1', '1']))
  assert.throws(() => configure(entry('all').input, ['.5', '1.2']))
  assert.throws(() => configure(entry('binomial').input, ['4', '5', '.2']))
  assert.equal(configure(entry('pipeline').input, ['.5', '2', '.5']).exact, '3/8')
})
test('snapshot and project copies have independent identities, wires, and checks', () => {
  const b = entry('posterior')
  const p = instance(b, b.input, '  first ')
  p.tasks.push({ text: 'Work', done: true, solution: 'other' })
  p.checked = true
  p.notes = 'Private'
  const s = snapshot(p)
  p.circuit[0].value = 0.9
  const t = collection([s])[0]
  const clone = instance(t, t.input, 'second')
  assert.notEqual(p.id, clone.id)
  assert.equal(clone.circuit[0].value, 0.25)
  assert.deepEqual(clone.tasks, [])
  assert.equal(clone.checked, false)
  assert.ok(!JSON.stringify(s).includes('Private'))
  clone.circuit[0].value = 0.8
  assert.equal(s.input.circuit[0].value, 0.25)
  for (const templates of [
    [s, s],
    [{ ...s, input: { model: 7, args: [], circuit: [] } }],
    [{ ...s, id: 'bad' }],
    null,
  ])
    assert.equal(valid({ ...initial(), templates }), false)
  assert.ok(valid(initial()))
})
test('branch composition preserves originals and remaps identities even on repeated insertions', () => {
  const a = graph('posterior')
  const side = insert(a, a, false)
  assert.equal(side.graph.length, 9)
  assert.equal(analyze(side.graph).live.size, 5)
  const bound = insert(side.graph, graph('complement'), true, 'a')
  assert.equal(analyze(bound.graph).result.exact, '3/7')
  assert.equal(analyze(bound.graph).live.size, 6)
  assert.equal(analyze(a).result.exact, '4/7')
  assert.equal(analyze(insert(preset('blank'), a, false).graph).result.exact, '4/7')
  assert.throws(() => insert(preset('blank'), a, true, 'p'))
  assert.throws(
    () =>
      insert(
        [...a, ...Array.from({ length: 35 }, (_, i) => make('x' + i, 'atom', 0, 0))],
        a,
        false,
      ),
    /40/,
  )
})
