import { auditReports, compile, evaluate, rewrites, operations } from './algorithm.ts'
import { analyze, catalog, repeats, type Kind } from './circuit.ts'
import { models, type Project } from './models.ts'
import type { EngineRecord } from './records'
export const rules: Record<Kind, string> = {
  atom: '0 ≤ p ≤ 1',
  flip: '1 − x',
  both: 'x · y',
  either: 'x + y − xy = x + (1 − x)y',
  blend: 'wx + (1 − w)y = y + w(x − y)',
  every: '∏ x = xⁿ',
  anyOf: '1 − (1 − x)ⁿ',
  posterior: 'pa / (pa + (1 − p)b) = pa / (b + p(a − b))',
  result: 'spec = fast  ∧  0 ≤ fast ≤ 1',
}
export type Verdict =
  | 'Verified'
  | 'Invalid'
  | 'Blocked'
  | 'Failed'
  | 'Unused'
  | 'Checking'
  | 'Queued'
  | 'Ready'
  | 'Cancelled'
  | 'Unproven'
  | 'Stale'
export type Entry = {
  id: string
  name: string
  kind: string
  symbol: string
  theorem: string
  formula: string
  note: string
  value?: string
  deps: string[]
  inputs: string[]
  problem?: string
  alias?: string
  inactive?: boolean
  line?: number
  code?: string
  state: Verdict
  axioms?: string[]
  evidence?: string
}
export function review(p: Project, record?: EngineRecord, stale = false) {
  const nodes: Entry[] = []
  let source = '',
    error = ''
  try {
    source = compile(p)
  } catch (e) {
    error = (e as Error).message
  }
  const run =
    source && record?.current && (!record.source || record.source === source) ? record : undefined
  const report = run?.source ? auditReports(run.source, run.log ?? '') : undefined
  const certified = Boolean(run?.status === 'verified' && report?.ok)
  const lines = source.split('\n')
  const diagnostics: { message: string; node?: string; line?: number; column?: number }[] = []
  if (p.model === 7 && p.circuit) {
    const a = analyze(p.circuit)
    const byId = new Map(p.circuit.map((n) => [n.id, n]))
    for (const [i, b] of a.order.entries()) {
      const inactive = !a.live.has(b.id),
        symbol = inactive ? '' : b.op === 'result' ? 'output' : 'g' + i
      const v = a.values.get(b.id),
        alias = a.aliases.get(b.id)
      const inputs = catalog[b.op].ports.map(
        (port, k) => port + ' = ' + (a.values.get(b.inputs[k])?.exact ?? 'missing'),
      )
      if (repeats(b.op)) inputs.push('Trials = ' + b.value)
      if (b.op === 'atom') inputs.push('p = ' + b.value)
      nodes.push({
        id: b.id,
        name: b.label || catalog[b.op].title,
        kind: catalog[b.op].title,
        symbol,
        theorem: inactive ? '' : symbol === 'output' ? 'certificate' : 'check_' + symbol,
        formula: rules[b.op],
        note: catalog[b.op].hint,
        value: v?.exact,
        evidence: v?.evidence,
        inputs,
        deps: b.inputs.filter(Boolean),
        problem: a.issues.get(b.id),
        alias: alias ? byId.get(alias)?.label || alias : undefined,
        inactive,
        state: 'Ready',
      })
    }
  } else if (p.model === 6) {
    const steps = p.steps ?? [],
      t = evaluate(p.args[0], steps)
    for (const [i, v] of t.trace.entries()) {
      const s = steps[i - 1],
        op = s?.op ?? 'atom',
        symbol = 'stage' + i
      const inputs = i ? ['Previous = ' + t.trace[i - 1].value] : ['p = ' + p.args[0]]
      if (s && op !== 'flip') inputs.push((repeats(op) ? 'Trials' : 'Second') + ' = ' + s.value)
      if (s && op === 'blend') inputs.push('Weight = ' + s.weight)
      nodes.push({
        id: symbol,
        name: s ? operations[s.op] : v.name,
        kind: 'Stage ' + i,
        symbol,
        theorem: 'check_' + symbol,
        formula: rules[op],
        note: catalog[op].hint,
        value: v.value,
        inputs,
        deps: i ? ['stage' + (i - 1)] : [],
        state: 'Ready',
      })
    }
    nodes.push({
      id: 'output',
      name: 'Result',
      kind: 'Output',
      symbol: 'output',
      theorem: 'certificate',
      formula: rules.result,
      note: catalog.result.hint,
      value: t.exact,
      inputs: ['Final stage = ' + t.exact],
      deps: ['stage' + steps.length],
      state: 'Ready',
    })
  } else {
    const m = models[p.model],
      r = rewrites[p.model]
    nodes.push({
      id: 'certificate',
      name: m.name,
      kind: m.type,
      symbol: '',
      theorem: 'certificate',
      formula: r[1] + ' = ' + r[2],
      note: r[3],
      inputs: m.params.map((k, i) => k + ' = ' + p.args[i]),
      deps: [],
      state: 'Ready',
    })
  }
  const owners = new Map<number, string>()
  for (const n of nodes) {
    if (!n.theorem) continue
    const start = lines.findIndex((l) => l === 'theorem ' + n.theorem + ' :'),
      end = lines.indexOf('#print axioms ' + n.theorem)
    const def = n.symbol ? lines.findIndex((l) => l.startsWith('def ' + n.symbol + ' ')) : -1
    if (start >= 0 && end >= start) {
      n.line = start + 1
      n.code = [...(def >= 0 ? [lines[def]] : []), ...lines.slice(start, end + 1)].join('\n')
      if (def >= 0) owners.set(def + 1, n.id)
      for (let i = start; i <= end; i++) owners.set(i + 1, n.id)
    }
  }
  for (const m of (run?.log ?? '').matchAll(
    /(?:^|\n)[^\n]*?Proof\.lean:(\d+):(\d+):\s*error[^\n]*([\s\S]*?)(?=\n(?:[^\n]*Proof\.lean:\d+:|['"]LeanMath\.)|$)/g,
  )) {
    const line = Number(m[1])
    diagnostics.push({
      node: owners.get(line),
      line,
      column: Number(m[2]),
      message: m[0].trim().slice(0, 1500),
    })
  }
  if (run?.status === 'failed' && !diagnostics.length)
    diagnostics.push({
      message: run.log || 'The worker stopped before completing this certificate.',
    })
  for (const n of nodes) {
    const problem = n.problem
    if (problem && !n.inactive) diagnostics.push({ node: n.id, message: problem })
    n.state = n.inactive
      ? 'Unused'
      : problem
        ? problem.includes('upstream')
          ? 'Blocked'
          : 'Invalid'
        : !source
          ? 'Blocked'
          : certified
            ? 'Verified'
            : run?.status === 'queued'
              ? 'Queued'
              : run?.status === 'running'
                ? 'Checking'
                : run?.status === 'cancelled'
                  ? 'Cancelled'
                  : run?.status === 'failed'
                    ? diagnostics.some((d) => d.node === n.id)
                      ? 'Failed'
                      : 'Unproven'
                    : stale
                      ? 'Stale'
                      : 'Ready'
    if (n.state === 'Verified') n.axioms = report?.reports[n.theorem]
  }
  const live = nodes.filter((n) => !n.inactive)
  return {
    nodes,
    source,
    certified,
    diagnostics,
    error,
    checked: live.filter((n) => n.state === 'Verified').length,
    total: live.length,
    unused: nodes.length - live.length,
  }
}
