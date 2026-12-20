import test from 'node:test'
import assert from 'node:assert/strict'
import katex from 'katex'
import {
  references,
  findReferences,
  publicSearch,
  bibliography,
  laplaceExample,
  fromReference,
  relevant,
  validCitations,
} from '../lib/references.ts'
import { blueprints, preview } from '../lib/blueprints.ts'
import { initial } from '../lib/models.ts'
import { valid } from '../lib/store.ts'
test('reference catalog is searchable with valid formulas, supporting material and links', () => {
  assert.equal(new Set(references.map((r) => r.id)).size, references.length)
  for (const r of references) {
    assert.ok(r.summary && r.reason, r.id)
    assert.doesNotThrow(() => katex.renderToString(r.tex, { throwOnError: true }), r.id)
    if (r.example) assert.ok(blueprints.some((b) => b.id === r.example))
    assert.ok(bibliography([r]).includes('https://'))
  }
  for (const b of blueprints) assert.ok(references.some((r) => r.id === b.id))
  assert.ok(findReferences(references, 'hidden_bit').some((r) => r.id === 'observability'))
  assert.ok(findReferences(references, 'Laplace theorem').some((r) => r.id === 'laplace'))
  for (const [, url] of publicSearch('a & b#c')) assert.equal(new URL(url).hash, '')
})
test('Laplace graph computes the exact predictive fraction for varied histories', () => {
  for (const [s, f] of [
    [0, 0],
    [1, 0],
    [98, 0],
    [98, 1],
    [0, 9999],
    [9999, 0],
    [121, 121],
    [769, 231],
  ]) {
    const b = laplaceExample(s, f)
    const [n, d] = preview(b.input).exact.split('/').map(Number)
    assert.equal(n * (s + f + 2), d * (s + 1))
    assert.ok(n < d)
  }
  for (const n of [-1, 10000, 1.5, Infinity, NaN]) assert.throws(() => laplaceExample(n, 0))
  assert.equal(preview(laplaceExample(98, 0).input).exact, '99/100')
})
test('citations are scoped to projects and validated independently of proof identity', () => {
  const p = fromReference(references[0], laplaceExample(98, 0))
  const before = preview(p).source
  const db = initial()
  db.projects.push(p)
  assert.ok(valid(db))
  assert.ok(relevant(p).some((r) => r.id === 'laplace'))
  p.citations.push('determinism')
  assert.equal(preview(p).source, before)
  assert.ok(valid(db))
  assert.ok(!db.projects[0].citations)
  assert.ok(!validCitations(['laplace', 'laplace']))
  for (const bad of [null, 'laplace', [1], ['missing']]) {
    p.citations = bad
    assert.equal(valid(db), false)
  }
})

import { argonTrace, bellTable } from '../lib/physics.ts'

test('Dynamics and Physics cite distinct audited results', () => {
  for (const [id, key] of [
    ['unique-history', 'TwoSided.unique_history'],
    ['return-iff', 'TwoSided.return_iff'],
    ['branching', 'TwoSided.branching'],
    ['two-sided', 'TwoSided.equivalence'],
    ['recovery-iff', 'Recovery.laplace_recovery'],
    ['laplace-ambiguity', 'Histories.no_separator'],
    ['countable-limit', 'Histories.no_countable_realization'],
    ['no-revisits', 'Limits.no_revisits'],
    ['reversible-laplace', 'Limits.reversible_laplace'],
    ['bell', 'Bell.no_local_model'],
    ['trial-stats', 'Trials.hensen'],
    ['argon', 'Gas.replay'],
    ['radon', 'Gas.survival_ratio'],
  ]) {
    const r = references.find((entry) => entry.id === id)
    assert.ok(r.proofs.includes(key))
    assert.ok(findReferences(references, key).includes(r))
    assert.ok(validCitations([id]))
  }
  const keys = new Set(references.flatMap((r) => r.proofs))
  for (const [module, count] of Object.entries({
    Histories: 30,
    Recovery: 19,
    TwoSided: 18,
    Limits: 7,
    Bell: 13,
    Gas: 13,
    Trials: 8,
    Vortex: 14,
    Sampling: 5,
    Pilot: 18,
    Foundations: 10,
    Kinetic: 13,
    Virial: 13,
    Readout: 8,
    Instability: 8,
    Channels: 17,
    Certainty: 30,
    Stopping: 14,
    Isolation: 8,
    SideInfo: 19,
    Horizon: 27,
  })) {
    assert.equal([...keys].filter((k) => k.startsWith(module + '.')).length, count, module)
  }
})

test('CHSH tables preserve both marginals and cross the local limit at 5/7', () => {
  for (let t = 0; t <= 70; t++) {
    const rows = bellTable(t)
    for (const {
      counts: [a, b, c, d],
      correlation,
    } of rows) {
      assert.ok([a, b, c, d].every((x) => Number.isInteger(x) && x >= 0))
      assert.deepEqual([a + b, c + d, a + c, b + d], [700, 700, 700, 700])
      assert.equal((a + d - b - c) / 1400, correlation)
    }
    const [x, y, z, w] = rows.map((r) => r.correlation)
    assert.ok(Math.abs(x + y + z - w - t / 25) < 1e-12)
  }
  assert.equal(bellTable(50)[0].correlation, 3 / 7)
  assert.throws(() => bellTable(71))
})

test('opposite velocities give different drifts in a bounded numerical trace', () => {
  for (const v of [-1, 1]) {
    const r = argonTrace(v, 400)
    assert.equal(r[0], 1)
    assert.equal(r[1], 1 + 0.0025 * (v + 0.03))
    assert.ok(r.every((x) => Number.isFinite(x) && x > 0))
  }
  assert.throws(() => argonTrace(NaN, 0))
})

import { pilotFrame } from '../lib/pilot.ts'
test('Pilot comparison preserves radius, current budget and both sampled endpoints', () => {
  for (let i = 50; i <= 160; i++) {
    const r = i / 100,
      R = r * r
    for (let j = -10; j <= 110; j++) {
      const t = j / 100,
        frame = pilotFrame(r, t)
      for (const point of [frame.guided, frame.plus, frame.minus]) {
        assert.ok(Math.abs(point.x ** 2 + point.y ** 2 - R) < 1e-12)
      }
      assert.ok(frame.excess <= frame.allowance + 1e-12)
      assert.ok(
        Math.abs(
          Math.hypot(frame.plus.x - frame.minus.x, frame.plus.y - frame.minus.y) - frame.separation,
        ) < 1e-12,
      )
      if (j <= 0 || j >= 100 || i === 100) {
        assert.equal(frame.separation, 0)
        assert.ok(frame.rate === 0)
        assert.deepEqual(frame.plus, frame.guided)
        assert.deepEqual(frame.minus, frame.guided)
      } else assert.ok(frame.separation > 0)
    }
  }
  assert.throws(() => pilotFrame(0, 0))
  const f = pilotFrame(0.5, 0.5)
  assert.equal(f.phase, 3 / 8)
  assert.equal(f.allowance, 9 / 4)
  assert.equal(pilotFrame(1, 0.5).density, 1)
})
