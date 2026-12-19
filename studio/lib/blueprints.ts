import { type ModelInput, starter, operations, repeated, compile, evaluate } from './algorithm.ts'
import {
  type Circuit,
  type Kind,
  make,
  analyze,
  arrange,
  structure,
  ordered,
  repeats,
  catalog,
} from './circuit.ts'
import { models, type Project, compute } from './models.ts'

export type Snapshot = { id: string; name: string; input: ModelInput }
export type Blueprint = Snapshot & {
  kind: 'Algorithm' | 'Theorem' | 'Template'
  topic: string
  note: string
  tex: string
  saved?: boolean
}

// Each row names a single node. Input references use stable local IDs, never source text.
type Row = [string, Kind, string, string?, number?]
function graph(
  id: string,
  name: string,
  kind: Blueprint['kind'],
  topic: string,
  note: string,
  tex: string,
  atoms: Record<string, [string, number]>,
  rows: Row[],
): Blueprint {
  const nodes = Object.entries(atoms).map(([key, [label, v]]) =>
    make(key, 'atom', 0, 0, [], label, v),
  )
  for (const [key, op, refs, label, n] of rows)
    nodes.push(make(key, op, 0, 0, refs.split(' '), label, n))
  nodes.push(make('result', 'result', 0, 0, [nodes.at(-1)!.id], name))
  return {
    id,
    name,
    kind,
    topic,
    note,
    tex,
    input: { model: 7, args: [], circuit: arrange(structure(nodes)) },
  }
}
function model(
  id: string,
  index: number,
  kind: Blueprint['kind'] = 'Algorithm',
  overrides: Partial<Pick<Blueprint, 'name' | 'note' | 'tex'>> = {},
): Blueprint {
  const m = models[index]
  return {
    id,
    name: m.name,
    kind,
    topic: m.type,
    note: m.note,
    tex: m.tex,
    ...overrides,
    input: {
      model: index,
      args: m.init.slice(),
      ...(index === 6 ? { steps: structuredClone(starter) } : {}),
    },
  }
}
const pair: Record<string, [string, number]> = { a: ['A · p', 0.6], b: ['B · q', 0.4] }
const trials: Record<string, [string, number]> = { p: ['Success · p', 0.3] }
const evidence: Record<string, [string, number]> = {
  p: ['Prior · p', 0.25],
  a: ['P(B | A) · a', 0.8],
  b: ['P(B | ¬A) · b', 0.2],
}
const independent = 'Assume independent events A and B.'
export const blueprints: Blueprint[] = [
  graph(
    'posterior',
    'Bayesian update',
    'Algorithm',
    'Inference',
    'Update a prior after observing B. The two likelihoods cover A and its complement. B must have positive probability.',
    'P(A\\mid B)=\\frac{pa}{pa+(1-p)b}',
    evidence,
    [['update', 'posterior', 'p a b', 'Posterior']],
  ),
  graph(
    'sequential',
    'Sequential Bayes',
    'Algorithm',
    'Inference',
    'Observe B then C. Assume B and C are conditionally independent given A and given its complement. Both updates need positive evidence.',
    'P(A\\mid B,C)=\\frac{pac}{pac+(1-p)bd}',
    { ...evidence, c: ['P(C | A) · c', 0.9], d: ['P(C | ¬A) · d', 0.3] },
    [
      ['first', 'posterior', 'p a b', 'After B'],
      ['second', 'posterior', 'first c d', 'After B and C'],
    ],
  ),
  graph(
    'false-discovery',
    'False discovery probability',
    'Algorithm',
    'Inference',
    'Given a positive test, find the probability the condition is absent. Use the population prevalence and a nonzero positive-test probability.',
    'P(\\neg A\\mid +)=\\frac{(1-p)b}{pa+(1-p)b}',
    {
      p: ['Prevalence · p', 0.01],
      a: ['Sensitivity · a', 0.95],
      b: ['False positive rate · b', 0.05],
    },
    [
      ['positive', 'posterior', 'p a b', 'Positive predictive value'],
      ['false', 'flip', 'positive', 'False discovery'],
    ],
  ),
  graph(
    'negative-test',
    'Negative predictive value',
    'Algorithm',
    'Inference',
    'Find the probability the condition is absent given a negative test. A negative test must be possible.',
    'P(\\neg A\\mid -)=\\frac{(1-p)b}{(1-p)b+p(1-a)}',
    { p: ['Prevalence · p', 0.1], a: ['Sensitivity · a', 0.95], b: ['Specificity · b', 0.9] },
    [
      ['absent', 'flip', 'p', 'Absent'],
      ['miss', 'flip', 'a', 'False negative rate'],
      ['npv', 'posterior', 'absent b miss', 'Negative predictive value'],
    ],
  ),
  graph(
    'total',
    'Law of total probability',
    'Theorem',
    'Inference',
    'Marginalize B over the exhaustive alternatives A and ¬A. Use conditional rates for each branch. No independence is required.',
    'P(B)=pa+(1-p)b',
    evidence,
    [['mix', 'blend', 'a b p', 'Evidence']],
  ),
  model('bayes', 3, 'Theorem'),
  graph(
    'mixture',
    'Three-component mixture',
    'Template',
    'Inference',
    'The first gate selects group A with probability u. Otherwise select B with conditional probability v, or C. Enter the outcome rate for each group.',
    'ua+(1-u)[vb+(1-v)c]',
    {
      a: ['Group A · a', 0.8],
      b: ['Group B · b', 0.5],
      c: ['Group C · c', 0.1],
      u: ['First gate · u', 0.4],
      v: ['Second gate · v', 0.7],
    },
    [
      ['inner', 'blend', 'b c v', 'B or C'],
      ['outer', 'blend', 'a inner u', 'All groups'],
    ],
  ),
  graph(
    'markov',
    'Two-state Markov chain',
    'Template',
    'Stochastic processes',
    'Propagate the initial probability of state 1 for two steps. Transition rates stay constant and depend only on the current state.',
    'T(T(p)),\\quad T(x)=ax+b(1-x)',
    { p: ['Initial state 1 · p', 0.2], a: ['Stay in 1 · a', 0.85], b: ['Move 0 → 1 · b', 0.3] },
    [
      ['step1', 'blend', 'a b p', 'State 1 after one step'],
      ['step2', 'blend', 'a b step1', 'State 1 after two steps'],
    ],
  ),
  graph(
    'majority',
    'Two out of three',
    'Algorithm',
    'Reliability',
    'Condition on the first vote. A yes needs at least one more yes. A no needs both remaining votes. Votes are mutually independent with common probability p.',
    '3p^2(1-p)+p^3',
    { p: ['Yes vote · p', 0.7] },
    [
      ['one', 'either', 'p p', 'At least one more'],
      ['two', 'both', 'p p', 'Both remaining'],
      ['vote', 'blend', 'one two p', 'Majority'],
    ],
  ),
  graph(
    'standby',
    'Standby redundancy',
    'Algorithm',
    'Reliability',
    'A backup is attempted only after primary failure. Assume independent primary, switch and backup availability. Recovery needs both switch and backup.',
    'p+(1-p)sb',
    { p: ['Primary · p', 0.9], s: ['Switch · s', 0.98], b: ['Backup · b', 0.8] },
    [
      ['fail', 'flip', 'p', 'Primary failure'],
      ['path', 'both', 's b', 'Recovery rate'],
      ['ok', 'either', 'p path', 'Available'],
    ],
  ),
  graph(
    'parallel-series',
    'Parallel paths in series',
    'Template',
    'Reliability',
    'Both stages must work. Within each stage at least one unit must work. Assume all units are independent and identical within each stage.',
    '[1-(1-a)^m][1-(1-b)^n]',
    { a: ['Stage A unit · a', 0.8], b: ['Stage B unit · b', 0.7] },
    [
      ['left', 'anyOf', 'a', 'Stage A units · m', 2],
      ['right', 'anyOf', 'b', 'Stage B units · n', 3],
      ['ok', 'both', 'left right', 'Both stages'],
    ],
  ),
  graph(
    'series-parallel',
    'Series chains in parallel',
    'Template',
    'Reliability',
    'Each chain requires every component. At least one chain must work. All components across all chains are independent with common reliability p.',
    '1-(1-p^m)^n',
    { p: ['Unit reliability · p', 0.9] },
    [
      ['chain', 'every', 'p', 'Units per chain · m', 4],
      ['system', 'anyOf', 'chain', 'Chains · n', 3],
    ],
  ),
  graph(
    'all',
    'All successes',
    'Template',
    'Trials',
    'Require every trial to succeed. Trials are independent with constant success probability.',
    'p^n',
    trials,
    [['run', 'every', 'p', 'Trials · n', 4]],
  ),
  graph(
    'at-least',
    'At least one success',
    'Algorithm',
    'Trials',
    'Find the probability of success by trial n using the complement of all failures. Trials are independent and identically distributed.',
    '1-(1-p)^n',
    trials,
    [['some', 'anyOf', 'p', 'Trials · n', 5]],
  ),
  graph(
    'wait',
    'Geometric survival',
    'Theorem',
    'Trials',
    'The first success occurs after n trials exactly when the first n trials all fail. Assume independent trials with a common success rate.',
    'P(T>n)=(1-p)^n',
    trials,
    [
      ['miss', 'flip', 'p', 'Failure'],
      ['late', 'every', 'miss', 'Trials · n', 5],
    ],
  ),
  graph(
    'first-window',
    'First success in a window',
    'Algorithm',
    'Trials',
    'Miss the first m trials, then succeed at least once during the next n. All trials are independent with common success probability.',
    'P(m<T\\le m+n)=(1-p)^m[1-(1-p)^n]',
    trials,
    [
      ['miss', 'flip', 'p', 'Failure'],
      ['early', 'every', 'miss', 'Skipped trials · m', 2],
      ['late', 'anyOf', 'p', 'Window length · n', 3],
      ['inside', 'both', 'early late', 'Inside window'],
    ],
  ),
  graph(
    'complement',
    'Complement rule',
    'Theorem',
    'Event algebra',
    'The event and its complement partition the sample space.',
    'P(A^c)=1-p',
    { a: pair.a },
    [['other', 'flip', 'a', 'Not A']],
  ),
  graph(
    'intersection',
    'Independent product rule',
    'Theorem',
    'Event algebra',
    independent + ' Find the chance that both occur.',
    'P(A\\cap B)=pq',
    pair,
    [['joint', 'both', 'a b', 'Both']],
  ),
  graph(
    'union',
    'Independent union',
    'Theorem',
    'Event algebra',
    independent + ' Include simultaneous occurrences only once.',
    'P(A\\cup B)=p+q-pq',
    pair,
    [['union', 'either', 'a b', 'At least one']],
  ),
  graph(
    'neither',
    'De Morgan · neither event',
    'Theorem',
    'Event algebra',
    independent +
      ' The complement of the union is the intersection of complements. Independence is needed for the product.',
    'P((A\\cup B)^c)=(1-p)(1-q)',
    pair,
    [
      ['any', 'either', 'a b', 'Union'],
      ['none', 'flip', 'any', 'Neither'],
    ],
  ),
  graph(
    'xor',
    'Exactly one of two',
    'Algorithm',
    'Event algebra',
    independent + ' Split on A and choose the opposite outcome of B.',
    'p(1-q)+(1-p)q',
    pair,
    [
      ['other', 'flip', 'b', 'Not B'],
      ['exactly', 'blend', 'other b a', 'Exclusive or'],
    ],
  ),
  graph(
    'agreement',
    'Agreement probability',
    'Template',
    'Event algebra',
    independent + ' Count both yes and both no as agreement.',
    'pq+(1-p)(1-q)',
    pair,
    [
      ['other', 'flip', 'b', 'Not B'],
      ['same', 'blend', 'b other a', 'Agreement'],
    ],
  ),
  graph(
    'joint',
    'Joint probability chain',
    'Template',
    'Inference',
    'Multiply P(A) by the conditional rate P(B | A). The product node multiplies the two rates. No independence between A and B is assumed.',
    'P(A\\cap B)=P(A)P(B\\mid A)',
    { p: ['P(A) · p', 0.4], a: ['P(B | A) · a', 0.7] },
    [['ab', 'both', 'p a', 'Joint rate']],
  ),
  model('binomial', 1),
  model('poisson', 2),
  model('geometric', 5),
  model('normal', 4),
  model('bivariate', 0),
  model('bin-total', 1, 'Theorem', {
    name: 'Binomial normalization',
    note: 'Sum the masses for every success count from 0 to n. The preview shows the selected mass k. The Lean certificate also proves the full sum equals one.',
    tex: '\\sum_{i=0}^n\\binom ni p^i(1-p)^{n-i}=1',
  }),
  model('pipeline', 6, 'Template'),
]

export const laws: Record<string, string> = {
  complement: 'complement',
  intersection: 'intersection',
  union: 'union',
  neither: 'neither',
  total: 'total',
  posterior: 'posterior',
  wait: 'wait',
  'at-least': 'atLeast',
  'first-window': 'firstWindow',
  majority: 'majority',
  markov: 'markov',
  xor: 'exclusive',
  agreement: 'agreement',
  'parallel-series': 'parallelSeries',
  'series-parallel': 'seriesParallel',
}

export const theorems = [
  ['jointCorrect'],
  ['binCorrect', 'binBounds', 'binTotal'],
  ['poissonCorrect'],
  ['bayesCorrect'],
  ['normalCorrect'],
  ['geomCorrect'],
  ['Event.sound'],
  ['Event.sound'],
]
export function proofScope(m: number) {
  if (m >= 6)
    return 'Lean checks the exact result, bounds and agreement of both evaluation plans on the active computation. Modeling assumptions such as independence remain yours to justify.'
  if (m === 1)
    return 'Lean checks formula equivalence, bounds on the selected mass and normalization over all counts.'
  return (
    'Lean checks formula equivalence and ' +
    ([0, 4].includes(m)
      ? 'strict positivity of the density.'
      : m === 2
        ? 'nonnegativity of the mass.'
        : 'probability bounds.') +
    ' Floating-point rounding is outside the proof.'
  )
}
export function collection(saved: Snapshot[] = []): Blueprint[] {
  return [
    ...saved.map((s): Blueprint => ({
      ...s,
      saved: true,
      kind: 'Template',
      topic: 'Personal',
      note:
        'Independent snapshot of a ' +
        models[s.input.model].name.toLowerCase() +
        ' project. Check the model assumptions before reuse.',
      tex: models[s.input.model].tex,
    })),
    ...blueprints,
  ]
}
export function snapshot(p: Project): Snapshot {
  const { model, args, steps, circuit } = p
  const input = structuredClone({
    model,
    args,
    ...(steps ? { steps } : {}),
    ...(circuit ? { circuit } : {}),
  })
  preview(input)
  return { id: 'saved-' + crypto.randomUUID(), name: p.name, input }
}
export function instance(b: Blueprint, input: ModelInput, name: string): Project {
  preview(input)
  if (!name.trim() || name.length > 88) throw Error('Choose a project name of up to 88 characters.')
  return {
    ...structuredClone(input),
    id: crypto.randomUUID(),
    name: name.trim(),
    tasks: [],
    notes: 'Blueprint · ' + b.name + '\n' + b.note,
    changed: Date.now(),
    checked: false,
  }
}
export function preview(q: ModelInput) {
  const source = compile(q)
  const value = compute(q.model, q.args, q.steps, q.circuit)
  if (value === null) throw Error('No finite preview for these parameters.')
  const graph = q.circuit ? analyze(q.circuit) : undefined
  const exact = graph?.result?.exact ?? (q.steps ? evaluate(q.args[0], q.steps).exact : undefined)
  return { value, exact, source, obligations: (source.match(/^#print axioms /gm) ?? []).length }
}
// Numeric controls are bound to a new copy. The original recipe remains immutable.
export function parameters(q: ModelInput) {
  const fields: { label: string; value: number; put: (input: ModelInput, n: number) => void }[] = []
  q.args.forEach((value, i) =>
    fields.push({ label: models[q.model].params[i], value, put: (v, n) => (v.args[i] = n) }),
  )
  q.circuit?.forEach((b, i) => {
    if (b.op === 'atom' || repeats(b.op))
      fields.push({
        label: b.label || catalog[b.op].title + ' ' + (i + 1),
        value: b.value,
        put: (v, n) => (v.circuit![i].value = n),
      })
  })
  q.steps?.forEach((s, i) => {
    const label = i + 1 + ' · ' + operations[s.op]
    if (s.op !== 'flip')
      fields.push({
        label: label + (repeated(s.op) ? ' · n' : ''),
        value: s.value,
        put: (v, n) => (v.steps![i].value = n),
      })
    if (s.op === 'blend')
      fields.push({
        label: label + ' weight',
        value: s.weight,
        put: (v, n) => (v.steps![i].weight = n),
      })
  })
  return fields
}
export function configure(q: ModelInput, values: string[]) {
  const input = structuredClone(q),
    fields = parameters(q)
  if (fields.length !== values.length) throw Error('Missing parameters.')
  fields.forEach((f, i) => {
    const s = values[i].trim()
    if (!s || !Number.isFinite(Number(s))) throw Error('Enter a number for ' + f.label + '.')
    f.put(input, Number(s))
  })
  return { input, ...preview(input) }
}
// Import one dependency tree. Preserve the existing output block and any unrelated drafts.
// An optional binding can feed the current output into a chosen atom of the new branch.
export function insert(graph: Circuit, template: Circuit, replace: boolean, bind = '') {
  const a = analyze(template)
  if (!a.result) throw Error(a.error)
  const out = graph.find((n) => n.op === 'result')!
  const nodes = arrange(template.filter((n) => a.live.has(n.id)))
  if (bind && (!out.inputs[0] || !nodes.some((n) => n.id === bind && n.op === 'atom')))
    throw Error('Choose a connected input.')
  const ids = new Map(nodes.map((n) => [n.id, n.id === bind ? out.inputs[0] : crypto.randomUUID()]))
  const target = ids.get(nodes.find((n) => n.op === 'result')!.inputs[0])!
  const dy = Math.max(...graph.map((n) => n.y)) + 280 - Math.min(...nodes.map((n) => n.y))
  const branch = nodes
    .filter((n) => n.op !== 'result' && n.id !== bind)
    .map((n) => ({
      ...n,
      id: ids.get(n.id)!,
      inputs: n.inputs.map((i) => ids.get(i)!),
      y: n.y + dy,
    }))
  const connect = replace || !out.inputs[0]
  const next = structure([
    ...graph.map((n) => (n === out && connect ? { ...n, inputs: [target] } : n)),
    ...branch,
  ])
  ordered(next)
  return { graph: graph.length === 1 ? arrange(next) : next, target, connect }
}
