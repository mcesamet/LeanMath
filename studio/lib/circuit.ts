// Numeric helpers are shared with linear event pipelines.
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

export { frac, flip, ratio, bound, mul, add, power }

export const catalog = {
  atom: { title: 'Probability', ports: [], hint: 'A probability from zero to one.' },
  flip: {
    title: 'Complement',
    ports: ['Event'],
    hint: 'The probability that the event does not happen.',
  },
  both: {
    title: 'Intersection',
    ports: ['First', 'Second'],
    hint: 'Both events occur. Assumes independent draws.',
  },
  either: {
    title: 'Union',
    ports: ['First', 'Second'],
    hint: 'At least one event occurs. Assumes independent draws.',
  },
  blend: {
    title: 'Mixture',
    ports: ['First', 'Second', 'Weight'],
    hint: 'Weight × first + (1 − weight) × second.',
  },
  every: { title: 'All succeed', ports: ['Success'], hint: 'All n independent trials succeed.' },
  anyOf: {
    title: 'Any success',
    ports: ['Success'],
    hint: 'One or more of n independent trials succeed.',
  },
  posterior: {
    title: 'Bayes update',
    ports: ['Prior', 'If true', 'If false'],
    hint: 'Condition on an observation using the two conditional likelihoods. Evidence must be positive.',
  },
  result: {
    title: 'Result',
    ports: ['Probability'],
    hint: 'The value and probability bounds to certify.',
  },
} as const
export type Kind = keyof typeof catalog
export type Block = {
  id: string
  op: Kind
  inputs: string[]
  x: number
  y: number
  label: string
  value: number
}
export type Circuit = Block[]
export const repeats = (op: Kind) => op === 'every' || op === 'anyOf'
export const make = (
  id: string,
  op: Kind,
  x: number,
  y: number,
  inputs?: string[],
  label = '',
  value = op === 'atom' ? 0.5 : repeats(op) ? 3 : 0,
): Block => ({ id, op, inputs: inputs ?? catalog[op].ports.map(() => ''), x, y, label, value })
export const bayesGraph = (p = 0.25, a = 0.8, b = 0.2): Circuit => [
  make('prior', 'atom', 0, 0, [], 'Prior · P(A)', p),
  make('positive', 'atom', 0, 155, [], 'Likelihood · P(B | A)', a),
  make('negative', 'atom', 0, 310, [], 'Likelihood · P(B | ¬A)', b),
  make('update', 'posterior', 300, 120, ['prior', 'positive', 'negative']),
  make('result', 'result', 600, 143, ['update'], 'Posterior'),
]
export function preset(key: string): Circuit {
  if (key === 'blank') return [make('result', 'result', 420, 140, [''])]
  if (key === 'reliability')
    return [
      make('s', 'atom', 0, 110, [], 'Single trial', 0.5),
      make('r', 'anyOf', 270, 10, ['s']),
      make('backup', 'atom', 270, 210, [], 'Independent gate', 0.5),
      make('gate', 'both', 530, 90, ['r', 'backup']),
      make('out', 'result', 805, 104, ['gate']),
    ]
  if (key === 'mixture')
    return [
      make('left', 'atom', 0, 0, [], 'Group A', 0.7),
      make('right', 'atom', 0, 165, [], 'Group B', 0.3),
      make('w', 'atom', 0, 330, [], 'Weight', 0.4),
      make('mix', 'blend', 310, 128, ['left', 'right', 'w']),
      make('out', 'result', 620, 158, ['mix']),
    ]
  return bayesGraph()
}
const idPattern = /^[a-zA-Z0-9_-]{1,64}$/
export function structure(raw: unknown): Circuit {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 40) throw Error('Use 1–40 nodes.')
  const ids = new Set<string>()
  const blocks: Circuit = raw.map((b) => {
    if (!b || typeof b.id !== 'string' || !idPattern.test(b.id) || ids.has(b.id))
      throw Error('Each node needs a unique identifier.')
    ids.add(b.id)
    if (typeof b.op !== 'string' || !Object.hasOwn(catalog, b.op)) throw Error('Unknown node type.')
    const op = b.op as Kind
    if (
      !Array.isArray(b.inputs) ||
      b.inputs.length !== catalog[op].ports.length ||
      b.inputs.some((i: unknown) => typeof i !== 'string' || (i !== '' && !idPattern.test(i)))
    )
      throw Error('Invalid ports.')
    if (
      !Number.isFinite(b.value) ||
      typeof b.label !== 'string' ||
      b.label.length > 48 ||
      ![b.x, b.y].every((n) => Number.isFinite(n) && Math.abs(n) <= 50000)
    )
      throw Error('Invalid value, label or position.')
    return make(b.id, op, b.x, b.y, b.inputs.slice(), b.label, b.value)
  })
  if (blocks.filter((b) => b.op === 'result').length !== 1)
    throw Error('The graph needs exactly one result.')
  const out = blocks.find((b) => b.op === 'result')!
  if (blocks.some((b) => b.inputs.some((i) => i && (!ids.has(i) || i === out.id))))
    throw Error('A wire has an invalid source.')
  return blocks
}
export function ordered(blocks: Circuit) {
  const byId = new Map(blocks.map((b) => [b.id, b]))
  const order: Circuit = [],
    seen = new Set(),
    stack = new Set()
  function visit(b: Block) {
    if (seen.has(b.id)) return
    if (stack.has(b.id)) throw Error('A loop is not allowed. Choose another source.')
    stack.add(b.id)
    b.inputs.forEach((i) => {
      if (i) visit(byId.get(i)!)
    })
    stack.delete(b.id)
    seen.add(b.id)
    order.push(b)
  }
  const out = blocks.find((b) => b.op === 'result')!
  visit(out)
  const live = new Set(order.map((b) => b.id))
  blocks.forEach(visit)
  return { live, order }
}
export function wire(blocks: Circuit, from: string, to: string, slot: number) {
  const target = blocks.find((b) => b.id === to)
  if (!target || !Number.isInteger(slot) || slot < 0 || slot >= target.inputs.length)
    throw Error('Select an input port.')
  const next = blocks.map((b) =>
    b.id === to ? { ...b, inputs: b.inputs.map((s, i) => (i === slot ? from : s)) } : b,
  )
  ordered(structure(next))
  return next
}
export function arrange(blocks: Circuit) {
  const { order } = ordered(blocks)
  const level = new Map<string, number>()
  for (const b of order)
    level.set(b.id, Math.max(0, ...b.inputs.filter(Boolean).map((i) => level.get(i)! + 1)))
  const cols = new Map<number, Circuit>()
  for (const b of order) {
    const l = level.get(b.id)!
    cols.set(l, [...(cols.get(l) ?? []), b])
  }
  const height = (b: Block) => (b.op === 'atom' ? 160 : Math.max(176, 146 + b.inputs.length * 34))
  return blocks.map((b) => {
    const l = level.get(b.id)!,
      col = cols.get(l)!,
      i = col.indexOf(b)
    const size = (list: Circuit) => list.reduce((s, n) => s + height(n), 0)
    return { ...b, x: l * 300, y: 220 + size(col.slice(0, i)) - size(col) / 2 }
  })
}

type Value = { exact: string; num: number; ref: number; fraction: F; evidence?: string }
export function analyze(raw: Circuit) {
  const blocks = structure(raw)
  const { live, order } = ordered(blocks)
  const values = new Map<string, Value>(),
    issues = new Map<string, string>()
  const aliases = new Map<string, string>(),
    seen = new Map<string, string>()
  const costs = new Map<string, number>()
  let base = 0,
    fast = 0
  const out = blocks.find((b) => b.op === 'result')!
  for (const b of order) {
    const { op, value } = b
    try {
      const inputs = b.inputs.map((i, j) => {
        if (!i) throw Error('Connect ' + catalog[op].ports[j] + '.')
        if (!values.has(i)) throw Error('Check the upstream node.')
        return values.get(i)!
      })
      const deps = b.inputs.map((i) => aliases.get(i) ?? i)
      const key = JSON.stringify([op, op === 'atom' || repeats(op) ? value : 0, deps])
      const old = seen.get(key)
      if (old && live.has(b.id)) {
        aliases.set(b.id, old)
        values.set(b.id, values.get(old)!)
        base += costs.get(old)!
        continue
      }
      const [x, y, w] = inputs.map((v) => v.fraction),
        [a, c, d] = inputs.map((v) => v.ref)
      let f: F,
        ref: number,
        evidence: string | undefined,
        naive = 0,
        cost = 0
      switch (op) {
        case 'atom':
          if (value < 0 || value > 1) throw Error('Probability must be in [0, 1].')
          f = frac(value)
          ref = value
          break
        case 'flip':
          f = flip(x)
          ref = 1 - a
          naive = cost = 1
          break
        case 'both':
          f = mul(x, y)
          ref = a * c
          naive = cost = 1
          break
        case 'either':
          f = add(x, mul(flip(x), y))
          ref = a + c - a * c
          naive = cost = 3
          break
        case 'blend':
          f = add(y, mul(w, add(x, [-y[0], y[1]])))
          ref = d * a + (1 - d) * c
          naive = 4
          cost = 3
          break
        case 'posterior': {
          const joint = mul(x, y),
            den = add(w, mul(x, add(y, [-w[0], w[1]])))
          if (!den[0]) throw Error('Evidence is zero. Conditioning is undefined.')
          evidence = ratio(den)
          f = mul(joint, [den[1], den[0]])
          ref = (a * c) / (a * c + (1 - a) * d)
          naive = 6
          cost = 5
          break
        }
        case 'every':
        case 'anyOf': {
          if (!Number.isInteger(value) || value < 1 || value > 64)
            throw Error('Trials must be an integer from 1 to 64.')
          const any = op === 'anyOf',
            bits = value.toString(2)
          f = any ? flip(power(flip(x), value)) : power(x, value)
          ref = any ? 1 - (1 - a) ** value : a ** value
          naive = value + (any ? 2 : 0)
          cost = bits.length - 1 + bits.split('1').length - 2 + (any ? 2 : 0)
          break
        }
        case 'result':
          f = x
          ref = a
          break
      }
      bound(f)
      values.set(b.id, {
        fraction: f,
        exact: ratio(f),
        num: Number(f[0]) / Number(f[1]),
        ref,
        evidence,
      })
      if (live.has(b.id)) {
        base += naive
        costs.set(b.id, naive)
        seen.set(key, b.id)
        fast += cost
      }
    } catch (err) {
      issues.set(b.id, (err as Error).message)
    }
  }
  const result = values.get(out.id)
  const error = order.find((b) => live.has(b.id) && issues.has(b.id))
  return {
    result,
    values,
    issues,
    order,
    live,
    aliases,
    base,
    fast,
    error: error ? (error.label || catalog[error.op].title) + ': ' + issues.get(error.id) : '',
  }
}
// Normalize by dependency order. Layout, unused nodes and user strings never enter the proof.
export function canonical(raw: Circuit) {
  const a = analyze(raw)
  if (!a.result) throw Error(a.error)
  const index = new Map<string, string>()
  return a.order
    .filter((n) => a.live.has(n.id))
    .map((b, k) => {
      const id = 'g' + k
      index.set(b.id, id)
      return make(
        id,
        b.op,
        0,
        0,
        b.inputs.map((i) => index.get(i)!),
        '',
        b.op === 'atom' || repeats(b.op) ? b.value : 0,
      )
    })
}
// Each generated obligation has its own kernel-checked equality and axiom report.
export function obligation(name: string, exact: string) {
  return [
    'theorem check_' + name + ' :',
    '    (' + name + '.spec = ' + name + '.fast ∧ 0 ≤ ' + name + '.fast ∧ ' + name + '.fast ≤ 1) ∧',
    '    ' + name + '.fast = (' + exact + ' : ℚ) := by',
    '  exact ⟨Event.sound ' + name + ', by decide +kernel⟩',
    '#print axioms check_' + name,
  ].join('\n')
}
export function lower(raw: Circuit) {
  const graph = canonical(raw)
  const a = analyze(graph)
  const defs: string[] = []
  for (const b of graph) {
    const name = b.op === 'result' ? 'output' : b.id
    let rhs = ''
    if (b.op === 'result') rhs = b.inputs[0]
    else if (b.op === 'atom')
      rhs = 'Event.atom (' + ratio(frac(b.value)) + ' : ℚ) (by norm_num) (by norm_num)'
    else
      rhs =
        'Event.' +
        b.op +
        ' ' +
        b.inputs.join(' ') +
        (repeats(b.op) ? ' ' + b.value : b.op === 'posterior' ? ' (by decide +kernel)' : '')
    const alias = a.aliases.get(b.id)
    defs.push('def ' + name + ' : Event := ' + (alias ?? rhs))
    if (b.op !== 'result') defs.push(obligation(name, a.values.get(b.id)!.exact))
  }
  return { defs: defs.join('\n') + '\n\n', exact: a.result!.exact }
}
