import assert from 'node:assert/strict'
import test from 'node:test'
import { recoveryWindow, errorPair, horizon } from '../lib/certainty.ts'

test('At one expected error the finite value approaches 1/e from below', () => {
  let prev = 0
  for (const n of [2, 3, 16, 64, 256, 1024]) {
    const center = recoveryWindow(n, 0)
    assert.equal(center.logCost, n / 2 - 1)
    assert.equal(center.load, 1)
    assert.ok(center.success > prev && center.success < 1 / Math.E)
    assert.ok(1 / Math.E - center.success <= 1 / n)
    for (const c of [0.1, 1, 3]) assert.ok(recoveryWindow(n, c).gradient < center.gradient)
    prev = center.success
  }
  assert.throws(() => recoveryWindow(2, -1))
  for (const n of [16, 64, 256, 1024]) {
    for (const c of [-2, -1, 0, 1, 2, 3]) {
      const { success, limit, load, logCost } = recoveryWindow(n, c)
      assert.ok(Math.abs(load - n / (2 * (1 + logCost))) < 1e-12)
      assert.ok(success < limit && limit - success <= load ** 2 / n)
    }
  }
})

test('Unequal errors move the inflection before the unit-load point', () => {
  for (const r of [1, 1.5, 2, 2.95, 3, 4, 5]) {
    const { center, inflection } = errorPair(r, 0)
    if (r < 3) {
      assert.ok(inflection !== null)
      assert.ok(inflection <= center)
      assert.ok(errorPair(r, inflection - 0.001).curvature > 0)
      assert.ok(errorPair(r, inflection + 0.001).curvature < 0)
    } else {
      assert.equal(inflection, null)
      assert.ok(errorPair(r, 0.001).curvature < 0)
    }
  }
  assert.ok(Math.abs(errorPair(3, Math.log(4 / 3)).curvature + 0.25) < 1e-12)
  assert.throws(() => errorPair(0, 0))
})

test('Shared and independent forecasts have equal marginal risk but different limits', () => {
  const h = horizon(100, 1)
  assert.equal(h.successes, 98)
  assert.equal(h.failures, 0)
  assert.ok(Math.abs(h.shared - 99 / 199) < 1e-14)
  assert.ok(Math.abs(h.independent - 0.99 ** 100) < 1e-14)
  assert.equal(h.limit, 0.5)
  for (const m of [2, 10, 100, 1000, 10000]) {
    for (const b of [1, 2, 10, 100]) {
      const row = horizon(m, b)
      assert.equal(row.successes + row.failures + 2, b * m)
      assert.ok(Math.abs(m * (1 - row.marginal) - 1) < 1e-11)
      assert.ok(row.shared > row.independent)
      assert.ok(row.shared - 1 / Math.E >= 1 / (4 * Math.E * (b + 1)) - 1 / m)
      assert.ok(row.shared - 1 / Math.E <= 1 / (2 * b))
      assert.ok(row.shared < row.limit)
    }
  }
  assert.throws(() => horizon(1, 2))
  assert.throws(() => horizon(100, 0))
})
