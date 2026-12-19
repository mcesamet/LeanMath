'use client'
import { useEffect, useRef, useState, useMemo } from 'react'
import katex from 'katex'
import {
  ArrowLeft,
  ArrowRight,
  Search,
  BookOpen,
  ShieldCheck,
  Cpu,
  RotateCcw,
  Trash2,
  ChevronRight,
  X,
  Layers,
  Copy,
  Check,
  Code2,
  SlidersHorizontal,
} from 'lucide-react'
import { laplaceExample } from '../lib/references'
import { Graph } from './Graph'
import { type Project, format, models } from '../lib/models'
import { analyze, arrange, catalog, type Circuit } from '../lib/circuit'
import {
  type Blueprint,
  type Snapshot,
  collection,
  parameters,
  configure,
  instance,
  proofScope,
  theorems,
  laws,
  insert,
} from '../lib/blueprints'
import './blueprints.css'

const kinds = ['All', 'Algorithms', 'Theorems', 'Templates', 'Saved']
const matches = (b: Blueprint, kind: string) =>
  kind === 'All' || (kind === 'Saved' ? b.saved : b.kind + 's' === kind)
function search(b: Blueprint, q: string) {
  const { model, circuit } = b.input
  const words = [
    b.name,
    b.id,
    b.kind,
    b.topic,
    b.note,
    b.tex,
    models[model].name,
    laws[b.id],
    ...theorems[model],
    ...(circuit ?? []).flatMap((n) => [n.label, catalog[n.op].title, n.op]),
  ]
    .join(' ')
    .toLowerCase()
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((w) => words.includes(w))
}
function Diagram({ circuit }: { circuit: Circuit }) {
  const a = analyze(circuit)
  const nodes = arrange(circuit.filter((n) => a.live.has(n.id))).map((n) => ({
    ...n,
    y: n.y * 0.76,
  }))
  const low = Math.min(...nodes.map((n) => n.y))
  const height = Math.max(...nodes.map((n) => n.y)) - low + 116
  const width = Math.max(...nodes.map((n) => n.x)) + 244
  return (
    <svg
      viewBox={[-122, low - 58, width, height].join(' ')}
      role="img"
      aria-label="Active graph with exact node values"
    >
      {nodes.flatMap((n) =>
        n.inputs.map((id, i) => {
          const from = nodes.find((b) => b.id === id)!
          const end = n.y + (i - (n.inputs.length - 1) / 2) * 28
          return (
            <path
              key={n.id + ':' + i}
              d={`M ${from.x + 100} ${from.y} C ${from.x + 192} ${from.y} ${n.x - 192} ${end} ${n.x - 100} ${end}`}
              fill="none"
              stroke="var(--wire)"
              strokeWidth={2.5}
            />
          )
        }),
      )}
      {nodes.map((n) => {
        const out = n.op === 'result',
          ink = out ? 'var(--surface)' : 'var(--ink)'
        const title = n.op === 'atom' ? n.label || 'Input' : catalog[n.op].title
        const value = a.values.get(n.id)!
        return (
          <g key={n.id} transform={`translate(${n.x},${n.y})`} textAnchor="middle" fill={ink}>
            <title>
              {n.label} · {value.exact}
            </title>
            <rect
              x="-100"
              y="-49"
              width="200"
              height="98"
              rx="15"
              fill={out ? 'var(--ink)' : 'var(--surface)'}
              stroke={out ? 'var(--ink)' : 'var(--edge)'}
              strokeWidth={2}
            />
            <text y="-8" fontSize="23" fontWeight="500">
              {title.length > 14 ? title.slice(0, 13) + '…' : title}
            </text>
            <text y="26" fontFamily="var(--mono)" fontSize="23">
              {value.exact.length > 12 ? value.num.toPrecision(4) : value.exact}
            </text>
            {n.inputs.map((id, i) => (
              <circle
                key={i}
                cx="-100"
                cy={(i - (n.inputs.length - 1) / 2) * 28}
                r="6"
                stroke="var(--secondary)"
                strokeWidth="2"
                fill="var(--surface)"
              />
            ))}
            {!out && <circle cx="100" r="6" />}
          </g>
        )
      })}
    </svg>
  )
}

function Source({ text }: { text: string }) {
  const [state, set] = useState('')
  useEffect(() => {
    set('')
  }, [text])
  return (
    <div className="bpSource">
      <button
        className="icon"
        title="Copy Lean code"
        aria-label="Copy Lean code"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            set('Copied')
          } catch {
            set('Select the code to copy')
          }
        }}
      >
        {state === 'Copied' ? <Check /> : <Copy />}
      </button>
      {state && <small role="status">{state}</small>}
      <pre tabIndex={0}>{text}</pre>
    </div>
  )
}

function Foundations({ blueprint }: { blueprint: Blueprint }) {
  const input = blueprint.input
  const law = laws[blueprint.id]
  const [lemma, load] = useState('')
  const [file, set] = useState<string>()
  useEffect(() => {
    const c = new AbortController()
    fetch('/api/implementation', {
      headers: { 'X-LeanMath': 'studio' },
      signal: c.signal,
      cache: 'no-store',
    })
      .then(async (r) => {
        if (!r.ok) throw Error()
        const { files } = await r.json()
        const lawsFile: string = files['LeanMath/Blueprints.lean'] ?? ''
        const block = lawsFile
          .replaceAll('\r\n', '\n')
          .split('\n\n')
          .find((b) => b.startsWith('theorem ' + law + ' '))
        if (block && law) load('import LeanMath.Engine\nopen LeanMath.Engine\n\n' + block)
        set(files['LeanMath/Engine.lean'])
      })
      .catch(() => {
        if (!c.signal.aborted) set('')
      })
    return () => c.abort()
  }, [])
  if (!file)
    return (
      <p>
        {file === undefined
          ? 'Reading the worker library…'
          : 'Worker library unavailable. Start the LeanMathEngine container and reopen this tab.'}
      </p>
    )
  const ops = [
    ...(input.circuit ?? []).filter((n) => n.op !== 'result').map((n) => n.op),
    ...(input.steps ?? []).map((s) => s.op),
  ]
  const names = [...theorems[input.model], ...new Set(ops.map((op) => 'Event.' + op))]
  if (ops.some((op) => op === 'every' || op === 'anyOf')) names.push('Event.product_eq')
  const lines = file.split(/\r?\n/)
  return (
    <div className="bpFound">
      {lemma && (
        <>
          <p>General theorem · LeanMath.Blueprints.{law}</p>
          <Source text={lemma} />
        </>
      )}
      <p>LeanMath/Engine.lean · Running worker</p>
      {names.map((name, i) => {
        const short = name.split('.').at(-1)!
        const start = lines.findIndex(
          (l) => l.startsWith('theorem ' + short + ' ') || l.startsWith('def ' + short + ' '),
        )
        let end = start + 1
        while (lines[end] && /^\s/.test(lines[end])) end++
        return (
          <details key={name} open={i === 0}>
            <summary>
              {name} {start >= 0 && <small>Line {start + 1}</small>}
            </summary>
            <Source
              text={start < 0 ? 'Declaration unavailable' : lines.slice(start, end).join('\n')}
            />
          </details>
        )
      })}
    </div>
  )
}

type Props = {
  prepared?: Blueprint
  read: (id: string) => void
  saved: Snapshot[]
  busy: boolean
  initial: string
  add: (p: Project, page: number) => void
  remove: (id: string) => void
}
function Inspector({ entry: b, busy, add, remove, read }: Props & { entry: Blueprint }) {
  const [name, rename] = useState(b.name),
    [tab, view] = useState('Parameters')
  const fields = parameters(b.input)
  const defaults = () => fields.map((f) => String(f.value))
  const [values, set] = useState(defaults)
  const result = useMemo(() => {
    try {
      return configure(b.input, values)
    } catch (e) {
      return { error: (e as Error).message }
    }
  }, [b, values])
  const valid = 'input' in result
  const m = b.input.model
  const launch = (page: number) => {
    if (valid)
      add({ ...instance(b, result.input, name), ...(!b.saved ? { citations: [b.id] } : {}) }, page)
  }
  const disabled = !valid || busy || !name.trim()
  return (
    <div className="bpDetails">
      <div className="bpIntro">
        <div className="row">
          <span className="eyebrow">
            {b.kind} · {b.topic}
          </span>
          <span className="bpMeta">
            {b.input.circuit
              ? b.input.circuit.length + ' nodes'
              : m === 6
                ? b.input.steps!.length + ' steps'
                : 'Analytic model'}
          </span>
        </div>
        <h2>{b.name}</h2>
        <p>{b.note}</p>
        {!b.saved && (
          <button className="plain" style={{ marginBottom: 12 }} onClick={() => read(b.id)}>
            <BookOpen />
            Read reference
          </button>
        )}
        <details className="bpRename">
          <summary>New project · {name || 'Enter a name'}</summary>
          <label>
            New project name
            <input maxLength={88} value={name} onChange={(e) => rename(e.target.value)} />
          </label>
        </details>
        <div className="bpLaunch">
          <button className="black" disabled={disabled} onClick={() => launch(1)}>
            Open in Creator
            <ArrowRight />
          </button>
          <button disabled={disabled} onClick={() => launch(2)}>
            <ShieldCheck />
            Verifier
          </button>
          <button disabled={disabled} onClick={() => launch(4)}>
            <Cpu />
            Engine
          </button>
        </div>
      </div>
      <div className="bpViews">
        {[
          ['Parameters', SlidersHorizontal],
          ['Lean code', Code2],
          ['Foundations', BookOpen],
        ].map(([text, Icon]) => (
          <button key={String(text)} aria-pressed={tab === text} onClick={() => view(String(text))}>
            <Icon />
            {String(text)}
          </button>
        ))}
      </div>
      <div className="bpBody">
        {tab === 'Parameters' && (
          <>
            {!valid && <div className="bpDiagram">Check the inputs below</div>}
            {valid && (
              <div className="bpDiagram">
                {result.input.circuit ? (
                  <Diagram circuit={result.input.circuit} />
                ) : (
                  <Graph {...result.input} />
                )}
              </div>
            )}
            <div
              className="bpFormula"
              dangerouslySetInnerHTML={{
                __html: katex.renderToString(b.tex, { displayMode: true, throwOnError: false }),
              }}
            />
            <div className="row">
              <b>Inputs</b>
              <button className="plain" onClick={() => set(defaults())}>
                <RotateCcw />
                Reset
              </button>
            </div>
            <div className="bpFields">
              {fields.map((f, i) => (
                <label key={i}>
                  {f.label}
                  <input
                    type="number"
                    step="any"
                    value={values[i]}
                    onChange={(e) => set(values.map((v, j) => (i === j ? e.target.value : v)))}
                  />
                </label>
              ))}
            </div>
            {m >= 6 && <small>Probabilities from 0 to 1 · Trial counts from 1 to 64</small>}
          </>
        )}
        {tab !== 'Parameters' && <p>{proofScope(m)}</p>}
        {tab === 'Lean code' && valid && <Source text={result.source} />}
        {tab === 'Foundations' && <Foundations blueprint={b} />}
        {valid ? (
          <div className="bpOutput" aria-live="polite">
            <div>
              <small>
                {result.exact
                  ? 'Exact result'
                  : m === 0 || m === 4
                    ? 'Density estimate'
                    : 'Probability estimate'}
              </small>
              <strong>{result.exact ?? format(result.value)}</strong>
            </div>
            <div>
              <small>Lean obligations</small>
              <strong>{result.obligations} · Unchecked</strong>
            </div>
          </div>
        ) : (
          <div role="alert">{result.error}</div>
        )}
        {b.saved && (
          <button
            className="plain bpDelete"
            disabled={busy}
            onClick={() => {
              if (
                confirm('Remove this snapshot from Blueprints? Existing projects will stay intact.')
              )
                remove(b.id)
            }}
          >
            <Trash2 />
            Remove saved blueprint
          </button>
        )}
      </div>
    </div>
  )
}

export function Blueprints(props: Props) {
  const entries = useMemo(
    () => [...collection(props.saved), props.prepared ?? laplaceExample(98, 0)],
    [props.saved, props.prepared],
  )
  const [query, find] = useState(''),
    [kind, filter] = useState('All'),
    [topic, group] = useState('')
  const [id, pick] = useState(props.initial),
    [detail, show] = useState(!!props.initial)
  useEffect(() => {
    if (props.initial) {
      pick(props.initial)
      show(true)
      filter('All')
      group('')
      find('')
    }
  }, [props.initial])
  const pool = entries.filter((b) => (!topic || topic === b.topic) && search(b, query))
  const results = pool.filter((b) => matches(b, kind))
  const current = results.find((b) => b.id === id) ?? results[0]
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (list.current) list.current.scrollTop = 0
  }, [kind, topic, query])
  useEffect(() => {
    if (current)
      window.history.replaceState(
        null,
        '',
        '?blueprint=' +
          encodeURIComponent(current.id) +
          (current.id === 'laplace'
            ? '&s=' +
              (Math.round(current.input.circuit![1].value * 10000) - 1) +
              '&f=' +
              (Math.round(current.input.circuit![2].value * 10000) - 1)
            : ''),
      )
  }, [current?.id])
  function reset() {
    find('')
    filter('All')
    group('')
    show(false)
  }
  return (
    <div className={'bp' + (detail && current ? ' showDetail' : '')}>
      <div className="bpFilters">
        {kinds.map((k) => (
          <button
            key={k}
            aria-pressed={kind === k}
            onClick={() => {
              filter(k)
              show(false)
            }}
          >
            {k} <span>{pool.filter((b) => matches(b, k)).length}</span>
          </button>
        ))}
      </div>
      <div className="bpSplit">
        <div className="bpIndex">
          <div className="bpSearch">
            <Search />
            <input
              type="search"
              aria-label="Search blueprints"
              placeholder="Search formulas, nodes, topics…"
              value={query}
              onChange={(e) => find(e.target.value)}
            />
          </div>
          <div className="row bpSort">
            <small>{results.length} entries</small>
            <select
              aria-label="Filter by topic"
              value={topic}
              onChange={(e) => group(e.target.value)}
            >
              <option value="">All topics</option>
              {[...new Set(entries.map((b) => b.topic))].sort().map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="bpList" ref={list}>
            {results.map((b) => (
              <button
                key={b.id}
                aria-label={b.name}
                aria-pressed={current === b}
                onClick={() => {
                  pick(b.id)
                  show(true)
                  if (window.matchMedia('(max-width: 980px)').matches) window.scrollTo(0, 0)
                }}
              >
                <span className="thumb">
                  <Graph {...b.input} mini />
                </span>
                <span>
                  <b>{b.name}</b>
                  <small>
                    {b.topic} · {b.kind}
                  </small>
                </span>
                <ChevronRight />
              </button>
            ))}
          </div>
          {!results.length && (
            <div className="bpEmpty">
              <Layers />
              <p>
                {kind === 'Saved' && !props.saved.length
                  ? 'Open a project’s actions and choose Save as blueprint to keep a reusable snapshot.'
                  : 'No matching blueprints.'}
              </p>
              <button onClick={reset}>Show all blueprints</button>
            </div>
          )}
        </div>
        {current && (
          <div className="bpRight">
            <button className="plain bpBack" onClick={() => show(false)}>
              <ArrowLeft />
              All blueprints
            </button>
            <Inspector {...props} entry={current} key={current.id} />
          </div>
        )}
      </div>
    </div>
  )
}

export function InsertBlueprint({
  graph,
  saved,
  apply,
}: {
  graph: Circuit
  saved: Snapshot[]
  apply: (next: Circuit, id: string, connect: boolean) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, find] = useState(''),
    [id, pick] = useState(''),
    [connect, choose] = useState(false),
    [bind, feed] = useState(''),
    [error, tell] = useState('')
  const choices = [...collection(saved), laplaceExample(98, 0)].filter(
    (b) => b.input.circuit && search(b, query),
  )
  const entry = choices.find((b) => b.id === id) ?? choices[0]
  const current = graph.find((n) => n.op === 'result')!.inputs[0]
  const branch = entry?.input.circuit
  const active = branch && analyze(branch).live
  const count = active ? active.size - 1 - Number(!!bind) : 0
  return (
    <>
      <button
        onClick={() => {
          find('')
          pick('')
          choose(false)
          feed('')
          tell('')
          dialog.current?.showModal()
        }}
      >
        <Layers />
        Insert blueprint
      </button>
      <dialog ref={dialog} className="bpInsert" aria-label="Insert blueprint">
        <div className="row">
          <h2>Insert blueprint</h2>
          <button
            className="icon"
            aria-label="Close insertion"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>Insert a graph’s active nodes as one undoable edit.</p>
        <input
          type="search"
          aria-label="Find graph blueprint"
          value={query}
          placeholder="Find a graph blueprint"
          onChange={(e) => {
            find(e.target.value)
            feed('')
            tell('')
          }}
        />
        {!entry || !branch ? (
          <p>No matching graph blueprints.</p>
        ) : (
          <>
            <select
              aria-label="Choose graph blueprint"
              value={entry.id}
              onChange={(e) => {
                pick(e.target.value)
                feed('')
                tell('')
              }}
            >
              {choices.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} · {b.topic}
                </option>
              ))}
            </select>
            <p>{entry.note}</p>
            {current && (
              <>
                <label>
                  Feed the current result into
                  <select
                    value={bind}
                    onChange={(e) => {
                      feed(e.target.value)
                      tell('')
                    }}
                  >
                    <option value="">None · use original inputs</option>
                    {branch
                      .filter((n) => n.op === 'atom' && active?.has(n.id))
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.label || n.id}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Result connection
                  <select
                    value={connect ? 'replace' : 'keep'}
                    onChange={(e) => choose(e.target.value === 'replace')}
                  >
                    <option value="keep">Keep current result · insert a side branch</option>
                    <option value="replace">Use inserted branch as result</option>
                  </select>
                </label>
              </>
            )}
            <p>
              {graph.length + count} / 40 nodes after insertion
              {!current ? ' · Connected to result' : ''}
            </p>
            {error && <div role="alert">{error}</div>}
            <button
              className="black"
              disabled={graph.length + count > 40 || !count}
              onClick={() => {
                try {
                  const next = insert(graph, branch, connect, bind)
                  apply(next.graph, next.target, next.connect)
                  dialog.current?.close()
                } catch (e) {
                  tell((e as Error).message)
                }
              }}
            >
              Insert branch
              <ArrowRight />
            </button>
          </>
        )}
      </dialog>
    </>
  )
}
