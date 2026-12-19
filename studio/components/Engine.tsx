'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Plus,
  Trash2,
  Download,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  Square,
  RefreshCw,
  LoaderCircle,
  Check,
  Cpu,
} from 'lucide-react'
import {
  compile,
  compare,
  evaluate,
  operations,
  defaultStep,
  repeated,
  rewrites,
  version,
  type Op,
  type Step,
} from '../lib/algorithm'
import { format, models, type Project } from '../lib/models'
import type { Snapshot, EngineRecord } from '../lib/records'
import { analyze, catalog } from '../lib/circuit'
import './engine.css'
import { Developer } from './Developer'
import { Verifier } from './Verifier'

export function Steps({ steps, onChange }: { steps: Step[]; onChange: (v: Step[]) => void }) {
  const [op, setOp] = useState<Op>('anyOf')
  const move = (i: number, d: number) => {
    const list = [...steps]
    ;[list[i], list[i + d]] = [list[i + d], list[i]]
    onChange(list)
  }
  const update = (i: number, patch: Partial<Step>) =>
    onChange(steps.map((s, j) => (i === j ? { ...s, ...patch } : s)))
  return (
    <div className="stepEditor">
      <div className="row">
        <h3>Event operations</h3>
        <span className="count">{steps.length} / 16</span>
      </div>
      {steps.map((s, i) => (
        <div className="step" key={i}>
          <div className="row">
            <b>
              {i + 1}. {operations[s.op]}
            </b>
            <div className="row">
              <button
                className="icon"
                aria-label={'Move up ' + (i + 1)}
                disabled={!i}
                onClick={() => move(i, -1)}
              >
                <ArrowUp />
              </button>
              <button
                className="icon"
                aria-label={'Move down ' + (i + 1)}
                disabled={i === steps.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown />
              </button>
              <button
                className="icon"
                aria-label={'Remove step ' + (i + 1)}
                onClick={() => onChange(steps.filter((_, j) => i !== j))}
              >
                <Trash2 />
              </button>
            </div>
          </div>
          {s.op !== 'flip' && (
            <div className="stepfields">
              <label>
                {repeated(s.op)
                  ? 'Trials'
                  : s.op === 'blend'
                    ? 'Alternate probability'
                    : 'Other probability'}
                <input
                  type="number"
                  step={repeated(s.op) ? 1 : 'any'}
                  min={repeated(s.op) ? 1 : 0}
                  max={repeated(s.op) ? 64 : 1}
                  value={Number.isNaN(s.value) ? '' : s.value}
                  onChange={(e) => update(i, { value: e.target.valueAsNumber })}
                />
              </label>
              {s.op === 'blend' && (
                <label>
                  Current weight
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max="1"
                    value={Number.isNaN(s.weight) ? '' : s.weight}
                    onChange={(e) => update(i, { weight: e.target.valueAsNumber })}
                  />
                </label>
              )}
            </div>
          )}
        </div>
      ))}
      <div className="addtask">
        <select aria-label="Operation" value={op} onChange={(e) => setOp(e.target.value as Op)}>
          {Object.entries(operations).map(([v, k]) => (
            <option key={v} value={v}>
              {k}
            </option>
          ))}
        </select>
        <button disabled={steps.length >= 16} onClick={() => onChange([...steps, defaultStep(op)])}>
          <Plus />
          Add step
        </button>
      </div>
      <p>
        Each step consumes the previous probability. Intersections, unions and repeated trials
        assume independent draws. A mixture weights the current event by w and the alternate by 1 −
        w.
      </p>
    </div>
  )
}

export function Trace({ seed, steps }: { seed: number; steps: Step[] }) {
  try {
    const result = evaluate(seed, steps)
    return (
      <div className="trace">
        <p>Exact rational calculation</p>
        {result.trace.map((t, i) => (
          <div key={i}>
            <div className="row">
              <span>{t.name}</span>
              <code>{t.value}</code>
            </div>
            <div className="track">
              <div style={{ width: t.number * 100 + '%' }} />
            </div>
          </div>
        ))}
        <div className="cost">
          {result.base} → {result.fast} arithmetic operations
        </div>
        <p>
          Estimated scalar arithmetic with binary powering. This excludes fraction reduction and
          storage costs.
        </p>
      </div>
    )
  } catch (e) {
    return <p role="alert">{(e as Error).message}</p>
  }
}

function download(name: string, value: string) {
  const url = URL.createObjectURL(new Blob([value], { type: 'text/plain' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const fmt = (x: number) => (Number.isFinite(x) ? format(x) : 'Out of range')
const showDate = (v: number) => new Date(v).toLocaleString()
const active = (r: EngineRecord) => r.status === 'queued' || r.status === 'running'
type Props = {
  project: Project
  rev: string
  full?: boolean
  open: () => void
  edit: (id?: string) => void
  focus?: string
}
export function Engine({ project: p, rev, full = false, open, edit, focus }: Props) {
  const [data, setData] = useState<Snapshot>(),
    [selected, setSelected] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const refresh = useCallback(async () => {
    try {
      const r = await fetch('/api/engine?project=' + encodeURIComponent(p.id), {
        cache: 'no-store',
      })
      const d = await r.json()
      if (!r.ok) throw Error(d.error)
      setData(d)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [p.id])
  const polling = data?.history.some(active)
  useEffect(() => {
    void refresh()
    const interval = setInterval(refresh, polling ? 1100 : 9000)
    return () => clearInterval(interval)
  }, [refresh, polling, rev])
  async function act(action: string, id?: string) {
    setBusy(true)
    setError('')
    try {
      const r = await fetch('/api/engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-LeanMath': 'studio' },
        body: JSON.stringify({ project: p.id, action, id, rev }),
      })
      const response = await r.json()
      if (!r.ok) throw Error(response.error)
      setSelected(response.id)
      await refresh()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  let src = '',
    cmp
  try {
    src = compile(p)
    cmp = compare(p)
  } catch (e) {
    return (
      <div className="enginePanel">
        <section>
          <h2>Proof blocked</h2>
          <p>{(e as Error).message}</p>
          <button onClick={() => edit()}>Edit parameters</button>
        </section>
        <Verifier p={p} stale={false} edit={edit} focus={focus} />
      </div>
    )
  }
  const history = data?.history ?? []
  const matches = (r: EngineRecord) => r.current && (!r.source || r.source === src)
  const latest = history.find(matches),
    run =
      selected === 'closed'
        ? undefined
        : (history.find((r) => r.id === selected) ?? latest ?? history[0])
  const [rule, baseline, rewrite, goal] = rewrites[p.model]
  const pending = latest && active(latest)
  const online = data?.worker.online
  const ok = latest?.status === 'verified'
  const mismatch =
    cmp.delta > 1e-10 * Math.max(Math.abs(cmp.ref), Math.abs(cmp.fast), 1e-300) ||
    !Number.isFinite(cmp.delta)
  return (
    <div className="enginePanel">
      <section>
        <div className="row engineTop">
          <div className="eyebrow">
            <Cpu />
            Lean 4 · Mathlib
          </div>
          <span className="badge">
            <i className={online ? 'live' : ''} />
            {data ? (online ? 'Worker ready' : 'Worker offline') : 'Connecting'}
          </span>
        </div>
        <div className="engineHero">
          <div>
            <h2>{full ? p.name : 'Formal verification'}</h2>
            <p>
              {goal}.{' '}
              {p.model >= 6
                ? 'Each connected step has its own Lean theorem.'
                : 'The theorem applies to the saved parameters interpreted as exact decimals.'}
            </p>
          </div>
          <div className="engineButtons">
            <Developer
              project={p}
              snapshot={data}
              verify={() => act('submit')}
              disabled={busy || !!pending || !online}
            />
            {pending ? (
              <button onClick={() => act('cancel', latest.id)} disabled={busy}>
                <Square />
                Cancel run
              </button>
            ) : (
              <button className="black" onClick={() => act('submit')} disabled={busy || !online}>
                <ShieldCheck />
                {ok ? 'Verify again' : 'Verify in Lean'}
              </button>
            )}
            <button onClick={full ? () => edit() : open}>
              {full ? 'Edit algorithm' : 'Open engine'}
              <ArrowRight />
            </button>
          </div>
        </div>
        <div className="proofState" aria-live="polite">
          {pending ? <LoaderCircle className="spin" /> : ok ? <Check /> : <ShieldCheck />}
          <b>
            {pending
              ? latest.status === 'queued'
                ? 'Queued'
                : 'Lean is checking the theorem'
              : ok
                ? 'Lean verified'
                : latest?.status === 'failed'
                  ? 'Proof failed'
                  : latest?.status === 'cancelled'
                    ? 'Cancelled'
                    : history.length
                      ? 'Inputs or engine changed · verify again'
                      : 'Awaiting formal verification'}
          </b>
          <small>
            {latest?.finish
              ? showDate(latest.finish)
              : pending
                ? 'Queue depth ' + data?.queued
                : 'Engine ' + version}
          </small>
        </div>
        {data && !online && (
          <p>
            Start the proof worker using Open Studio.cmd. Previous records remain available offline.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        {latest?.status === 'failed' && <pre>{latest.log}</pre>}
      </section>
      {!full && (
        <Verifier
          p={p}
          latest={latest}
          stale={history.length > 0 && !latest}
          edit={edit}
          focus={focus}
          offline={!!data && !online}
        />
      )}
      {full && (
        <>
          <div className="engineGrid">
            <section>
              <div className="eyebrow">01 · Specification</div>
              <h2>{models[p.model].name}</h2>
              {p.args.map((v, i) => (
                <div className="line" key={i}>
                  <span>{models[p.model].params[i]}</span>
                  <code>{v}</code>
                </div>
              ))}
              {p.model === 7 && p.circuit ? (
                (() => {
                  const plan = analyze(p.circuit)
                  return plan.order
                    .filter((n) => plan.live.has(n.id))
                    .map((n) => (
                      <div className="line" key={n.id}>
                        <span>{n.label || catalog[n.op].title}</span>
                        <code>{plan.values.get(n.id)?.exact}</code>
                      </div>
                    ))
                })()
              ) : p.model === 6 ? (
                <Trace seed={p.args[0]} steps={p.steps ?? []} />
              ) : (
                <p>{models[p.model].note}</p>
              )}
            </section>
            <section>
              <div className="eyebrow">02 · Optimization</div>
              <h2>{rule}</h2>
              <div className="rewrite">
                <small>Reference</small>
                <code>{baseline}</code>
                <span>{fmt(cmp.ref)}</span>
              </div>
              <div className="rewrite">
                <small>Optimized</small>
                <code>{rewrite}</code>
                <span>{fmt(cmp.fast)}</span>
              </div>
              <div className="line">
                <span>Absolute difference</span>
                <code>{fmt(cmp.delta)}</code>
              </div>
              <p>
                {mismatch
                  ? 'Floating-point precision or range was lost. Avoid relying on this approximation. '
                  : ''}
                The proof concerns algebraic equivalence. It does not certify floating-point
                rounding, measured speed or empirical assumptions.
              </p>
            </section>
          </div>
          <section>
            <div className="row">
              <h2>Lean source</h2>
              <button onClick={() => download('Certificate.lean', src)}>
                <Download />
                Export Lean
              </button>
            </div>
            <p>
              Run <code>lake build LeanMath.Engine</code> in the Lean project before checking this
              file locally.
            </p>
            <details>
              <summary>Inspect generated theorem</summary>
              <pre>{src}</pre>
            </details>
          </section>
        </>
      )}
      {(full || history.length > 0) && (
        <section>
          <div className="row">
            <h2>Proof history</h2>
            <button className="icon" aria-label="Refresh runs" onClick={refresh}>
              <RefreshCw />
            </button>
          </div>
          {!history.length && (
            <p>
              Completed runs will include the checked Lean source, toolchain, fingerprints and axiom
              report.
            </p>
          )}
          {history.map((j) => (
            <div className="job" key={j.id}>
              <button
                className="jobRow"
                aria-expanded={run?.id === j.id}
                onClick={() => setSelected(run?.id === j.id ? 'closed' : j.id)}
              >
                {run?.id === j.id ? <ChevronDown /> : <ChevronRight />}
                <b>{j.status}</b>
                <span>{matches(j) ? 'Current inputs' : 'Previous version'}</span>
                <small>{showDate(j.created)}</small>
              </button>
              {run?.id === j.id && (
                <div className="receipt">
                  <div className="line">
                    <span>Source SHA-256</span>
                    <code>{j.hash}</code>
                  </div>
                  <div className="line">
                    <span>Library SHA-256</span>
                    <code>{j.library}</code>
                  </div>
                  <div className="line">
                    <span>Run time</span>
                    <code>
                      {j.finish && j.start ? ((j.finish - j.start) / 1000).toFixed(2) + ' s' : '—'}
                    </code>
                  </div>
                  {j.log && <pre>{j.log}</pre>}
                  <div className="actions">
                    {j.source && (
                      <button onClick={() => download('Certificate.lean', j.source!)}>
                        <Download />
                        Run source
                      </button>
                    )}
                    <button
                      onClick={() =>
                        download('LeanMath-' + j.id + '.json', JSON.stringify(j, null, 2))
                      }
                    >
                      <Download />
                      Record
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
