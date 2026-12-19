'use client'
import { useState, useRef, useEffect } from 'react'
import { Code2, X, Copy, Download } from 'lucide-react'
import { normalize, compile } from '../lib/algorithm'
import type { Project } from '../lib/models'
import type { EngineRecord, Snapshot } from '../lib/records'
import './developer.css'
type Bundle = {
  files: Record<string, string>
  workerHash: string
  compiler: string
  library: string
}
type Props = {
  project: Project
  snapshot?: Snapshot
  verify: () => void
  disabled: boolean
  draft?: boolean
}
export function Developer(props: Props) {
  const [open, set] = useState(false)
  return (
    <>
      <button title="Inspect code and execution" onClick={() => set(true)}>
        <Code2 />
        Developer
      </button>
      {open && <ConsolePane {...props} close={() => set(false)} />}
    </>
  )
}
function ConsolePane({
  project,
  snapshot,
  verify,
  disabled,
  draft,
  close,
}: Props & { close: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null)
  const [bundle, load] = useState<Bundle>(),
    [error, fail] = useState(''),
    [selection, pick] = useState(''),
    [file, choose] = useState('Certificate.lean'),
    [search, find] = useState(''),
    [copied, copy] = useState('')
  const [clock, tick] = useState(Date.now())
  useEffect(() => {
    const dialog = dlg.current!
    dialog.showModal()
    const timer = setInterval(() => tick(Date.now()), 500)
    const abort = new AbortController()
    void fetch('/api/implementation', {
      headers: { 'X-LeanMath': 'studio' },
      cache: 'no-store',
      signal: abort.signal,
    })
      .then(async (r) => {
        const data = await r.json()
        if (!r.ok) throw Error(data.error)
        load(data)
      })
      .catch((e) => {
        if (!abort.signal.aborted) fail(e.message)
      })
    return () => {
      abort.abort()
      clearInterval(timer)
      dialog.close()
    }
  }, [])
  const history = snapshot?.history ?? []
  let src = '',
    input = '',
    issue = ''
  try {
    src = compile(project)
    input = JSON.stringify(normalize(project), null, 2)
  } catch (e) {
    issue = (e as Error).message
  }
  const active = history.find((r) => r.current && (!r.source || r.source === src))
  const run =
    selection === 'draft'
      ? undefined
      : selection
        ? history.find((r) => r.id === selection)
        : draft
          ? undefined
          : active
  const files: Record<string, string> = {
    'Certificate.lean': run?.source ?? (run && !run.current ? '' : src),
    'input.json': run?.input ? JSON.stringify(run.input, null, 2) : input,
    ...bundle?.files,
  }
  const source = files[file] ?? ''
  const lines = source
    .split('\n')
    .map((text, i) => ({ text, line: i + 1 }))
    .filter((x) => !search || x.text.toLowerCase().includes(search.toLowerCase()))
  const mismatch =
    run &&
    bundle &&
    (run.workerHash !== bundle.workerHash ||
      run.compiler !== bundle.compiler ||
      run.library !== bundle.library)
  const save = () => {
    const url = URL.createObjectURL(new Blob([source], { type: 'text/plain' }))
    const a = document.createElement('a')
    a.href = url
    a.download = file.split('/').at(-1)!
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <dialog className="devview" ref={dlg} onCancel={close} aria-label="Developer console">
      <div className="devtop">
        <strong>Developer console</strong>
        <select
          aria-label="Run to inspect"
          value={selection}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">Follow current run</option>
          <option value="draft">Generated preview</option>
          {history.map((h) => (
            <option key={h.id} value={h.id}>
              {new Date(h.created).toLocaleString()} · {h.status}
            </option>
          ))}
        </select>
        <button
          className="black"
          disabled={disabled || !src}
          onClick={() => {
            pick('')
            verify()
          }}
        >
          Run Lean
        </button>
        <button aria-label="Close developer console" onClick={close}>
          <X />
        </button>
      </div>
      <div className="devgrid">
        <div className="devcode">
          <div className="devtoolbar">
            <select
              aria-label="Source file"
              value={file}
              onChange={(e) => {
                choose(e.target.value)
                find('')
                copy('')
              }}
            >
              {Object.keys(files).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <input
              aria-label="Filter source lines"
              placeholder="Filter lines"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
            <button
              title="Copy full file"
              disabled={!source}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(source)
                  copy('Copied')
                } catch {
                  copy('Copy unavailable')
                }
              }}
            >
              <Copy />
              {copied}
            </button>
            <button aria-label="Download source" disabled={!source} onClick={save}>
              <Download />
            </button>
          </div>
          <div className="devinfo">
            {file === 'Certificate.lean'
              ? run?.source
                ? 'Worker source · ' + run.id
                : 'Generated preview · not a run record'
              : file === 'input.json'
                ? 'Normalized mathematical input'
                : file === 'brain.ts'
                  ? 'Studio · optional model adapter'
                  : mismatch
                    ? 'Current worker · different or unknown historical build'
                    : 'Worker implementation · ' + bundle?.workerHash.slice(0, 12)}
          </div>
          <div className="devlines" key={file}>
            {!source
              ? issue || 'Waiting for the worker source.'
              : !lines.length
                ? 'No matching lines'
                : lines.map(({ text, line }) => (
                    <div key={line}>
                      <span>{line}</span>
                      <code>{text || ' '}</code>
                    </div>
                  ))}
          </div>
        </div>
        <div className="devproc">
          <div className="row">
            <b>Execution</b>
            <strong>{run?.status ?? 'Preview'}</strong>
          </div>
          <p>
            {snapshot?.worker.online ? 'Worker online' : 'Worker unavailable'} · Queue{' '}
            {snapshot?.queued ?? '—'}
          </p>
          {error && <p>{error}</p>}
          {run ? (
            <Run run={run} now={clock} />
          ) : (
            <p>
              No matching run selected. Run Lean to see the actual invocation and diagnostics.
              Source files show the current installed implementation.
            </p>
          )}
        </div>
      </div>
    </dialog>
  )
}
function Run({ run, now }: { run: EngineRecord; now: number }) {
  return (
    <>
      <small>
        {new Date(run.created).toLocaleString()} ·{' '}
        {Math.max(0, ((run.finish ?? now) - run.created) / 1000).toFixed(1)} s including queue
      </small>
      <ol>
        {(
          run.events ?? [
            {
              at: run.created,
              step: 'Queued',
              detail: run.finish ? 'Historical record without process telemetry' : '',
            },
          ]
        ).map((ev, i) => (
          <li key={i}>
            <b>{ev.step}</b>
            <span>+{ev.at - run.created} ms</span>
            {ev.detail && <div>{ev.detail}</div>}
          </li>
        ))}
      </ol>
      {run.command && (
        <>
          <b>Invocation</b>
          <pre>{run.command.join(' ')}</pre>
        </>
      )}
      <b>Worker output</b>
      <pre>{run.log || 'No output yet.'}</pre>
      <details>
        <summary>Run fingerprints</summary>
        {Object.entries({
          run: run.id,
          source: run.hash,
          library: run.library,
          compiler: run.compiler,
          worker: run.workerHash,
          manifest: run.manifest,
        }).map(([key, value]) => (
          <p key={key}>
            {key}
            <br />
            <code>{value ?? 'Unavailable'}</code>
          </p>
        ))}
      </details>
    </>
  )
}
