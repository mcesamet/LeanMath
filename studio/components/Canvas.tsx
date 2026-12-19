'use client'
import { InsertBlueprint } from './Blueprints'
import { useState, useEffect, useRef, useMemo } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Handle,
  Position,
  useReactFlow,
  useViewport,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  Plus,
  Minus,
  Maximize,
  Undo2,
  Redo2,
  Workflow,
  Save,
  ShieldCheck,
  GitFork,
  SquareFunction,
  CircleDot,
  Target,
  Copy,
  Trash2,
  X,
  Search,
  Download,
  Upload,
  Check,
  Cpu,
  ScanLine,
  ArrowUpRight,
  Scissors,
  ChevronDown,
  Waypoints,
  LoaderCircle,
} from 'lucide-react'
import {
  make,
  catalog,
  repeats,
  analyze,
  structure,
  ordered,
  arrange,
  wire,
  type Kind,
  type Circuit,
  type Block,
} from '../lib/circuit'
import { compile } from '../lib/algorithm'
import type { Project } from '../lib/models'
import type { Snapshot } from '../lib/records'
import './canvas.css'
import { Developer } from './Developer'
import { Brain } from './Brain'
import { mark } from './Verifier'
import { review, type Verdict } from '../lib/verification'
type FlowNode = Node<
  Block & { verdict: Verdict; exact?: string; issue?: string; inactive: boolean },
  'math'
>
const nameOf = (n: Block) => n.label || catalog[n.op].title
const symbol = (op: Kind) =>
  op === 'atom'
    ? CircleDot
    : op === 'result'
      ? Target
      : op === 'posterior' || op === 'blend'
        ? GitFork
        : SquareFunction
const groups: [string, Kind[]][] = [
  ['Inputs', ['atom']],
  ['Event logic', ['flip', 'both', 'either']],
  ['Inference', ['posterior', 'blend']],
  ['Repeated trials', ['every', 'anyOf']],
]
const message = (e: unknown) => (e instanceof Error ? e.message : String(e))
function MathBlock({ data: n, selected }: NodeProps<FlowNode>) {
  const op = n.op,
    def = catalog[op],
    Icon = symbol(op),
    Badge = mark(n.verdict)
  return (
    <div
      className={['mathBlock', op, selected ? 'chosen' : '', n.inactive ? 'scratch' : ''].join(' ')}
      title={n.issue || def.hint}
    >
      <div className="blockTitle">
        <Icon />
        <strong>{nameOf(n)}</strong>
        {repeats(op) && <b>×{n.value}</b>}
        <span className="nodeVerdict" title={n.verdict} aria-label={n.verdict}>
          <Badge />
        </span>
      </div>
      {def.ports.map((title, i) => (
        <div className="port" key={title}>
          <Handle
            position={Position.Left}
            type="target"
            id={String(i)}
            className={n.inputs[i] ? 'wired' : ''}
          />
          {title}
        </div>
      ))}
      <div className="reading">
        <span>{op === 'atom' ? String(n.value) : op === 'result' ? 'Exact' : 'P'}</span>
        <b title={n.exact || n.issue}>{n.exact ?? 'Check input'}</b>
        {op !== 'result' && (
          <Handle position={Position.Right} type="source" id="out" className="wired" />
        )}
      </div>
    </div>
  )
}
function NumberField({ item, onValue }: { item: Block; onValue: (v: number) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const field = ref.current
    if (field && field.valueAsNumber !== item.value) field.value = String(item.value)
  }, [item.value])
  return (
    <input
      ref={ref}
      type="number"
      min={item.op === 'atom' ? 0 : 1}
      max={item.op === 'atom' ? 1 : 64}
      step={item.op === 'atom' ? 'any' : 1}
      defaultValue={item.value}
      onChange={(e) => {
        if (Number.isFinite(e.target.valueAsNumber)) onValue(e.target.valueAsNumber)
      }}
      onBlur={(e) => {
        e.target.value = String(item.value)
      }}
    />
  )
}
const nodeTypes = { math: MathBlock }
type Props = {
  saved: import('../lib/blueprints').Snapshot[]
  project: Project
  graph: Circuit
  setGraph: (v: Circuit) => void
  dirty: boolean
  rev: string
  busy: boolean
  save: () => Promise<string | undefined>
  focus?: string
  open: (i: number, node?: string) => void
  create: () => void
}
export default function Canvas(props: Props) {
  return (
    <ReactFlowProvider>
      <Editor {...props} />
    </ReactFlowProvider>
  )
}
function Editor({
  saved: templates,
  project,
  graph,
  setGraph,
  dirty,
  rev,
  busy,
  save,
  open,
  create,
  focus,
}: Props) {
  const flow = useReactFlow<FlowNode>(),
    { zoom } = useViewport()
  const stage = useRef<HTMLDivElement>(null),
    file = useRef<HTMLInputElement>(null)
  const [selected, select] = useState(
    graph.find((n) => n.id === focus)?.id ??
      graph.find((n) => n.op === 'posterior')?.id ??
      graph[0].id,
  )
  const [edge, highlight] = useState(''),
    [tab, setTab] = useState('Inspector')
  const [library, show] = useState(false),
    [search, find] = useState(''),
    [notice, tell] = useState('')
  const insertAt = useRef<{ x: number; y: number } | null>(null)
  const [past, undoList] = useState<Circuit[]>([]),
    [future, redoList] = useState<Circuit[]>([])
  const [snapshot, status] = useState<Snapshot>(),
    [submitting, submit] = useState(false),
    [tick, refresh] = useState(0)
  const a = useMemo(() => analyze(graph), [graph]),
    item = graph.find((n) => n.id === selected)
  const src = useMemo(() => {
    try {
      return compile({ ...project, circuit: graph })
    } catch {
      return ''
    }
  }, [graph, project])
  const saved = useMemo(() => {
    try {
      return compile(project)
    } catch {
      return ''
    }
  }, [project])
  const record =
    src && src === saved
      ? snapshot?.history.find((r) => r.current && (!r.source || r.source === src))
      : undefined
  const pending = submitting || record?.status === 'queued' || record?.status === 'running'
  const verified = record?.status === 'verified' && record.source === src
  useEffect(() => {
    let closed = false
    async function load() {
      try {
        const r = await fetch('/api/engine?project=' + encodeURIComponent(project.id), {
          cache: 'no-store',
        })
        if (!r.ok) throw Error()
        const d = await r.json()
        if (!closed) status(d)
      } catch {
        if (!closed) status(undefined)
      }
    }
    void load()
    const timer = setInterval(load, pending ? 1200 : 7000)
    return () => {
      closed = true
      clearInterval(timer)
    }
  }, [project.id, rev, tick, pending])
  const edges = graph.flatMap((b) =>
    b.inputs.flatMap((source, i) => {
      if (!source) return []
      const id = b.id + ':' + i
      return [
        {
          id,
          source,
          sourceHandle: 'out',
          target: b.id,
          targetHandle: String(i),
          selected: id === edge,
          style: {
            stroke:
              id === edge ? 'var(--ink)' : a.live.has(b.id) ? 'var(--secondary)' : 'var(--edge)',
            strokeWidth: id === edge ? 3.5 : 1.8,
            strokeDasharray: a.live.has(b.id) ? undefined : '5 4',
          },
        },
      ]
    }),
  )
  const link = edges.find((e) => e.id === edge)
  // Controlled nodes must retain dimensions across proof polling, zoom and selection.
  // These measurements belong to the viewport and never enter the saved graph.
  const [sizes, setSizes] = useState(() => new Map<string, FlowNode['measured']>())
  const feedback = useMemo(
    () =>
      new Map(
        review(
          { ...project, circuit: graph },
          record,
          src !== saved || (!!snapshot?.history.length && !record),
        ).nodes.map((x) => [x.id, x.state]),
      ),
    [project, graph, record, src, saved, snapshot?.history.length],
  )
  const nodes = useMemo<FlowNode[]>(
    () =>
      graph.map((n) => ({
        measured: sizes.get(n.id),
        type: 'math',
        id: n.id,
        selected: n.id === selected,
        position: { x: n.x, y: n.y },
        data: {
          ...n,
          exact: a.values.get(n.id)?.exact,
          issue: a.issues.get(n.id),
          inactive: !a.live.has(n.id),
          verdict: feedback.get(n.id) ?? 'Ready',
        },
        ariaLabel: nameOf(n),
      })),
    [graph, a, selected, sizes, feedback],
  )
  function pick(id: string) {
    select(id)
    highlight('')
    setTab('Inspector')
    show(false)
  }
  function snapshotEdit() {
    undoList((v) => [...v.slice(-79), graph])
    redoList([])
    tell('')
  }
  function edit(next: Circuit) {
    try {
      ordered(structure(next))
      snapshotEdit()
      setGraph(next)
      return true
    } catch (e) {
      tell(message(e))
      return false
    }
  }
  function undo() {
    if (past.length) {
      redoList([graph, ...future])
      setGraph(past[past.length - 1])
      undoList(past.slice(0, -1))
      tell('')
    }
  }
  function redo() {
    if (future.length) {
      undoList([...past, graph])
      setGraph(future[0])
      redoList(future.slice(1))
      tell('')
    }
  }
  function fit() {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => void flow.fitView({ padding: 32, maxZoom: 1.25, duration: 240 })),
    )
  }
  function patch(n: Block, p: Partial<Block>) {
    edit(graph.map((b) => (b.id === n.id ? { ...b, ...p } : b)))
  }
  function connect(from: string, to: string, slot: number) {
    try {
      edit(wire(graph, from, to, slot))
      pick(to)
    } catch (e) {
      tell(message(e))
    }
  }
  function remove() {
    if (link) {
      connect('', link.target, Number(link.targetHandle))
      return
    }
    if (!item || item.op === 'result') return
    edit(
      graph
        .filter((n) => n.id !== item.id)
        .map((n) => ({ ...n, inputs: n.inputs.map((i) => (i === item.id ? '' : i)) })),
    )
    pick('')
  }
  function add(op: Kind, clone?: Block, at = insertAt.current) {
    if (op === 'result' || !Object.hasOwn(catalog, op)) return
    const box = stage.current!.getBoundingClientRect()
    const pos =
      at ??
      flow.screenToFlowPosition({ x: box.left + box.width * 0.5, y: box.top + box.height * 0.5 })
    const id = crypto.randomUUID()
    const n = clone
      ? { ...clone, id, x: clone.x + 40, y: clone.y + 40 }
      : make(id, op, Math.round(pos.x) - 99, Math.round(pos.y) - 45)
    if (!clone) n.label = catalog[op].title + ' ' + (graph.filter((b) => b.op === op).length + 1)
    if (!at && !clone) {
      const out = graph.find((b) => b.op === 'result')!
      if (graph.length === 1) {
        n.x = out.x - 295
        n.y = out.y
      }
      while (graph.some((b) => Math.abs(n.x - b.x) < 210 && Math.abs(n.y - b.y) < 145)) {
        n.y += 155
      }
    }
    if (edit([...graph, n])) {
      pick(id)
      if (!at) fit()
    }
  }
  function libraryAt(at: { x: number; y: number } | null) {
    insertAt.current = at
    find('')
    show(true)
  }
  async function action(page: number) {
    submit(true)
    tell('')
    try {
      const revision = dirty ? await save() : rev
      if (!revision) return
      if (page !== -1) {
        open(page, selected)
        return
      }
      const r = await fetch('/api/engine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-LeanMath': 'studio' },
        body: JSON.stringify({ project: project.id, action: 'submit', rev: revision }),
      })
      const response = await r.json()
      if (!r.ok) throw Error(response.error)
      refresh((t) => t + 1)
    } catch (e) {
      tell(message(e))
    } finally {
      submit(false)
    }
  }
  function download() {
    const u = URL.createObjectURL(
      new Blob([JSON.stringify(graph, null, 2)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.href = u
    a.download = project.name + '.graph.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(u), 1000)
  }
  async function upload(f: File) {
    try {
      if (f.size > 65536) throw Error('Graph files must be under 64 KB.')
      const nodes = structure(JSON.parse(await f.text()))
      if (edit(nodes)) {
        pick(nodes[0].id)
        fit()
      }
    } catch (e) {
      tell(message(e))
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector('[role=dialog],dialog[open]')) return
      if (e.key === 'Escape') {
        show(false)
        tell('')
        return
      }
      if ((e.target as HTMLElement).closest('input,textarea,select,[contenteditable]')) return
      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 's':
            e.preventDefault()
            if (dirty && !busy) void save()
            break
          case 'z':
            e.preventDefault()
            if (e.shiftKey) redo()
            else undo()
            break
          case 'y':
            e.preventDefault()
            redo()
            break
          case 'd':
            if (item && item.op !== 'result') {
              e.preventDefault()
              add(item.op, item, null)
            }
            break
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        remove()
      } else if (e.key.toLowerCase() === 'f') fit()
      else if (e.key.toLowerCase() === 'a') libraryAt(null)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const options = graph.filter((n) => n.op !== 'result' && n.id !== selected)
  const iconButton = (label: string, Icon: typeof Plus, fn: () => void, disabled = false) => (
    <button aria-label={label} title={label} disabled={disabled} onClick={fn}>
      <Icon />
    </button>
  )
  return (
    <div className="creator">
      <div className="ctool">
        <button onClick={() => (library ? show(false) : libraryAt(null))}>
          <Plus />
          Add node
          <ChevronDown />
        </button>
        <InsertBlueprint
          graph={graph}
          saved={templates}
          apply={(next, id, connect) => {
            if (edit(next)) {
              pick(id)
              fit()
              tell(
                connect
                  ? 'Blueprint connected to result.'
                  : 'Side branch inserted. Connect it to include it in the proof.',
              )
            }
          }}
        />
        <div className="toolGroup">
          {iconButton('Undo', Undo2, undo, !past.length)}
          {iconButton('Redo', Redo2, redo, !future.length)}
          {iconButton('Auto layout', Workflow, () => {
            edit(arrange(graph))
            fit()
          })}
        </div>
        <div className="toolGroup">
          {iconButton('Import graph', Upload, () => file.current?.click())}
          {iconButton('Export graph', Download, download)}
          <input
            style={{ display: 'none' }}
            hidden
            ref={file}
            type="file"
            accept=".json"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void upload(f)
              e.target.value = ''
            }}
          />
        </div>
        <span className="toolSpace" />
        <Developer
          project={{ ...project, circuit: graph }}
          snapshot={snapshot}
          draft={dirty}
          verify={() => action(-1)}
          disabled={busy || !!pending || !src}
        />
        <button onClick={create}>
          <Plus />
          New graph
        </button>
        <button disabled={busy || !dirty} onClick={() => void save()}>
          {dirty ? <Save /> : <Check />}
          {dirty ? 'Save' : 'Saved'}
        </button>
        <button onClick={() => setTab('Optimize')}>
          <Cpu />
          Optimize
        </button>
        <button className="black" disabled={pending || busy || !src} onClick={() => action(-1)}>
          {pending ? <LoaderCircle /> : <ShieldCheck />}
          {pending ? 'Checking…' : 'Verify in Lean'}
        </button>
      </div>
      <div className="bench">
        <div
          ref={stage}
          className="stage"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const op = e.dataTransfer.getData('application/leanmath') as Kind
            if (op) add(op, undefined, flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }))
          }}
        >
          <ReactFlow<FlowNode>
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 32, maxZoom: 1.25 }}
            minZoom={0.08}
            maxZoom={2.25}
            deleteKeyCode={null}
            onPaneContextMenu={(e) => {
              e.preventDefault()
              libraryAt(flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }))
            }}
            onPaneClick={() => pick('')}
            onNodeClick={(_, n) => pick(n.id)}
            onNodeDragStart={(_, n) => {
              pick(n.id)
              snapshotEdit()
            }}
            onNodesChange={(changes) => {
              const updates = Array.from(changes)
              if (updates.some((c) => c.type === 'dimensions' && c.dimensions)) {
                setSizes((previous) => {
                  const next = new Map(graph.map((n) => [n.id, previous.get(n.id)]))
                  for (const c of updates) {
                    if (c.type === 'dimensions' && c.dimensions) next.set(c.id, c.dimensions)
                  }
                  return next
                })
              }
              if (updates.some((c) => c.type === 'position' && c.position)) {
                const next = [...graph]
                for (const c of updates)
                  if (c.type === 'position' && c.position) {
                    const i = next.findIndex((n) => n.id === c.id)
                    if (i >= 0)
                      next[i] = {
                        ...next[i],
                        x: Math.max(-50000, Math.min(50000, Math.round(c.position.x))),
                        y: Math.max(-50000, Math.min(50000, Math.round(c.position.y))),
                      }
                  }
                setGraph(next)
              }
            }}
            onEdgeClick={(_, e) => {
              pick('')
              highlight(e.id)
            }}
            onConnect={(c) => connect(c.source, c.target, Number(c.targetHandle))}
            connectionLineStyle={{ stroke: 'var(--ink)', strokeWidth: 2 }}
          >
            <Background gap={19} size={1.1} color="var(--grid)" />
          </ReactFlow>
          <div className="canvasMeta">
            {graph.length} nodes <span>·</span> {edges.length} wires
          </div>
          <div className="zoomStrip">
            {iconButton('Zoom out', Minus, () => void flow.zoomOut())}
            <span>{Math.round(zoom * 100)}%</span>
            {iconButton('Zoom in', Plus, () => void flow.zoomIn())}
            {iconButton('Fit graph (F)', Maximize, fit)}
          </div>
          {library && (
            <div className="nodeMenu">
              <div className="searchNode">
                <Search />
                <input
                  autoFocus
                  placeholder="Find a node"
                  value={search}
                  onChange={(e) => find(e.target.value)}
                />
                {iconButton('Close library', X, () => show(false))}
              </div>
              {groups.map(([group, kinds]) => {
                const visible = kinds.filter((k) =>
                  (catalog[k].title + ' ' + catalog[k].hint)
                    .toLowerCase()
                    .includes(search.toLowerCase()),
                )
                return visible.length ? (
                  <div key={group}>
                    <small>{group}</small>
                    {visible.map((k) => {
                      const Icon = symbol(k)
                      return (
                        <button
                          key={k}
                          draggable
                          onDragStart={(e) => e.dataTransfer.setData('application/leanmath', k)}
                          title={catalog[k].hint}
                          onClick={() => add(k)}
                        >
                          <Icon />
                          {catalog[k].title}
                          <Plus />
                        </button>
                      )
                    })}
                  </div>
                ) : null
              })}
              <p>Click to add or drag onto the canvas.</p>
            </div>
          )}
          {notice && (
            <div className="cNotice" role="alert">
              {notice}
              {iconButton('Dismiss', X, () => tell(''))}
            </div>
          )}
        </div>
        <div className="detailsPane">
          <div className="proofCard">
            <div className="row">
              <small>Result</small>
              <span className="proofLabel">
                {verified ? <ShieldCheck /> : <CircleDot />}
                {verified
                  ? 'Lean verified'
                  : pending
                    ? 'Checking'
                    : record?.status === 'failed'
                      ? 'Proof failed'
                      : src
                        ? 'Preview'
                        : 'Incomplete'}
              </span>
            </div>
            {a.result ? (
              <>
                <div className="exactRead" title={a.result.exact}>
                  {a.result.exact}
                </div>
                <div className="row decRead">
                  <span>≈ {a.result.num.toFixed(8)}</span>
                  <b>{(a.result.num * 100).toFixed(2)}%</b>
                </div>
                <div className="scaleTrack">
                  <div style={{ width: a.result.num * 100 + '%' }} />
                </div>
              </>
            ) : (
              <p>{a.error}</p>
            )}
            <div className="row">
              <button disabled={busy || submitting} onClick={() => action(2)}>
                Verifier <ArrowUpRight />
              </button>
              <button disabled={busy || submitting} onClick={() => action(4)}>
                LeanMathEngine <ArrowUpRight />
              </button>
            </div>
          </div>
          <div className="ctabs">
            {['Inspector', 'Trace', 'Optimize', 'Astra'].map((t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>
          <div className="cpanel">
            {tab === 'Astra' && (
              <Brain
                design
                context={JSON.stringify(
                  graph.map((n, i) => ({
                    index: i,
                    op: n.op,
                    value: n.value,
                    inputs: n.inputs.map((id) => graph.findIndex((b) => b.id === id)),
                  })),
                )}
                apply={(next) => {
                  if (edit(next)) {
                    pick(next[0].id)
                    fit()
                  }
                }}
              />
            )}
            {tab === 'Inspector' &&
              (item ? (
                <div key={item.id}>
                  <div className="row">
                    <b>{catalog[item.op].title}</b>
                    {item.op !== 'result' && (
                      <div className="toolGroup">
                        {iconButton('Duplicate node', Copy, () => add(item.op, item, null))}
                        {iconButton('Delete node', Trash2, remove)}
                      </div>
                    )}
                  </div>
                  <p>{catalog[item.op].hint}</p>
                  <button
                    className="proofLink"
                    disabled={busy || submitting}
                    onClick={() => action(2)}
                  >
                    <ShieldCheck />
                    {feedback.get(item.id)} · Inspect proof
                    <ArrowUpRight />
                  </button>
                  {a.issues.has(item.id) && <strong>{a.issues.get(item.id)}</strong>}
                  {!a.live.has(item.id) && (
                    <p>Outside the result path. Excluded from verification.</p>
                  )}
                  <label>
                    Node name
                    <input
                      value={item.label}
                      placeholder={catalog[item.op].title}
                      maxLength={48}
                      onChange={(e) => patch(item, { label: e.target.value })}
                    />
                  </label>
                  {(item.op === 'atom' || repeats(item.op)) && (
                    <label>
                      {item.op === 'atom' ? 'Probability' : 'Trials'}
                      <NumberField item={item} onValue={(value) => patch(item, { value })} />
                    </label>
                  )}
                  {catalog[item.op].ports.map((title, i) => (
                    <label key={title}>
                      {title}
                      <select
                        value={item.inputs[i]}
                        onChange={(e) => connect(e.target.value, item.id, i)}
                      >
                        <option value="">Disconnected</option>
                        {options.map((n) => (
                          <option key={n.id} value={n.id}>
                            #{graph.indexOf(n) + 1} {nameOf(n)} · {a.values.get(n.id)?.exact ?? '?'}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                  {a.values.get(item.id)?.evidence && (
                    <div className="line">
                      <span>Evidence</span>
                      <code>{a.values.get(item.id)?.evidence}</code>
                    </div>
                  )}
                  <div className="line">
                    <span>Node value</span>
                    <code>{a.values.get(item.id)?.exact ?? '—'}</code>
                  </div>
                </div>
              ) : link ? (
                <>
                  <b>Selected wire</b>
                  <p>
                    {nameOf(graph.find((n) => n.id === link.source)!)} →{' '}
                    {nameOf(graph.find((n) => n.id === link.target)!)} ·{' '}
                    {
                      catalog[graph.find((n) => n.id === link.target)!.op].ports[
                        Number(link.targetHandle)
                      ]
                    }
                  </p>
                  <button onClick={remove}>
                    <Scissors />
                    Disconnect
                  </button>
                </>
              ) : (
                <>
                  <b>Build a probability graph</b>
                  <p>
                    Add nodes with A or right-click. Drag an output to an input or choose a source
                    in the inspector. Select a wire and press Delete to disconnect it.
                  </p>
                  <p>Scroll to zoom. Drag the grid to pan. Press F to fit or Ctrl + Z to undo.</p>
                  <button onClick={() => libraryAt(null)}>
                    <Plus />
                    Add node
                  </button>
                </>
              ))}
            {tab === 'Trace' && (
              <>
                <b>Evaluation order</b>
                <p>Select a step to inspect its inputs.</p>
                {a.order.map((n, i) => (
                  <button
                    className="traceNode"
                    key={n.id}
                    onClick={() => {
                      pick(n.id)
                      void flow.setCenter(n.x + 99, n.y + 68, { zoom: 1, duration: 300 })
                    }}
                  >
                    <span>{i + 1}</span>
                    <strong>{nameOf(n)}</strong>
                    <code>
                      {a.live.has(n.id) ? (a.values.get(n.id)?.exact ?? 'Check') : 'Unused'}
                    </code>
                  </button>
                ))}
              </>
            )}
            {tab === 'Optimize' && (
              <>
                <b>Compiled plan</b>
                <p>
                  LeanMathEngine skips unused branches, shares identical expressions and rewrites
                  mixtures and repeated trials automatically.
                </p>
                {a.result ? (
                  <>
                    <div className="line">
                      Estimated operations{' '}
                      <code>
                        {a.base} → {a.fast}
                      </code>
                    </div>
                    <div className="line">
                      Shared expressions <code>{a.aliases.size}</code>
                    </div>
                    <div className="line">
                      Unused nodes <code>{graph.length - a.live.size}</code>
                    </div>
                    <p>
                      Counts estimate arithmetic work, excluding fraction reduction and proof time.
                    </p>
                    <button
                      disabled={!a.aliases.size && graph.length === a.live.size}
                      onClick={() => {
                        const next = graph
                          .filter((n) => a.live.has(n.id) && !a.aliases.has(n.id))
                          .map((n) => ({
                            ...n,
                            inputs: n.inputs.map((i) => a.aliases.get(i) ?? i),
                          }))
                        if (edit(arrange(next))) {
                          select('')
                          fit()
                        }
                      }}
                    >
                      <ScanLine />
                      Merge &amp; trim graph
                    </button>
                    <p>
                      This removes unused nodes and links equal expressions to one editable node.
                      Undo restores separate inputs.
                    </p>
                  </>
                ) : (
                  <p>{a.error}</p>
                )}
                <button onClick={() => action(4)} disabled={!src || busy || submitting}>
                  View Lean source <ArrowUpRight />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="cbar">
        <Waypoints /> {a.live.size} connected · {graph.length - a.live.size} unused{' '}
        <span className="toolSpace" />{' '}
        {snapshot?.worker.online ? 'Worker online' : 'Worker unavailable'} <span>·</span>{' '}
        LeanMathEngine {snapshot?.worker.version}
      </div>
    </div>
  )
}
