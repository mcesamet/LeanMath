import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  evaluate,
  compile,
  normalize,
  defaultStep,
  pipelineFloat,
  operations,
  compare,
} from '../lib/algorithm.ts'
test('exact event pipeline and independent branches', () => {
  const any = defaultStep('anyOf'),
    all = defaultStep('every'),
    both = defaultStep('both')
  assert.equal(evaluate(0.5, [any, both]).exact, '7/16')
  assert.equal(evaluate(0.25, [all]).exact, '1/64')
  assert.equal(evaluate(0.25, [defaultStep('either')]).exact, '5/8')
  assert.equal(evaluate(0.25, [defaultStep('blend')]).exact, '3/8')
  assert.equal(evaluate(0.25, [defaultStep('flip')]).exact, '3/4')
  assert.equal(evaluate(1e-7, []).exact, '1/10000000')
  assert.equal(evaluate(0.2, [{ ...any, value: 5 }]).exact, '2101/3125')
})
test('rational result agrees with the independent floating reference on a grid', () => {
  for (const op of Object.keys(operations))
    for (let i = 0; i <= 20; i++)
      for (let j = 0; j <= 20; j++) {
        const step = defaultStep(op)
        if (!['every', 'anyOf'].includes(op)) step.value = j / 20
        const seed = i / 20
        assert.ok(Math.abs(evaluate(seed, [step]).value - pipelineFloat(seed, [step])) < 1e-14)
      }
})
test('invalid instructions, oversized jobs and strings fail closed', () => {
  for (const op of ['raw', '__proto__', 'constructor', 'flip\naxiom bad : False']) {
    assert.throws(() =>
      compile({ model: 6, args: [0.5], steps: [{ op, value: 0.3, weight: 0.5 }] }),
    )
  }
  assert.throws(() => compile({ model: 6, args: ['1; #eval 3'] }))
  assert.throws(() =>
    compile({ model: 6, args: [0.5], steps: Array(17).fill(defaultStep('flip')) }),
  )
  assert.throws(() => evaluate(0.3, Array(3).fill({ ...defaultStep('every'), value: 64 })))
  assert.throws(() => normalize({ model: 3, args: [0.5, 0, 0] }))
})
test('source generation ignores metadata and binds each parameter', () => {
  const a = { model: 1, args: [10, 5, 0.5] }
  assert.equal(compile(a), compile({ ...a, name: 'do not execute', notes: 'bad' }))
  assert.notEqual(compile(a), compile({ ...a, args: [11, 5, 0.5] }))
  assert.match(compile(a), /binTotal/)
  for (const [model, args] of [
    [0.4, 1, 0],
    [8, 3, 0.4],
    [4, 2],
    [0.4, 0.7, 0.1],
    [1, 3, -1],
    [0.3, 5],
    [0.4],
  ].entries()) {
    assert.ok(compare({ model, args }).delta < 1e-12)
    assert.doesNotMatch(compile({ model, args }), /sorry|admit|native_decide|axiom /)
  }
})
