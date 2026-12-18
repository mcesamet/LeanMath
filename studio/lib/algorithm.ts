// This module is shared by the browser, the queue API and the isolated Lean worker.
// The compiler accepts finite numbers and a closed set of operators, never snippets.
export const version = '0.2.0'
export const operations = {
  flip: 'Complement',
  both: 'Independent intersection',
  either: 'Independent union',
  every: 'All trials succeed',
  anyOf: 'At least one succeeds',
  blend: 'Weighted mixture',
} as const
export type Op = keyof typeof operations
export type Step = { op: Op; value: number; weight: number }
export type ModelInput = { model: number; args: number[]; steps?: Step[] }
export const defaultStep = (op: Op): Step => ({
  op,
  value: op === 'every' || op === 'anyOf' ? 3 : 0.5,
  weight: 0.5,
})
export const starter: Step[] = [defaultStep('anyOf'), defaultStep('both')]
export const repeated = (op: Op) => op === 'every' || op === 'anyOf'
const unit = (x: number) => Number.isFinite(x) && x >= 0 && x <= 1
export function validSteps(steps: Step[]) {
  return (
    Array.isArray(steps) &&
    steps.length <= 16 &&
    steps.every(
      (s) =>
        s &&
        typeof s.op === 'string' &&
        Object.hasOwn(operations, s.op) &&
        unit(s.weight) &&
        (repeated(s.op)
          ? Number.isInteger(s.value) && s.value >= 1 && s.value <= 64
          : unit(s.value)),
    )
  )
}
export function normalize(q: ModelInput): ModelInput {
  const { model: m, args: p } = q
  if (
    !Array.isArray(p) ||
    !Number.isSafeInteger(m) ||
    m < 0 ||
    m > 6 ||
    p.length !== [3, 3, 2, 3, 3, 2, 1][m] ||
    !p.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e6)
  )
    throw Error('Invalid model or parameter list.')
  const [a, b, c] = p
  const count = (n: number) => Number.isInteger(n) && n >= 0 && n <= 1000
  const valid = [
    Math.abs(a) < 1,
    count(a) && count(b) && b <= a && unit(c),
    a > 0 && a <= 1000 && count(b),
    p.every(unit) && a * b + (1 - a) * c > 0,
    b > 0,
    unit(a) && a > 0 && Number.isInteger(b) && b >= 1,
    unit(a) && validSteps(q.steps ?? []),
  ][m]
  if (!valid) throw Error('Parameters outside the model domain.')
  return {
    model: m,
    args: p.slice(),
    ...(m === 6
      ? { steps: (q.steps ?? []).map(({ op, value, weight }) => ({ op, value, weight })) }
      : {}),
  }
}
type F = [bigint, bigint]
function reduce(a: bigint, b: bigint): F {
  let x = a < 0n ? -a : a,
    y = b
  while (y) {
    const t = x % y
    x = y
    y = t
  }
  return [a / x, b / x]
}
function frac(n: number): F {
  const [s, e] = n.toString().split('e'),
    d = (s.split('.')[1] || '').length - Number(e || 0)
  return reduce(
    BigInt(s.replace('.', '')) * 10n ** BigInt(Math.max(0, -d)),
    10n ** BigInt(Math.max(0, d)),
  )
}
const mul = ([a, b]: F, [c, d]: F) => reduce(a * c, b * d)
const add = ([a, b]: F, [c, d]: F) => reduce(a * d + b * c, b * d)
const flip = ([a, b]: F): F => [b - a, b]
const ratio = ([n, d]: F) => (d === 1n ? String(n) : String(n) + '/' + d)
const bound = (x: F) => {
  if (x[1].toString(2).length > 512)
    throw Error(
      'The exact denominator exceeds 512 bits. Reduce the trial count or use shorter decimals.',
    )
  return x
}
function power([a, b]: F, n: number): F {
  if ((b.toString(2).length - 1) * n > 512)
    throw Error('Power exceeds the 512-bit interactive limit. Reduce trials or decimal precision.')
  return bound([a ** BigInt(n), b ** BigInt(n)])
}
export function evaluate(seed: number, steps: Step[]) {
  if (!unit(seed) || !validSteps(steps))
    throw Error('Use probabilities in [0, 1] and 1–64 trials per step.')
  let x = bound(frac(seed)),
    base = 0,
    fast = 0
  const trace = [{ name: 'Initial probability', value: ratio(x), number: seed }]
  for (const { op, value, weight } of steps) {
    const y = frac(value),
      w = frac(weight)
    switch (op) {
      case 'flip':
        x = flip(x)
        base++
        fast++
        break
      case 'both':
        x = mul(x, y)
        base++
        fast++
        break
      case 'either':
        x = add(x, mul(flip(x), y))
        base += 3
        fast += 3
        break
      case 'blend':
        x = add(y, mul(w, add(x, [-y[0], y[1]])))
        base += 4
        fast += 3
        break
      case 'every':
      case 'anyOf': {
        const any = op === 'anyOf'
        const bits = value.toString(2)
        x = any ? flip(power(flip(x), value)) : power(x, value)
        base += value + (any ? 2 : 0)
        fast += bits.length - 1 + bits.split('1').length - 2 + (any ? 2 : 0)
        break
      }
    }
    bound(x)
    trace.push({ name: operations[op], value: ratio(x), number: Number(x[0]) / Number(x[1]) })
  }
  return { exact: ratio(x), value: trace.at(-1)!.number, base, fast, trace }
}
export function pipelineFloat(seed: number, steps: Step[]) {
  return steps.reduce((x, { op, value: y, weight: w }) => {
    switch (op) {
      case 'flip':
        return 1 - x
      case 'both':
        return x * y
      case 'either':
        return x + y - x * y
      case 'every':
        return x ** y
      case 'anyOf':
        return 1 - (1 - x) ** y
      case 'blend':
        return w * x + (1 - w) * y
    }
  }, seed)
}
export const rewrites = [
  [
    'Complete the square',
    '(x² − 2ρxy + y²) / (1 − ρ²)',
    '(x − ρy)² / (1 − ρ²) + y²',
    'Equal joint densities and strict positivity',
  ],
  [
    'Symmetric binomial coefficient',
    'n! / (k! (n−k)!)',
    'choose(n, min(k, n−k))',
    'Equal mass, bounds and total mass one',
  ],
  [
    'Reuse the exponential factor',
    'λᵏ / (exp(λ) k!)',
    'exp(−λ) λᵏ / k!',
    'Equivalent expressions and nonnegative mass',
  ],
  [
    'Factor the evidence',
    'pa / (pa + (1−p)b)',
    'pa / (b + p(a−b))',
    'Equal posterior and bounds for positive evidence',
  ],
  [
    'Standardize the observation',
    '(x−μ)² / (2σ²)',
    '((x−μ)/σ)² / 2',
    'Equal densities and strict positivity',
  ],
  [
    'Factor survival terms',
    '(1−p)ᵏ⁻¹ − (1−p)ᵏ',
    'p (1−p)ᵏ⁻¹',
    'Equal first-success mass and bounds',
  ],
  [
    'Compile event operations',
    'Sequential products and weighted branches',
    'Power reduction and factored mixtures',
    'Equal reference and optimized probabilities, bounds and exact output',
  ],
]
// Execute both algebraic plans for comparison. Formal claims concern the ideal
// expressions, not the rounding or overflow of these finite precision previews.
export function compare(input: ModelInput) {
  const q = normalize(input),
    [a, b, c] = q.args,
    m = q.model
  const fac = (k: number) => {
    let f = 1
    for (let j = 2; j <= k; j++) f *= j
    return f
  }
  let ref = 0,
    fast = 0
  switch (m) {
    case 0: {
      const d = 1 - a * a,
        z = 2 * Math.PI * Math.sqrt(d)
      ref = Math.exp(-((b * b - 2 * a * b * c + c * c) / (2 * d))) / z
      fast = Math.exp(-(((b - a * c) ** 2 / d + c * c) / 2)) / z
      break
    }
    case 1: {
      const p = c ** b * (1 - c) ** (a - b),
        k = Math.min(b, a - b)
      ref = (fac(a) / (fac(b) * fac(a - b))) * p
      let r = 1
      for (let j = 1; j <= k; j++) r *= (a - j + 1) / j
      fast = r * p
      break
    }
    case 2:
      ref = a ** b / (Math.exp(a) * fac(b))
      fast = (Math.exp(-a) * a ** b) / fac(b)
      break
    case 3:
      ref = (a * b) / (a * b + (1 - a) * c)
      fast = (a * b) / (c + a * (b - c))
      break
    case 4: {
      const z = b * Math.sqrt(2 * Math.PI)
      ref = Math.exp(-((c - a) ** 2 / (2 * b * b))) / z
      fast = Math.exp(-(((c - a) / b) ** 2 / 2)) / z
      break
    }
    case 5:
      ref = (1 - a) ** (b - 1) - (1 - a) ** b
      fast = a * (1 - a) ** (b - 1)
      break
    case 6:
      ref = pipelineFloat(a, q.steps!)
      fast = evaluate(a, q.steps!).value
      break
  }
  return { ref, fast, delta: Math.abs(fast - ref) }
}
const real = (v: number) => '(' + ratio(frac(v)) + ' : ℝ)'
const atom = (v: number) => '(Event.atom (' + ratio(frac(v)) + ' : ℚ) (by norm_num) (by norm_num))'
export function compile(input: ModelInput) {
  const q = normalize(input),
    m = q.model,
    [a, b, c] = q.args
  const [x, y, z] = q.args.map(real)
  let claim = '',
    tactic = '',
    defs = ''
  switch (m) {
    case 0: {
      const t = x + ' ' + y + ' ' + z
      claim = 'jointSpec ' + t + ' = jointFast ' + t + ' ∧ 0 < jointFast ' + t
      tactic = 'exact jointCorrect ' + t + ' (by norm_num)'
      break
    }
    case 1: {
      const t = a + ' ' + b + ' ' + z
      claim =
        'binSpec ' +
        t +
        ' = binFast ' +
        t +
        ' ∧\n    (0 ≤ binFast ' +
        t +
        ' ∧ binFast ' +
        t +
        ' ≤ 1) ∧\n    (∑ i ∈ Finset.range (' +
        a +
        ' + 1), binFast ' +
        a +
        ' i ' +
        z +
        ') = 1'
      tactic =
        'exact ⟨binCorrect ' +
        t +
        ' (by decide), binBounds ' +
        t +
        ' (by decide) (by norm_num) (by norm_num), binTotal ' +
        a +
        ' ' +
        z +
        '⟩'
      break
    }
    case 2: {
      const t = x + ' ' + b
      claim = 'poissonSpec ' + t + ' = poissonFast ' + t + ' ∧ 0 ≤ poissonFast ' + t
      tactic = 'exact poissonCorrect ' + t + ' (by norm_num)'
      break
    }
    case 3: {
      const t = x + ' ' + y + ' ' + z
      claim =
        'bayesSpec ' +
        t +
        ' = bayesFast ' +
        t +
        ' ∧ 0 ≤ bayesFast ' +
        t +
        ' ∧ bayesFast ' +
        t +
        ' ≤ 1'
      tactic =
        'exact bayesCorrect ' +
        t +
        ' (by norm_num) (by norm_num) (by norm_num) (by norm_num) (by norm_num)'
      break
    }
    case 4: {
      const t = x + ' ' + y + ' ' + z
      claim = 'normalSpec ' + t + ' = normalFast ' + t + ' ∧ 0 < normalFast ' + t
      tactic = 'exact normalCorrect ' + t + ' (by norm_num)'
      break
    }
    case 5: {
      const t = x + ' ' + (b - 1)
      claim =
        'geomSpec ' + t + ' = geomFast ' + t + ' ∧ 0 ≤ geomFast ' + t + ' ∧ geomFast ' + t + ' ≤ 1'
      tactic = 'exact geomCorrect ' + t + ' (by norm_num) (by norm_num)'
      break
    }
    case 6: {
      const steps = q.steps!,
        result = evaluate(a, steps)
      defs = 'def stage0 : Event := ' + atom(a) + '\n'
      steps.forEach(({ op, value, weight }, j) => {
        const tail =
          op === 'flip'
            ? ''
            : repeated(op)
              ? String(value)
              : atom(value) + (op === 'blend' ? ' ' + atom(weight) : '')
        defs += 'def stage' + (j + 1) + ' : Event := Event.' + op + ' stage' + j + ' ' + tail + '\n'
      })
      defs += 'def output := stage' + steps.length + '\n\n'
      claim =
        '(output.spec = output.fast ∧ 0 ≤ output.fast ∧ output.fast ≤ 1) ∧\n    output.fast = (' +
        result.exact +
        ' : ℚ)'
      tactic = 'exact ⟨Event.sound output, by decide +kernel⟩'
    }
  }
  return (
    'import LeanMath.Engine\n\nopen LeanMath.Engine\nnamespace LeanMath.Generated\nset_option maxHeartbeats 1500000\nset_option maxRecDepth 4096\n\n' +
    defs +
    'theorem certificate :\n    ' +
    claim +
    ' := by\n  ' +
    tactic +
    '\n\n#print axioms certificate\nend LeanMath.Generated\n'
  )
}
