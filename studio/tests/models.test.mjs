import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compute, checks, models, initial } from '../lib/models.ts'

function approx(actual, expected) {
  assert.notEqual(actual, null)
  assert.ok(Math.abs(actual - expected) < 1e-12, String(actual) + ' vs ' + String(expected))
}
test('All blueprint defaults pass the stated checks', () => {
  models.forEach((m, i) => assert.ok(checks(i, m.init).every((t) => t.pass)))
  assert.equal(initial().projects.length, 5)
})
test('Exact binomial fixtures, endpoints and symmetry', () => {
  for (const [n, k, p, mass] of [
    [10, 5, 0.5, 63 / 256],
    [12, 6, 0.5, 231 / 1024],
    [1, 0, 0, 1],
    [0, 0, 1, 1],
    [4, 1, 1, 0],
    [2, 2, 0.2, 0.04],
  ])
    approx(compute(1, [n, k, p]), mass)
  for (let n = 0; n <= 20; n++)
    for (let k = 0; k <= n; k++) {
      approx(compute(1, [n, k, 0.3]), compute(1, [n, n - k, 0.7]))
    }
})
test('Densities and posteriors match analytic fixtures', () => {
  approx(compute(0, [0, 0, 0]), 1 / (2 * Math.PI))
  approx(compute(4, [0, 1, 0]), 1 / Math.sqrt(2 * Math.PI))
  approx(compute(2, [3, 2]), 4.5 * Math.exp(-3))
  approx(compute(3, [0.25, 0.8, 0.2]), 4 / 7)
  approx(compute(5, [0.5, 3]), 1 / 8)
})
test('Invalid and undefined parameters return null', () => {
  for (const [i, x] of [
    [0, [1, 0, 0]],
    [1, [2, 3, 0.1]],
    [1, [2.7, 1, 1]],
    [2, [-1, 0]],
    [3, [0.2, 0, 0]],
    [4, [0, 0, 1]],
    [5, [0, 1]],
    [5, [1, 0]],
    [1, [10, 0, NaN]],
  ]) {
    assert.equal(compute(i, x), null)
    assert.equal(
      checks(i, x).every((t) => t.pass),
      false,
    )
  }
})
