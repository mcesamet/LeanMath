'use client'
import { useTheme } from './Theme'
import { useState, useEffect, useRef, ReactNode } from 'react'
import {
  FolderOpen,
  Blocks,
  ShieldCheck,
  Layers3,
  Cpu,
  BookOpen,
  PanelLeft,
  ChevronRight,
  Search,
  CircleHelp,
  Plus,
  ArrowUpRight,
  Clock3,
  Ellipsis,
  LayoutGrid,
  List,
  SlidersHorizontal,
  ArrowDown,
  Check,
  CheckCircle2,
  Circle,
  CircleDashed,
  Pin,
  Trash2,
  Copy,
  X,
  Download,
  Play,
  ArrowRight,
  FileText,
  RotateCcw,
  Activity,
  Settings2,
  Menu,
  ArrowLeft,
} from 'lucide-react'
import katex from 'katex'
import { Project, Workspace, models, compute, checks, format } from '../lib/models'
import { Engine, Steps, Trace } from './Engine'
import { compile, starter, type Step, rewrites } from '../lib/algorithm'
import { Brain, DemoContext } from './Brain'
import Canvas from './Canvas'
import { Blueprints } from './Blueprints'
import { snapshot, collection } from '../lib/blueprints'
import { preset, bayesGraph, type Circuit } from '../lib/circuit'
import { Graph } from './Graph'

function signature(v: Project) {
  try {
    return compile(v)
  } catch {
    return ''
  }
}
const titles = [
  'Projects',
  'Algorithm creator',
  'Algorithm verifier',
  'Blueprints',
  'LeanMathEngine',
  'References',
  'Left to solve',
  'Workspace settings',
]
const icons = [FolderOpen, Blocks, ShieldCheck, Layers3, Cpu, BookOpen, CircleDashed, Settings2]
const status = (p: Project, proven = false) =>
  proven ? 'Lean verified' : p.checked ? 'Numerical' : p.tasks.length ? 'In progress' : 'Draft'
const date = (p: Project) =>
  p.changed
    ? new Date(p.changed).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'Starter'
function Formula({ i }: { i: number }) {
  return (
    <div
      className="formula"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(models[i].tex, { displayMode: true, throwOnError: false }),
      }}
    />
  )
}
function Badge({ p, proven }: { p: Project; proven: boolean }) {
  const Icon = proven
    ? ShieldCheck
    : p.checked
      ? CheckCircle2
      : p.tasks.length
        ? Activity
        : CircleDashed
  return (
    <span className="badge">
      <Icon size={13} />
      {status(p, proven)}
    </span>
  )
}
function download(name: string, value: string) {
  const url = URL.createObjectURL(new Blob([value], { type: 'text/plain' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="box">
        <div className="row">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export default function Studio({ initial, demo = false }: { initial: Workspace; demo?: boolean }) {
  return (
    <DemoContext.Provider value={demo}>
      <WorkspaceView initial={initial} demo={demo} />
    </DemoContext.Provider>
  )
}
function WorkspaceView({ initial, demo }: { initial: Workspace; demo: boolean }) {
  const theme = useTheme()
  const [draft, setDraft] = useState<Circuit>([]),
    [template, setTemplate] = useState('bayes')
  const [steps, setSteps] = useState<Step[]>([])
  const [db, setDb] = useState(initial),
    [page, setPage] = useState(0),
    [id, setId] = useState(initial.pin)
  const [modal, setModal] = useState(''),
    [query, setQuery] = useState(''),
    [filter, setFilter] = useState('All'),
    [grid, setGrid] = useState(false),
    [old, setOld] = useState(false)
  const [name, setName] = useState(''),
    [blue, setBlue] = useState(0),
    [task, setTask] = useState(''),
    [inputs, setInputs] = useState<string[]>([]),
    [notes, setNotes] = useState('')
  const [compact, setCompact] = useState(false),
    [mobile, setMobile] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [message, setMessage] = useState('')
  const projects = db.projects,
    p = projects.find((v) => v.id === id) || projects[0],
    pin = projects.find((v) => v.id === db.pin)
  const origin = projects.find((v) => v.tasks.some((t) => t.solution === p?.id))
  const problem = origin?.tasks.find((t) => t.solution === p?.id)
  const queue = projects
    .flatMap((v) => v.tasks.map((t, i) => ({ ...t, i, v })))
    .filter((t) => !t.done)
  const [summary, setSummary] = useState<{ rev: string; verified: string[] }>()
  useEffect(() => {
    if (page !== 0) return
    let closed = false
    const fetchProofs = async () => {
      try {
        const r = await fetch('/api/engine', { cache: 'no-store' })
        if (!r.ok) throw Error()
        const result = await r.json()
        if (!closed) setSummary(result)
      } catch {
        if (!closed) setSummary(undefined)
      }
    }
    void fetchProofs()
    const t = setInterval(fetchProofs, 8000)
    return () => {
      closed = true
      clearInterval(t)
    }
  }, [page, db.rev])
  const proven = (v: Project) => summary?.rev === db.rev && summary.verified.includes(v.id)
  const shown = projects
    .filter((v) => filter === 'All' || status(v, proven(v)) === filter)
    .sort((a, b) => (old ? a.changed - b.changed : b.changed - a.changed))
  const graphDirty = p?.model === 7 && JSON.stringify(draft) !== JSON.stringify(p.circuit)
  const stepChange = graphDirty || JSON.stringify(steps) !== JSON.stringify(p?.steps ?? [])
  const [focus, focusNode] = useState('')
  const go = (i: number, v = p, force = false, node = '') => {
    if (
      !force &&
      page === 1 &&
      p &&
      (stepChange || notes !== p.notes || inputs.join() !== p.args.join()) &&
      !window.confirm('Discard unsaved changes to this model?')
    )
      return
    setModal('')
    setQuery('')
    setPage(i)
    focusNode(node)
    if (i === 1 && v?.model === 7) setCompact(true)
    else if (page === 1 && p?.model === 7) setCompact(false)
    const route =
      i === 2 && v
        ? '?verify=' + v.id + (node ? '&node=' + encodeURIComponent(node) : '')
        : i === 1 && v?.model === 7
          ? '?graph=' + v.id
          : window.location.pathname
    if (window.location.search || route.startsWith('?'))
      window.history.replaceState(null, '', route)
    setMobile(false)
    setTask('')
    setError('')
    setMessage('')
    if (v) {
      setId(v.id)
      setDraft(v.circuit ?? [])
      setInputs(v.args.map(String))
      setSteps(v.steps ?? [])
      setNotes(v.notes)
    }
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    const graphId = new URLSearchParams(location.search).get('graph')
    const requested = projects.find((v) => v.id === graphId && v.model === 7)
    const params = new URLSearchParams(location.search)
    const proof = projects.find((v) => v.id === params.get('verify'))
    if (params.has('blueprint')) go(3, undefined, false, params.get('blueprint') ?? '')
    else if (proof) go(2, proof, false, params.get('node') ?? '')
    else go(requested ? 1 : 0, requested ?? projects.find((v) => v.id === db.pin))
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setQuery('')
        setModal('Search workspace')
      }
      if (e.key === 'Escape') setMobile(false)
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])
  useEffect(() => {
    if (!p || page !== 1 || (!stepChange && notes === p.notes && inputs.join() === p.args.join()))
      return
    const prompt = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', prompt)
    return () => window.removeEventListener('beforeunload', prompt)
  }, [page, notes, inputs, p, steps, graphDirty])
  const popup = (s: string) => {
    setQuery('')
    setError('')
    setModal(s)
  }
  const create = (m = 7) => {
    if (
      page === 1 &&
      dirty &&
      !window.confirm('Discard unsaved edits when the new project is created?')
    )
      return
    setTemplate('bayes')
    setBlue(m)
    setName('')
    popup('New project')
  }
  async function commit(next: Workspace, after: () => void) {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const res = await fetch('/api/workspace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-LeanMath': 'studio' },
        body: JSON.stringify(next),
      })
      if (!res.ok) {
        setError(
          res.status === 409
            ? 'Another session saved changes. Reload before editing.'
            : 'Save failed. Check the workspace and input limits.',
        )
        return
      }
      const { rev } = await res.json()
      setDb({ ...next, rev })
      after()
      return rev as string
    } catch {
      setError('Cannot reach the local workspace. Check your connection and retry.')
    } finally {
      setBusy(false)
    }
  }
  function update(v: Project, patch: Partial<Project>, after = () => {}) {
    const changed = { ...v, ...patch, changed: Date.now() }
    // Reopen linked work if its inputs or proof obligation change.
    const mathChanged = patch.circuit && signature(v) !== signature(changed)
    if (v.model === 3 && patch.args && v.args.join() !== patch.args.join()) {
      changed.tasks = changed.tasks.map((t) => (t.solution ? { text: t.text, done: false } : t))
    }
    return commit(
      {
        ...db,
        projects: projects.map((x) =>
          x.id === v.id
            ? changed
            : mathChanged
              ? {
                  ...x,
                  tasks: x.tasks.map((t) => (t.solution === v.id ? { ...t, done: false } : t)),
                }
              : x,
        ),
      },
      after,
    )
  }
  function add(v: Project, target = 1) {
    commit({ ...db, projects: [v, ...projects], pin: v.id }, () => {
      go(target, v, true)
      setFilter('All')
    })
  }
  function solve(v: Project, i: number) {
    const id = crypto.randomUUID()
    const linked = { ...v, tasks: v.tasks.map((t, j) => (j === i ? { ...t, solution: id } : t)) }
    const project: Project = {
      id,
      name: 'Bayesian posterior bounds',
      model: 7,
      args: [],
      circuit: bayesGraph(...v.args),
      checked: false,
      changed: Date.now(),
      tasks: [],
      notes:
        'Bound the posterior probability for ' +
        v.name +
        '. The graph uses the prior and likelihoods at the time of creation.',
    }
    commit(
      { ...db, projects: [project, ...projects.map((p) => (p.id === v.id ? linked : p))], pin: id },
      () => go(1, project),
    )
  }
  const toggle = (v: Project, i: number) =>
    update(v, { tasks: v.tasks.map((t, j) => (i === j ? { ...t, done: !t.done } : t)) })
  const nav = (i: number) => {
    const Icon = icons[i]
    return (
      <button
        key={i}
        title={titles[i]}
        aria-current={page === i ? 'page' : undefined}
        className={'nav ' + (page === i ? 'selected' : '')}
        onClick={() => go(i)}
      >
        <Icon />
        <span>{titles[i]}</span>
      </button>
    )
  }
  const preview = (v: Project) => (
    <span className="thumb">
      <Graph model={v.model} args={v.args} steps={v.steps} circuit={v.circuit} mini />
    </span>
  )
  const menu = (v: Project) => (
    <button
      className="icon"
      aria-label={'Actions for ' + v.name}
      onClick={() => {
        setId(v.id)
        popup('Project actions')
      }}
    >
      <Ellipsis />
    </button>
  )
  const m = p?.model ?? 0,
    model = models[m],
    args = inputs.map((x) => (x.trim() ? Number(x) : NaN)),
    out = compute(m, args, steps, draft)
  const dirty = p && (stepChange || notes !== p.notes || inputs.join() !== p.args.join())
  function saveEditor(i: number) {
    if (out === null) return
    const patch = {
      args,
      notes,
      ...(m === 6 ? { steps } : {}),
      checked: !stepChange && args.join() === p.args.join() ? p.checked : false,
    }
    update(p, patch, () => {
      go(i, { ...p, ...patch }, true)
      setMessage('Changes saved')
    })
  }
  const picker = p && (
    <label className="picker">
      <select
        aria-label="Current project"
        value={p.id}
        onChange={(e) =>
          go(
            page,
            projects.find((v) => v.id === e.target.value),
          )
        }
      >
        {projects.map((q) => (
          <option key={q.id} value={q.id}>
            {q.name}
          </option>
        ))}
      </select>
    </label>
  )
  const field = (
    <form
      className="addtask"
      onSubmit={(e) => {
        e.preventDefault()
        if (task.trim())
          update(p, { tasks: [...p.tasks, { text: task.trim(), done: false }] }, () => setTask(''))
      }}
    >
      <input
        aria-label="Problem statement"
        placeholder="Add an open problem"
        maxLength={140}
        value={task}
        onChange={(e) => setTask(e.target.value)}
      />
      <button disabled={!task.trim() || busy} aria-label="Add problem">
        <Plus />
      </button>
    </form>
  )
  const tasks = (v: Project) => (
    <>
      {v.tasks.map((t, i) => (
        <div className="task" key={i}>
          <button
            disabled={busy}
            onClick={() => toggle(v, i)}
            aria-label={(t.done ? 'Reopen ' : 'Resolve ') + t.text}
          >
            {t.done ? <CheckCircle2 /> : <Circle />}
            <span className={t.done ? 'strike' : ''}>{t.text}</span>
          </button>
          {projects.some((q) => q.id === t.solution) ? (
            <button
              className="plain"
              onClick={() =>
                go(
                  1,
                  projects.find((q) => q.id === t.solution),
                )
              }
            >
              Open graph <ArrowUpRight />
            </button>
          ) : (
            v.model === 3 &&
            t.text === 'Bound the posterior probability' && (
              <button className="plain" disabled={busy} onClick={() => solve(v, i)}>
                Build graph <Blocks />
              </button>
            )
          )}
        </div>
      ))}
    </>
  )
  function source(v: Project) {
    const type = models[v.model]
    if (v.model === 1) {
      const [n, k, prob] = v.args
      const [part, exp = '0'] = prob.toString().split('e'),
        d = (part.split('.')[1] || '').length - Number(exp)
      const num = BigInt(part.replace('.', '')) * 10n ** BigInt(Math.max(0, -d)),
        den = 10n ** BigInt(Math.max(d, 0))
      download(
        'Experiment.lean',
        'import LeanMath.Probability\nopen LeanMath.Probability\n\n#eval exactly ' +
          n +
          ' ' +
          k +
          ' ' +
          num +
          ' ' +
          den +
          '\n',
      )
    } else
      download(
        'model.json',
        JSON.stringify(
          {
            ...v,
            formula: type.tex,
            values: Object.fromEntries(type.params.map((s, i) => [s, v.args[i]])),
          },
          null,
          2,
        ),
      )
  }
  const empty = (
    <section className="empty">
      <FolderOpen />
      <h2>No projects here</h2>
      {filter !== 'All' && page === 0 ? (
        <button onClick={() => setFilter('All')}>Clear filters</button>
      ) : (
        <button onClick={() => create()}>Create a project</button>
      )}
    </section>
  )
  return (
    <div className={'app ' + (compact ? 'compact ' : '') + (mobile ? 'mobile' : '')}>
      {mobile && (
        <button
          className="shade"
          aria-label="Dismiss navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside>
        <button className="brand" onClick={() => go(0)}>
          <svg viewBox="0 0 40 40" fill="currentColor" stroke="none">
            <path d="M1 33 15 6h6L7 33zm10 0L25 6h6L17 33zm10 0 9-17 8 17z" />
          </svg>
          <b>LeanMath</b>
        </button>
        <nav>
          <div className="cap">Workspace</div>
          {[0, 1, 2, 3].map(nav)}
          <div className="cap">Resources</div>
          {[4, 5].map(nav)}
          {compact && <div className="compactTasks">{nav(6)}</div>}
          <div className="queue">
            <button className="cap" aria-label="Left to solve" onClick={() => go(6)}>
              Left to solve <span className="count">{queue.length}</span>
            </button>
            {queue.slice(0, 3).map(({ text, i, v }) => (
              <button className="problem" key={v.id + i} title={text} onClick={() => go(6, v)}>
                <Circle />
                <span>{text}</span>
              </button>
            ))}
            <button className="link" onClick={() => go(6)}>
              View all <ArrowRight />
            </button>
          </div>
        </nav>
        <div className="sidebottom">
          {nav(7)}
          <div className="identity">
            <span>LM</span>
            <div>
              <b>{demo ? 'Demo workspace' : 'Local workspace'}</b>
              <small>Lean 4.37.0</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="main">
        <header>
          {demo && (
            <form action="/logout" method="post">
              <button type="submit">Sign out</button>
            </form>
          )}
          <button
            className="icon desktop"
            aria-label="Toggle sidebar"
            onClick={() => setCompact(!compact)}
          >
            <PanelLeft />
          </button>
          <button className="icon hamburger" aria-label="Menu" onClick={() => setMobile(true)}>
            <Menu />
          </button>
          <span className="divider" />
          <button className="crumb" onClick={() => go(0)}>
            Workspace
          </button>
          <ChevronRight className="chev" />
          <strong>{titles[page]}</strong>
          <button className="find" onClick={() => popup('Search workspace')}>
            <Search />
            <span>Search</span>
            <kbd>Ctrl K</kbd>
          </button>
          {theme.toggle}
          <button className="icon help" aria-label="Help" onClick={() => popup('Workspace guide')}>
            <CircleHelp />
          </button>
        </header>
        <main
          className={page === 1 && m === 7 ? 'canvasPage' : page === 2 ? 'verificationPage' : ''}
        >
          <div className="row heading">
            {page === 1 && m === 7 ? (
              <>
                <h1>Probability graph</h1>
                {picker}
                {origin && problem && (
                  <button className="plain taskOrigin" onClick={() => go(6, origin)}>
                    {problem.done ? <CheckCircle2 /> : <CircleDashed />}
                    {problem.text}
                    <ArrowUpRight />
                  </button>
                )}
              </>
            ) : (
              <h1>{titles[page]}</h1>
            )}
            {page === 0 ? (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  disabled={busy}
                  onClick={() => {
                    const id = 'bayes-demo'
                    const existing = projects.find((q) => q.id === id && q.model === 7)
                    if (existing) go(1, existing)
                    else
                      add({
                        id: projects.some((q) => q.id === id) ? crypto.randomUUID() : id,
                        name: 'Bayes · worked example',
                        model: 7,
                        circuit: bayesGraph(),
                        args: [],
                        tasks: [],
                        changed: Date.now(),
                        notes:
                          'Follow the three inputs to the Bayes update. Inspect the proof to check the posterior of 4/7.',
                        checked: false,
                      })
                  }}
                >
                  <Play />
                  Try Bayes
                </button>
                <button className="black" onClick={() => create()}>
                  <Plus />
                  New project
                </button>
              </div>
            ) : (
              [1, 2, 4, 6].includes(page) && !(page === 1 && m === 7) && picker
            )}
          </div>
          {error && !modal && <div role="alert">{error}</div>}
          {message && <p role="status">{message}</p>}
          {page === 0 && (
            <>
              {pin && (
                <section className="hero">
                  <div className="copy">
                    <div className="eyebrow">
                      <Pin />
                      Pinned project
                    </div>
                    <h2>{pin.name}</h2>
                    <p>{pin.notes || models[pin.model].note}</p>
                    <button onClick={() => go(1, pin)}>
                      Open project <ArrowUpRight />
                    </button>
                  </div>
                  <div className="art">
                    <Graph
                      model={pin.model}
                      args={pin.args}
                      steps={pin.steps}
                      circuit={pin.circuit}
                    />
                  </div>
                </section>
              )}
              <div className="row subhead">
                <h2>
                  {filter === 'All' ? 'All projects' : filter}{' '}
                  <span className="count">{shown.length}</span>
                </h2>
                <div className="controls">
                  <button className="filter" onClick={() => popup('Filter projects')}>
                    <SlidersHorizontal />
                    Filter{filter !== 'All' ? ' · 1' : ''}
                  </button>
                  <div className="switch">
                    {[List, LayoutGrid].map((Icon, i) => (
                      <button
                        key={i}
                        aria-label={i ? 'Grid view' : 'List view'}
                        aria-pressed={grid === !!i}
                        onClick={() => setGrid(!!i)}
                      >
                        <Icon />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {!shown.length ? (
                empty
              ) : grid ? (
                <div className="cards">
                  {shown.map((v) => (
                    <article key={v.id}>
                      <div className="row">
                        {preview(v)}
                        {menu(v)}
                      </div>
                      <button className="cardname" onClick={() => go(1, v)}>
                        {v.name}
                      </button>
                      <p>{v.notes}</p>
                      <button
                        className="evidence"
                        aria-label={status(v, proven(v)) + ' · Inspect ' + v.name}
                        onClick={() => go(2, v)}
                      >
                        <Badge p={v} proven={proven(v)} />
                      </button>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="table" role="table" aria-label="Projects">
                  <div className="tr thead" role="row">
                    <span>Project name</span>
                    <span>Category</span>
                    <span>Status</span>
                    <button onClick={() => setOld(!old)}>
                      Modified <ArrowDown style={{ transform: old ? 'rotate(180deg)' : '' }} />
                    </button>
                    <span />
                  </div>
                  {shown.map((v) => (
                    <div key={v.id} className="tr" role="row">
                      <button className="project" onClick={() => go(1, v)}>
                        {preview(v)}
                        <b>{v.name}</b>
                        {v.id === db.pin && <Pin />}
                      </button>
                      <span>{models[v.model].type}</span>
                      <span>
                        <button
                          className="evidence"
                          aria-label={status(v, proven(v)) + ' · Inspect ' + v.name}
                          onClick={() => go(2, v)}
                        >
                          <Badge p={v} proven={proven(v)} />
                        </button>
                      </span>
                      <span>{date(v)}</span>
                      {menu(v)}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {[1, 2, 4, 6].includes(page) && !p && empty}
          {page === 1 && p && m === 7 && draft.length > 0 && (
            <Canvas
              key={p.id}
              graph={draft}
              saved={db.templates ?? []}
              project={p}
              setGraph={setDraft}
              dirty={graphDirty}
              rev={db.rev}
              busy={busy}
              save={() => update(p, { circuit: draft, checked: false })}
              focus={focus}
              open={(i, node) => go(i, { ...p, circuit: draft }, true, node)}
              create={() => create(7)}
            />
          )}
          {page === 1 && p && m !== 7 && (
            <div className="columns">
              <section>
                <div className="row">
                  <h2>{model.name}</h2>
                  <button onClick={() => create(7)}>
                    <Blocks />
                    New graph
                  </button>
                  <button className="plain" onClick={() => go(3)}>
                    Blueprints <ArrowRight />
                  </button>
                </div>
                <Formula i={m} />
                <p>{model.note}</p>
                {model.params.map((s, i) => (
                  <label key={s}>
                    {s}
                    <input
                      type="number"
                      step="any"
                      value={inputs[i] ?? ''}
                      onChange={(e) => {
                        setMessage('')
                        setInputs(inputs.map((q, j) => (j === i ? e.target.value : q)))
                      }}
                    />
                  </label>
                ))}
                {m === 6 && (
                  <Steps
                    steps={steps}
                    onChange={(s) => {
                      setSteps(s)
                      setMessage('')
                    }}
                  />
                )}
                <label>
                  Research notes
                  <textarea
                    rows={3}
                    maxLength={5000}
                    value={notes}
                    onChange={(e) => {
                      setNotes(e.target.value)
                      setMessage('')
                    }}
                  />
                </label>
                <div className="actions">
                  <button disabled={!dirty} onClick={() => go(1, p, true)}>
                    <RotateCcw />
                    Reset
                  </button>
                  <button
                    className="black"
                    disabled={busy || out === null || !dirty}
                    onClick={() => saveEditor(1)}
                  >
                    Save changes
                  </button>
                </div>
              </section>
              <div className="stack">
                <section>
                  <div className="eyebrow">Live preview</div>
                  {m === 6 ? (
                    <Trace seed={args[0]} steps={steps} />
                  ) : out === null ? (
                    <p role="alert">
                      Enter valid values within the model domain. Inputs are limited to a magnitude
                      of one million.
                    </p>
                  ) : (
                    <>
                      <Graph model={m} args={args} />
                      <div className="row">
                        <span>{model.type === 'Continuous' ? 'Density' : 'Probability'}</span>
                        <strong className="number">{format(out)}</strong>
                      </div>
                      <p>
                        Shape preview ·{' '}
                        {m === 0
                          ? 'Standard axes, correlation limited to ±0.98 for display.'
                          : m === 1 && args[0] > 80
                            ? 'Sampled at 81 points.'
                            : 'Scaled to fit.'}
                      </p>
                    </>
                  )}
                  <button
                    disabled={out === null || busy}
                    onClick={() => (dirty ? saveEditor(2) : go(2))}
                  >
                    <ShieldCheck />
                    {dirty ? 'Save and verify' : 'Open verifier'}
                  </button>
                  <button
                    className="plain"
                    style={{ marginTop: 18 }}
                    disabled={busy || out === null}
                    onClick={() => (dirty ? saveEditor(4) : go(4))}
                  >
                    <Cpu />
                    {dirty ? 'Save and optimize' : 'Inspect optimization'} <ArrowRight />
                  </button>
                </section>
                <section>
                  <h2>Left to solve</h2>
                  {tasks(p)}
                  {field}
                </section>
              </div>
            </div>
          )}
          {page === 2 && p && (
            <>
              <Engine
                key={p.id}
                project={p}
                rev={db.rev}
                focus={focus}
                edit={(node) => go(1, p, false, node)}
                open={() => go(4)}
              />
              <div className="columns">
                <section>
                  <div className="eyebrow">Numerical verification</div>
                  <h2>{p.name}</h2>
                  <Formula i={m} />
                  {model.params.map((s, i) => (
                    <div className="line" key={s}>
                      <span>{s}</span>
                      <b>{p.args[i]}</b>
                    </div>
                  ))}
                  <div className="actions">
                    <button onClick={() => go(1)}>
                      <ArrowLeft />
                      Edit
                    </button>
                    <button
                      className="black"
                      disabled={busy}
                      onClick={() => {
                        const ok = checks(m, p.args, p.steps, p.circuit).every((t) => t.pass)
                        update(p, { checked: ok }, () =>
                          setMessage(
                            ok
                              ? 'All numerical checks passed.'
                              : 'Some checks failed. Review parameters.',
                          ),
                        )
                      }}
                    >
                      <Play />
                      Run checks
                    </button>
                  </div>
                </section>
                <section>
                  <h2>Check results</h2>
                  <p>
                    These tests evaluate the saved inputs using floating-point arithmetic. Passing
                    them does not establish a formal proof.
                  </p>
                  {checks(m, p.args, p.steps, p.circuit).map((t) => (
                    <div key={t.name} className="line">
                      <span>{t.name}</span>
                      <b>
                        {p.checked || message.startsWith('Some checks')
                          ? t.pass
                            ? 'Passed'
                            : 'Failed'
                          : 'Pending'}
                      </b>
                    </div>
                  ))}
                  <p>
                    Identity tolerance is 10⁻⁹ times the larger of one and the compared magnitudes.
                  </p>
                  <button onClick={() => source(p)}>
                    <Download />
                    {m === 1 ? 'Export Lean experiment' : 'Export model JSON'}
                  </button>
                  {m === 1 && (
                    <p>
                      Save Experiment.lean in Project and run{' '}
                      <code>lake env lean Experiment.lean</code> to compute the exact rational mass.
                    </p>
                  )}
                </section>
              </div>
            </>
          )}
          {page === 3 && (
            <Blueprints
              initial={focus}
              saved={db.templates ?? []}
              busy={busy}
              add={add}
              remove={(id) =>
                commit({ ...db, templates: db.templates?.filter((s) => s.id !== id) }, () =>
                  setMessage('Saved blueprint removed'),
                )
              }
            />
          )}
          {page === 5 && (
            <>
              <input
                className="searchfield"
                value={query}
                placeholder="Find a formula or theorem"
                aria-label="Filter library"
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="cards library">
                {models.map(
                  (item, i) =>
                    (item.name + ' ' + item.type + ' ' + item.note)
                      .toLowerCase()
                      .includes(query.toLowerCase()) && (
                      <article key={i}>
                        <div className="eyebrow">{item.type}</div>
                        <h2>{item.name}</h2>
                        <Formula i={i} />
                        <p>{item.note}</p>
                        <div className="row">
                          <button
                            onClick={() =>
                              go(
                                3,
                                p,
                                false,
                                [
                                  'bivariate',
                                  'binomial',
                                  'poisson',
                                  'bayes',
                                  'normal',
                                  'geometric',
                                  'pipeline',
                                  'posterior',
                                ][i],
                              )
                            }
                          >
                            Open blueprint
                            <ArrowRight />
                          </button>
                          {page === 5 && (
                            <span className="eyebrow" title={rewrites[i][3]}>
                              Lean ·{' '}
                              {
                                [
                                  'jointCorrect',
                                  'binCorrect',
                                  'poissonCorrect',
                                  'bayesCorrect',
                                  'normalCorrect',
                                  'geomCorrect',
                                  'Event.sound',
                                  'Event.sound',
                                ][i]
                              }
                            </span>
                          )}
                        </div>
                        <div className="row">
                          {page === 5 && (
                            <a
                              target="_blank"
                              rel="noreferrer"
                              href={'https://mathworld.wolfram.com/' + item.source + '.html'}
                            >
                              MathWorld <ArrowUpRight />
                            </a>
                          )}
                        </div>
                      </article>
                    ),
                )}
              </div>
              {!models.some((item) =>
                (item.name + ' ' + item.type + ' ' + item.note)
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              ) && <p>No matching entries.</p>}
            </>
          )}
          {page === 4 && p && (
            <>
              <Engine
                full
                key={p.id}
                project={p}
                rev={db.rev}
                edit={() => go(1)}
                open={() => go(2)}
              />
              <section>
                <div className="row" style={{ flexWrap: 'wrap' }}>
                  <h2>Workspace tools</h2>
                  <button onClick={() => create(6)}>
                    <Plus />
                    New event pipeline
                  </button>
                </div>
                <p>
                  Run floating-point checks across all saved algorithms without altering formal
                  proof status.
                </p>
                <button
                  onClick={() => {
                    const start = performance.now(),
                      ok = projects.filter((q) =>
                        checks(q.model, q.args, q.steps, q.circuit).every((t) => t.pass),
                      ).length
                    setMessage(
                      ok +
                        ' of ' +
                        projects.length +
                        ' numerical suites passed in ' +
                        (performance.now() - start).toFixed(2) +
                        ' ms.',
                    )
                    window.scrollTo(0, 0)
                  }}
                >
                  <Play />
                  Check all projects
                </button>
              </section>
            </>
          )}
          {page === 6 && p && (
            <>
              <section>
                <div className="row">
                  <h2>{p.name}</h2>
                  <button onClick={() => go(1)}>
                    Open project <ArrowUpRight />
                  </button>
                </div>
                {tasks(p)}
                {field}
              </section>
              <div className="subhead">
                <h2>Other projects</h2>
              </div>
              {projects
                .filter((v) => v.id !== p.id && v.tasks.length > 0)
                .map((v) => (
                  <section className="other" key={v.id}>
                    <button className="plain" onClick={() => go(6, v)}>
                      {v.name} <ArrowUpRight />
                    </button>
                    {tasks(v)}
                  </section>
                ))}
              {!projects.some((v) => v.id !== p.id && v.tasks.length > 0) && (
                <p>No problems in other projects.</p>
              )}
            </>
          )}
          {page === 7 && (
            <section>
              <h2>{demo ? 'Demo workspace' : 'Local workspace'}</h2>
              {theme.settings}
              {!demo && <Brain />}
              <p>
                {demo
                  ? 'This demo has an isolated workspace and worker. Sign out when finished.'
                  : 'Projects and checks stay in LeanMath/local/workspace. This installation is for one trusted user.'}
              </p>
              <div className="line">
                <span>Lean toolchain</span>
                <b>4.37.0</b>
              </div>
              <div className="line">
                <span>Mathlib</span>
                <b>4.37.0</b>
              </div>
              <div className="line">
                <span>Studio</span>
                <b>0.4.0</b>
              </div>
              <div className="actions">
                <button
                  onClick={() => download('leanmath-workspace.json', JSON.stringify(db, null, 2))}
                >
                  <Download />
                  Export workspace
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
      {modal && (
        <Dialog title={modal} close={() => setModal('')}>
          {error && <p role="alert">{error}</p>}
          {modal === 'New project' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (name.trim())
                  add({
                    name: name.trim(),
                    model: blue,
                    args: models[blue].init,
                    ...(blue === 6 ? { steps: starter } : {}),
                    ...(blue === 7 ? { circuit: preset(template) } : {}),
                    id: crypto.randomUUID(),
                    changed: Date.now(),
                    checked: false,
                    notes: '',
                    tasks: [],
                  })
              }}
            >
              <label>
                Project name
                <input
                  placeholder="Name your research project"
                  required
                  maxLength={88}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                Starting blueprint
                <select value={blue} onChange={(e) => setBlue(Number(e.target.value))}>
                  {models.map((q, i) => (
                    <option key={i} value={i}>
                      {q.name}
                    </option>
                  ))}
                </select>
              </label>
              {blue === 7 ? (
                <label>
                  Graph template
                  <select value={template} onChange={(e) => setTemplate(e.target.value)}>
                    <option value="blank">Blank canvas</option>
                    <option value="bayes">Bayesian inference</option>
                    <option value="mixture">Weighted mixture</option>
                    <option value="reliability">Reliability trials</option>
                  </select>
                </label>
              ) : (
                <Formula i={blue} />
              )}
              <p>{models[blue].note}</p>
              <div className="actions">
                <button type="button" onClick={() => setModal('')}>
                  Cancel
                </button>
                <button disabled={!name.trim() || busy} className="black">
                  Create project <ArrowRight />
                </button>
              </div>
            </form>
          )}
          {modal === 'Search workspace' && (
            <>
              <input
                ref={(n) => n?.focus()}
                aria-label="Search workspace"
                value={query}
                placeholder="Search projects, problems or pages"
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="results">
                {[
                  ...projects.map((v) => ({ s: v.name, i: 1, v })),
                  ...queue.map((t) => ({ s: t.text, i: 6, v: t.v })),
                  ...titles.map((s, i) => ({ s, i, v: p })),
                  ...collection(db.templates).map((b) => ({
                    s: 'Blueprint · ' + b.name,
                    i: 3,
                    v: p,
                    slug: b.id,
                  })),
                ]
                  .filter((t) => t.s.toLowerCase().includes(query.toLowerCase()))
                  .map((item, j) => (
                    <button
                      key={j}
                      onClick={() => {
                        setQuery('')
                        go(item.i, item.v, false, 'slug' in item ? String(item.slug) : '')
                      }}
                    >
                      {item.s}
                      <ChevronRight />
                    </button>
                  ))}
                <p className="noresults">No matching entries.</p>
              </div>
            </>
          )}
          {modal === 'Filter projects' && (
            <div className="results">
              {['All', 'In progress', 'Lean verified', 'Numerical', 'Draft'].map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setFilter(t)
                    setModal('')
                  }}
                >
                  {t}
                  {filter === t && <Check />}
                </button>
              ))}
            </div>
          )}
          {modal === 'Project actions' && p && (
            <div className="results">
              <p>{p.name}</p>
              <button
                disabled={busy}
                onClick={() => {
                  try {
                    if ((db.templates?.length ?? 0) >= 100)
                      throw Error(
                        'Remove a saved blueprint before adding another. The limit is 100.',
                      )
                    const b = snapshot(p)
                    commit({ ...db, templates: [b, ...(db.templates ?? [])] }, () =>
                      go(3, p, true, b.id),
                    )
                  } catch (e) {
                    setError((e as Error).message)
                  }
                }}
              >
                Save as blueprint
                <Blocks />
              </button>
              <button onClick={() => go(1)}>
                Edit model
                <Blocks />
              </button>
              <button
                onClick={() => {
                  setName(p.name)
                  popup('Rename project')
                }}
              >
                Rename
                <FileText />
              </button>
              {p.id !== db.pin && (
                <button
                  disabled={busy}
                  onClick={() => commit({ ...db, pin: p.id }, () => setModal(''))}
                >
                  Pin project
                  <Pin />
                </button>
              )}
              <button
                disabled={busy}
                onClick={() =>
                  add({
                    ...p,
                    id: crypto.randomUUID(),
                    name: p.name.slice(0, 80) + ' copy',
                    changed: Date.now(),
                  })
                }
              >
                Duplicate
                <Copy />
              </button>
              <button onClick={() => popup('Delete project')}>
                Delete
                <Trash2 />
              </button>
            </div>
          )}
          {modal === 'Rename project' && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (name.trim()) update(p, { name: name.trim() }, () => setModal(''))
              }}
            >
              <input
                aria-label="Project name"
                maxLength={88}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button className="black" disabled={!name.trim() || busy}>
                Save name
              </button>
            </form>
          )}
          {modal === 'Delete project' && (
            <>
              <p>Delete “{p.name}” and its open problems? This cannot be undone.</p>
              <button
                disabled={busy}
                className="black"
                onClick={() => {
                  const other = projects
                      .filter((v) => v.id !== p.id)
                      .map((q) => ({
                        ...q,
                        tasks: q.tasks.map((t) =>
                          t.solution === p.id ? { text: t.text, done: false } : t,
                        ),
                      })),
                    pin = db.pin === p.id ? other[0]?.id || '' : db.pin
                  commit({ ...db, projects: other, pin }, () => {
                    setId(pin)
                    setModal('')
                  })
                }}
              >
                Delete project
              </button>
            </>
          )}
          {modal === 'Workspace guide' && (
            <>
              <h3>Build a graph</h3>
              <p>
                Create a Probability graph from New project. Press A for the node library or
                right-click to place a node. Connect pins by dragging or choose inputs in the
                inspector. F fits the graph, Ctrl + S saves and Ctrl + Z undoes. Select Verify in
                Lean to check the saved result.
              </p>
              <h3>Start with a blueprint</h3>
              <p>
                Choose a probability model, adjust its inputs, then save and run numerical checks.
                The starter projects are editable examples. Pin any project from its actions menu.
              </p>
              <h3>Track a proof</h3>
              <p>
                Add open questions under Left to solve. Resolving a question records your progress.
                It does not certify the proof. A Numerical badge means a parameter check passed.
                Lean verified means the latest matching run passed the kernel check. Select a badge
                to inspect it.
              </p>
              <h3>Work in Lean</h3>
              <p>
                Open LeanMathEngine to compare calculation plans and verify a generated theorem.
                Each certificate applies to one saved model. Numerical checks are separate. Export
                the source to reproduce a proof in Open LeanMath.cmd.
              </p>
              <button
                onClick={() => {
                  setQuery('')
                  go(3)
                }}
              >
                Explore blueprints <ArrowRight />
              </button>
            </>
          )}
        </Dialog>
      )}
    </div>
  )
}
