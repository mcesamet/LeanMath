'use client'
import { useMemo, useState, useRef, useEffect } from 'react'
import {
  CheckCircle2,
  Circle,
  AlertCircle,
  ArrowUpRight,
  Clock3,
  MinusCircle,
  Download,
  ChevronRight,
  Workflow,
  List,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Code2,
  FileDown,
} from 'lucide-react'
import { review, type Entry, type Verdict } from '../lib/verification'
import type { Project } from '../lib/models'
import type { EngineRecord } from '../lib/records'
import { Brain } from './Brain'
import './verification.css'
export const mark = (s: Verdict) =>
  s === 'Verified'
    ? CheckCircle2
    : ['Invalid', 'Blocked', 'Failed'].includes(s)
      ? AlertCircle
      : s === 'Unused'
        ? MinusCircle
        : ['Checking', 'Queued'].includes(s)
          ? Clock3
          : Circle
function Status({ state }: { state: Verdict }) {
  const Icon = mark(state)
  return (
    <span className={'vstate v' + state}>
      <Icon />
      {state}
    </span>
  )
}
function Diagram({
  nodes,
  chosen,
  choose,
}: {
  nodes: Entry[]
  chosen: string
  choose: (id: string) => void
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const at = new Map<string, { col: number; row: number }>(),
    level: number[] = []
  for (const n of nodes) {
    const col = Math.max(0, ...n.deps.map((d) => (at.get(d)?.col ?? 0) + 1))
    at.set(n.id, { col, row: level[col] ?? 0 })
    level[col] = (level[col] ?? 0) + 1
  }
  const h = Math.max(260, Math.max(...level) * 96 + 28),
    w = level.length * 178 + 8
  const point = (key: string) => {
    const { col, row } = at.get(key)!
    return { x: 20 + 178 * col, y: h / 2 + (row - (level[col] - 1) / 2) * 96 - 32 }
  }
  useEffect(() => {
    const panel = viewport.current,
      el = panel?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    if (panel && el)
      panel.scrollTo({
        left: el.offsetLeft + (el.offsetWidth - panel.clientWidth) / 2,
        top: el.offsetTop + (el.offsetHeight - panel.clientHeight) / 2,
      })
  }, [chosen])
  return (
    <div className="vmap" ref={viewport}>
      <div style={{ width: w, height: h, position: 'relative', margin: 'auto' }}>
        <svg width={w} height={h} aria-hidden>
          {nodes.flatMap((n) =>
            n.deps.map((d, i) => {
              const a = point(d),
                b = point(n.id),
                y = b.y + 32 + (i - (n.deps.length - 1) / 2) * 13
              return (
                <path
                  key={n.id + '_' + i}
                  d={
                    'M' +
                    (a.x + 146) +
                    ' ' +
                    (a.y + 32) +
                    ' C' +
                    (a.x + 170) +
                    ' ' +
                    (a.y + 32) +
                    ' ' +
                    (b.x - 25) +
                    ' ' +
                    y +
                    ' ' +
                    b.x +
                    ' ' +
                    y
                  }
                  stroke={chosen === n.id || chosen === d ? 'var(--ink)' : 'var(--edge)'}
                  strokeWidth={chosen === n.id ? 2 : 1.4}
                  fill="none"
                  strokeDasharray={n.inactive ? '4 4' : ''}
                />
              )
            }),
          )}
        </svg>
        {nodes.map((n) => {
          const pos = point(n.id)
          return (
            <button
              key={n.id}
              aria-label={'Inspect ' + n.name + ' · ' + n.state}
              aria-pressed={chosen === n.id}
              className={'proofNode v' + n.state}
              title={n.problem || n.name}
              style={{ left: pos.x, top: pos.y }}
              onClick={() => choose(n.id)}
            >
              <strong>{n.name}</strong>
              <span>
                <Status state={n.state} />
                <code>{n.value}</code>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
function exportText(filename: string, content: string) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([content], { type: 'text/plain' }))
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
type Props = {
  p: Project
  latest?: EngineRecord
  stale: boolean
  edit: (id?: string) => void
  focus?: string
  offline?: boolean
}
export function Verifier({ p, latest, stale, edit, focus, offline }: Props) {
  const t = useMemo(() => review(p, latest, stale), [p, latest, stale])
  const { nodes, diagnostics } = t
  const [id, select] = useState(
    focus ||
      diagnostics[0]?.node ||
      nodes.find((n) => n.theorem === 'certificate')?.id ||
      nodes[0].id,
  )
  const [tab, view] = useState('Proof'),
    [listMode, list] = useState(p.model !== 7),
    [query, search] = useState(''),
    [problems, filter] = useState(false)
  const n = nodes.find((row) => row.id === id) ?? nodes[0],
    index = nodes.indexOf(n)
  function choose(next: string) {
    select(next)
    if (tab === 'Diagnostics') view('Proof')
  }
  const refs = nodes.filter((b) => b.deps.includes(n.id))
  const visible = nodes.filter(
    (x) =>
      (x.name + ' ' + x.theorem + ' ' + x.kind + ' ' + x.state)
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (!problems || !!x.problem || x.state === 'Failed'),
  )
  const trace = {
    version: 1,
    project: p.name,
    run: latest?.id,
    sourceHash: latest?.hash,
    worker: latest?.version,
    verified: t.certified,
    obligations: nodes,
    diagnostics,
  }
  const proofContext = JSON.stringify(
    {
      operation: n.kind,
      inputs: n.inputs,
      formula: n.formula,
      exact: n.value,
      issue: n.problem,
      evidence: n.evidence,
      status: n.state,
      lean: n.code,
      diagnostics: diagnostics.filter((d) => d.node === n.id).map((d) => d.message.slice(0, 650)),
    },
    null,
    2,
  ).slice(0, 5000)
  return (
    <section className="verifier">
      <div className="vhead">
        <div>
          <h2>Proof explorer</h2>
          <span>
            {t.checked} of {t.total} obligations verified
            {t.unused ? ' · ' + t.unused + ' unused' : ''}
          </span>
        </div>
        <div className="vtools">
          <button onClick={() => exportText('Proof-trace.json', JSON.stringify(trace, null, 2))}>
            <Download />
            Trace
          </button>
          <button disabled={!t.source} onClick={() => exportText('Certificate.lean', t.source)}>
            <FileDown />
            Lean
          </button>
        </div>
      </div>
      <div className="vprogress">
        {nodes
          .filter((x) => !x.inactive)
          .map((x) => (
            <button
              key={x.id}
              title={x.name + ' · ' + x.state}
              aria-label={'Step ' + x.name + ' · ' + x.state}
              onClick={() => choose(x.id)}
              className={'v' + x.state}
            />
          ))}
      </div>
      <div className="vsplit">
        <div className="vleft">
          <div className="vrow">
            <strong>{listMode ? 'Proof trace' : 'Dependency graph'}</strong>
            <div className="vtools">
              <button
                aria-label="Dependency graph"
                aria-pressed={!listMode}
                onClick={() => list(false)}
              >
                <Workflow />
              </button>
              <button aria-label="Proof trace" aria-pressed={listMode} onClick={() => list(true)}>
                <List />
              </button>
            </div>
          </div>
          {listMode ? (
            <>
              <div className="vsearch">
                <input
                  aria-label="Filter obligations"
                  placeholder="Find a node or theorem"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <button aria-pressed={problems} onClick={() => filter(!problems)}>
                  Issues
                </button>
              </div>
              <div className="vlist">
                {visible.map((x) => (
                  <button key={x.id} aria-pressed={x === n} onClick={() => choose(x.id)}>
                    <span>{String(nodes.indexOf(x) + 1).padStart(2, '0')}</span>
                    <strong>{x.name}</strong>
                    <code>{x.value}</code>
                    <Status state={x.state} />
                  </button>
                ))}
                {!visible.length && <p>No matching obligations.</p>}
              </div>
            </>
          ) : (
            <Diagram nodes={nodes} chosen={n.id} choose={choose} />
          )}
          <div className="vbottom">
            <span>
              {t.certified
                ? 'All connected obligations checked'
                : t.error
                  ? 'Fix inputs before verification'
                  : latest?.status === 'running'
                    ? 'Checking with Lean'
                    : stale && !latest
                      ? 'Saved proof is out of date'
                      : 'Only connected nodes enter the proof'}
            </span>
            <button onClick={() => view('Diagnostics')}>
              Diagnostics · {diagnostics.length}
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="vright">
          <div className="vnav">
            {['Proof', 'Lean source', 'Diagnostics', 'Astra'].map((k) => (
              <button key={k} aria-pressed={tab === k} onClick={() => view(k)}>
                {k}
              </button>
            ))}
          </div>
          <div className="vdetail" key={tab + ':' + n.id}>
            <div className="vrow">
              <small>
                Step {index + 1} / {nodes.length}
              </small>
              <div className="vtools">
                <button
                  aria-label="Previous obligation"
                  disabled={!index}
                  onClick={() => choose(nodes[index - 1].id)}
                >
                  <ArrowLeft />
                </button>
                <button
                  aria-label="Next obligation"
                  disabled={index === nodes.length - 1}
                  onClick={() => choose(nodes[index + 1].id)}
                >
                  <ArrowRight />
                </button>
              </div>
            </div>
            <div className="vrow vtitle">
              <h3>{n.name}</h3>
              <Status state={n.state} />
            </div>
            {tab === 'Proof' && (
              <>
                <code className="vformula">{n.formula}</code>
                {n.inputs.map((value, i) => (
                  <div className="vpair" key={i}>
                    <span>{value.split(' = ')[0]}</span>
                    <code>{value.split(' = ')[1]}</code>
                  </div>
                ))}
                {n.evidence && (
                  <div className="vpair">
                    <span>Evidence</span>
                    <code>{n.evidence}</code>
                  </div>
                )}
                {n.value && (
                  <div className="vpair">
                    <b>Exact value</b>
                    <b>{n.value}</b>
                  </div>
                )}
                {n.problem && <p className="vissue">{n.problem}</p>}
                <p>{n.note}</p>
                {n.inactive ? (
                  <p>This branch is outside the certificate.</p>
                ) : (
                  <>
                    <div className="vclaim">
                      <ShieldCheck />
                      <div>
                        <strong>{n.theorem}</strong>
                        {p.model >= 6 && (
                          <p>Goal · Prove equivalence, bounds and the exact rational value.</p>
                        )}
                        {n.axioms && <small>Lean axioms · {n.axioms.join(', ') || 'None'}</small>}
                      </div>
                    </div>
                    {n.alias && <p>Compiled using the shared expression for {n.alias}.</p>}
                  </>
                )}
                {n.deps.length > 0 && (
                  <div className="vlinks">
                    Depends on{' '}
                    {Array.from(new Set(n.deps)).map((d) => (
                      <button key={d} onClick={() => choose(d)}>
                        {nodes.find((b) => b.id === d)?.name}
                      </button>
                    ))}
                  </div>
                )}
                {refs.length > 0 && (
                  <div className="vlinks">
                    Used by{' '}
                    {refs.map((r) => (
                      <button key={r.id} onClick={() => choose(r.id)}>
                        {r.name}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            {tab === 'Lean source' && (
              <>
                {n.code ? (
                  <>
                    <p>Declaration at line {n.line} of the generated file.</p>
                    <pre>{n.code}</pre>
                    {n.axioms && <p>Reported dependencies · {n.axioms.join(', ') || 'None'}</p>}
                    <details>
                      <summary>Full source with line numbers</summary>
                      <pre>
                        {t.source
                          .split('\n')
                          .map((l, i) => String(i + 1).padStart(3) + '  ' + l)
                          .join('\n')}
                      </pre>
                    </details>
                  </>
                ) : (
                  <p>Connect valid inputs to generate this proof.</p>
                )}
              </>
            )}
            {tab === 'Diagnostics' && (
              <>
                {offline && <p>The worker is offline. Start the engine from Open Studio.cmd.</p>}
                {stale && !latest && (
                  <p>Previous runs do not match the current inputs or compiler. Verify again.</p>
                )}
                {diagnostics.map((d, i) => (
                  <div className="vd" key={i}>
                    {d.node && (
                      <button onClick={() => choose(d.node!)}>
                        {nodes.find((b) => b.id === d.node)?.name} <ChevronRight />
                      </button>
                    )}
                    <pre>{d.message}</pre>
                  </div>
                ))}
                {!diagnostics.length && (
                  <p>
                    {t.certified
                      ? 'No errors in the verified run.'
                      : 'No input errors detected. Run Lean to confirm the proof.'}
                  </p>
                )}
                {latest?.log && (
                  <details>
                    <summary>Worker output</summary>
                    <pre>{latest.log}</pre>
                  </details>
                )}
                {t.unused > 0 && (
                  <p>Unused nodes are excluded. Connect them to the result to include them.</p>
                )}
                <p>Independence and model fit require separate justification.</p>
              </>
            )}
            {tab === 'Astra' && <Brain key={proofContext} context={proofContext} />}
            <div className="vfoot">
              <button onClick={() => edit(n.id)}>
                {p.model === 7 ? 'Edit node' : 'Edit inputs'}
                <ArrowUpRight />
              </button>
              {tab === 'Proof' && n.code && (
                <button onClick={() => view('Lean source')}>
                  <Code2 />
                  Inspect proof
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
