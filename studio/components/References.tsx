'use client'
import { useEffect, useState, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Cpu,
  Download,
  Globe,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'
import katex from 'katex'
import { blueprints, preview, type Blueprint } from '../lib/blueprints'
import type { Project } from '../lib/models'
import {
  references,
  reading,
  findReferences,
  relevant,
  publicSearch,
  bibliography,
  declaration,
  laplaceExample,
  laplaceIds,
  fromReference,
  type Reference,
  type LibraryBundle,
} from '../lib/references'
import { CertaintyPanel } from './CertaintyPanel'
import { PhysicsPanel } from './PhysicsPanel'
import './references.css'

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function External({ href, label }: { href: string; label: string }) {
  return (
    <a target="_blank" referrerPolicy="no-referrer" rel="noopener noreferrer" href={href}>
      {label}
      <ArrowUpRight />
    </a>
  )
}
const links: Record<string, string[]> = {
  'unique-history': ['return-iff', 'branching', 'reversible-laplace', 'recovery-iff', 'bell'],
  'return-iff': ['unique-history', 'branching', 'two-sided', 'reversible-laplace', 'no-revisits'],
  branching: ['unique-history', 'return-iff', 'laplace-ambiguity', 'determinism'],
  'two-sided': ['recovery-iff', 'infinite-branch', 'return-iff', 'reversible-laplace'],
  'recovery-iff': ['recovery-bound', 'infinite-branch', 'two-sided', 'unique-history'],
  'recovery-bound': ['recovery-iff', 'infinite-branch', 'two-sided', 'certainty'],
  'laplace-ambiguity': [
    'reversible-laplace',
    'countable-limit',
    'word-law',
    'no-revisits',
    'laplace',
  ],
  'reversible-laplace': [
    'no-revisits',
    'return-iff',
    'two-sided',
    'laplace-ambiguity',
    'unique-history',
  ],
  'no-revisits': ['countable-limit', 'reversible-laplace', 'return-iff', 'laplace-ambiguity'],
  'countable-limit': ['state-bound', 'no-revisits', 'laplace-ambiguity', 'word-law'],
  'word-law': ['laplace-ambiguity', 'state-bound', 'countable-limit', 'no-revisits'],
  'state-bound': ['countable-limit', 'word-law', 'laplace-ambiguity'],
  'laplace-horizon': [
    'posterior-threshold',
    'reversible-threshold',
    'e-threshold',
    'laplace',
    'minimum-bits',
  ],
  'posterior-threshold': [
    'laplace-horizon',
    'diffuse-errors',
    'e-threshold',
    'reversible-threshold',
  ],
  'reversible-threshold': [
    'laplace-horizon',
    'laplace-ambiguity',
    'minimum-bits',
    'posterior-threshold',
    'determinism',
  ],
  'e-threshold': [
    'laplace-horizon',
    'odds-curvature',
    'three-to-one',
    'diffuse-errors',
    'log-budget',
    'finite-tangent',
  ],
  'log-budget': [
    'e-threshold',
    'odds-curvature',
    'three-to-one',
    'diffuse-errors',
    'finite-tangent',
  ],
  'finite-tangent': [
    'e-threshold',
    'odds-curvature',
    'three-to-one',
    'diffuse-errors',
    'log-budget',
  ],
  'diffuse-errors': [
    'e-threshold',
    'odds-curvature',
    'three-to-one',
    'log-budget',
    'finite-tangent',
  ],
  'odds-curvature': [
    'e-threshold',
    'three-to-one',
    'diffuse-errors',
    'log-budget',
    'finite-tangent',
  ],
  'three-to-one': [
    'e-threshold',
    'odds-curvature',
    'diffuse-errors',
    'log-budget',
    'finite-tangent',
  ],
  'bruss-odds': [
    'e-threshold',
    'secretary-rule',
    'connectivity-window',
    'diffuse-errors',
    'odds-curvature',
  ],
  'secretary-rule': [
    'e-threshold',
    'bruss-odds',
    'connectivity-window',
    'diffuse-errors',
    'odds-curvature',
  ],
  'connectivity-window': [
    'e-threshold',
    'secretary-rule',
    'bruss-odds',
    'diffuse-errors',
    'odds-curvature',
  ],
  'minimum-bits': [
    'motion-code',
    'optimal-sample',
    'e-threshold',
    'diffuse-errors',
    'three-to-one',
  ],
  'motion-code': [
    'minimum-bits',
    'optimal-sample',
    'e-threshold',
    'diffuse-errors',
    'three-to-one',
  ],
  'optimal-sample': [
    'minimum-bits',
    'motion-code',
    'e-threshold',
    'diffuse-errors',
    'three-to-one',
  ],
  curvature: ['instability', 'profile-test', 'window', 'channel-bound', 'pilot'],
  'channel-gap': ['channel-bound', 'pilot-budget', 'curvature', 'pilot'],
  'channel-bound': ['channel-gap', 'directional-cap', 'pilot-budget', 'curvature'],
  'pilot-budget': ['channel-bound', 'channel-gap', 'pilot', 'pilot-inverse'],
  instability: ['curvature', 'profile-test', 'window'],
  pilot: ['pilot-orbit', 'pilot-gap', 'pilot-budget', 'pilot-inverse', 'pilot-worlds'],
  'pilot-orbit': ['pilot-current', 'pilot-wave', 'pilot', 'pilot-worlds', 'determinism'],
  'pilot-inverse': ['pilot-pulse', 'pilot-mean', 'pilot-gap', 'pilot-worlds', 'pilot'],
  'pilot-logic': ['pilot-rays', 'pilot-worlds', 'pilot', 'observability'],
  'pilot-worlds': ['pilot-logic', 'pilot-rays', 'pilot-inverse', 'pilot', 'determinism'],
  'pilot-gap': ['pilot', 'pilot-mean', 'pilot-budget', 'pilot-pulse', 'pilot-inverse'],
  'pilot-mean': ['pilot', 'pilot-current', 'pilot-gap', 'pilot-inverse', 'pilot-budget'],
  'pilot-rays': ['pilot-worlds', 'pilot-logic', 'pilot-wave', 'pilot'],
  determinism: [
    'reversible-threshold',
    'pilot',
    'bell',
    'unique-history',
    'laplace-ambiguity',
    'recovery-iff',
    'observability',
  ],
  bell: ['pilot-current', 'bell-state', 'bell-simulation', 'bell-noise', 'trial-stats', 'argon'],
  argon: ['hidden-speed', 'radon', 'bell', 'determinism'],
  radon: ['argon', 'bell', 'laplace-ambiguity'],
  'hidden-speed': ['argon', 'observability', 'radon', 'bell'],
}
function Proofs({ entry: r, bundle }: { entry: Reference; bundle?: LibraryBundle }) {
  const [copied, copy] = useState('')
  if (!r.proofs.length)
    return (
      <p>
        This entry has an explanatory derivation. No Lean certificate is attached to this statement.
      </p>
    )
  if (!bundle) return <p>Reading the installed worker library…</p>
  if (!bundle.audit)
    return (
      <p role="alert">
        No audited library available. Start or rebuild the LeanMathEngine worker to inspect the
        declarations.
      </p>
    )
  return (
    <div className="rfProofs">
      <p>
        Audited at worker build · {bundle.audit.toolchain}. Each report covers the exact statement
        in the code. The project Verifier separately checks the generated instance.
      </p>
      {r.example && r.proofs.includes('Engine.Event.sound') && (
        <p>
          Event.sound proves equality of evaluation plans and probability bounds. It assumes the
          event operations model the problem correctly.
        </p>
      )}
      {r.proofs.map((name, i) => {
        const d = declaration(bundle, name)
        if (!d) return <p key={name}>No report for {name}.</p>
        return (
          <details key={name} open={i === 0}>
            <summary>
              <ShieldCheck />
              {name}
            </summary>
            <div className="rfProofBar">
              <small>
                {d.path} · line {d.line}
              </small>
              <button
                className="icon"
                title="Download Lean module"
                aria-label={'Download ' + name}
                onClick={() => download(d.path.split('/').at(-1)!, bundle.files[d.path])}
              >
                <Download />
              </button>
              <button
                className="icon"
                title="Copy declaration"
                aria-label={'Copy ' + name}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(d.source)
                    copy(name)
                  } catch {
                    copy('blocked')
                  }
                }}
              >
                {copied === name ? <Check /> : <Copy />}
              </button>
            </div>
            {copied === 'blocked' && (
              <small>Clipboard unavailable. Select and copy the text below.</small>
            )}
            <pre tabIndex={0}>{d.source}</pre>
            <small>Axioms · {d.axioms.join(', ') || 'None'}</small>
            <small>SHA-256 · {bundle.audit!.hashes[d.path]}</small>
          </details>
        )
      })}
    </div>
  )
}
function Curve({ s, f, b }: { s: number; f: number; b: Blueprint }) {
  const horizon = Math.max(20, Math.ceil(s * 1.2), f * 2)
  const x = (n: number) => 52 + (n / horizon) * 515
  const y = (p: number) => 215 - p * 178
  const p = (n: number) => (n + 1) / (n + f + 2)
  const path = Array.from({ length: 361 }, (_, i) => {
    const n = horizon * (i / 360) ** 3
    return (i ? 'L' : 'M') + x(n) + ' ' + y(p(n))
  }).join(' ')
  const { exact } = preview(b.input)
  return (
    <>
      <div className="rfPlot">
        <svg
          viewBox="0 0 600 256"
          role="img"
          aria-label={
            'Prediction ' +
            exact +
            ' after ' +
            s +
            ' successes and ' +
            f +
            ' failures, approaching 1 with failures fixed'
          }
        >
          {[0, 0.25, 0.5, 0.75, 1].map((v) => (
            <g key={v}>
              <line
                x1="52"
                x2="567"
                y1={y(v)}
                y2={y(v)}
                stroke={v === 1 ? 'var(--dim)' : 'var(--line)'}
                strokeDasharray={v === 1 ? '6 5' : undefined}
              />
              <text x="42" y={y(v) + 4} textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          <text x="567" y="24" textAnchor="end">
            Certainty · 1
          </text>
          {[0, 1, 2, 3, 4].map((i) => {
            const n = Math.round((i * horizon) / 4)
            return (
              <text key={i} x={x(n)} y="235" textAnchor="middle">
                {n}
              </text>
            )
          })}
          <path d={path} fill="none" stroke="var(--ink)" strokeWidth="2.5" />
          <path d={'M' + x(s) + ' ' + y(p(s)) + 'V215'} stroke="var(--dim)" strokeDasharray="3 4" />
          <circle
            cx={x(s)}
            cy={y(p(s))}
            r="5.5"
            fill="var(--ink)"
            stroke="var(--paper)"
            strokeWidth="2"
          />
        </svg>
        <small>Successes → · Failures held at {f}</small>
      </div>
      <div className="rfMetrics" aria-live="polite">
        <div>
          <small>Next success</small>
          <strong>{exact}</strong>
        </div>
        <div>
          <small>Gap to one</small>
          <strong>{Number(((f + 1) / (s + f + 2)).toPrecision(5))}</strong>
        </div>
        <div>
          <small>Local slope</small>
          <strong>{Number(((f + 1) / (s + f + 2) ** 2).toPrecision(4))}</strong>
        </div>
      </div>
    </>
  )
}
function PublicIndex({ title }: { title: string }) {
  const [words, set] = useState(title)
  return (
    <div className="rfOutside">
      <h3>Search public collections</h3>
      <p>
        Only the search terms you choose are included in external search links. Project data stays
        here.
      </p>
      <input
        type="search"
        value={words}
        maxLength={200}
        aria-label="Public search terms"
        onChange={(e) => set(e.target.value)}
      />
      <div>
        {publicSearch(words).map(([label, url]) => (
          <External key={label} href={url} label={label} />
        ))}
      </div>
    </div>
  )
}
type Props = {
  project?: Project
  busy: boolean
  initial: string
  activate: (b: Blueprint) => void
  add: (p: Project, page: number) => void
  cite: (ids: string[]) => void
  open: (page: number) => void
}
function Reader({
  entry: r,
  project,
  busy,
  activate,
  add,
  cite,
  open,
  bundle,
  navigate,
}: Props & { entry: Reference; bundle?: LibraryBundle; navigate: (id: string) => void }) {
  const [tab, set] = useState('Read')
  const [counts, edit] = useState(['98', '0'])
  const [s, f] = counts.map((v) => (v.trim() === '' ? NaN : Number(v)))
  const valid = [s, f].every((n) => Number.isInteger(n) && n >= 0 && n <= 9999)
  const isLaplace = laplaceIds.includes(r.id)
  const b = isLaplace
    ? valid
      ? laplaceExample(s, f)
      : undefined
    : blueprints.find((b) => b.id === r.example)
  const ids = project?.citations ?? []
  const saved = ids.includes(r.id)
  const companion = links[r.id]
    ? links[r.id]
    : r.topic === 'Dynamics'
      ? ['unique-history', 'return-iff', 'laplace-ambiguity', 'recovery-iff', 'bell']
      : isLaplace
        ? ['laplace-ambiguity', ...laplaceIds, 'determinism', 'beta']
        : references
            .filter((x) => x.topic === r.topic || x.example === r.id || x.id === r.example)
            .map((x) => x.id)
  const source = reading[r.source]
  const exact = r.proofs.filter((key) => bundle && declaration(bundle, key)).length
  return (
    <article className="rfArticle">
      <div className="row">
        <span className="eyebrow">
          {r.kind} · {r.topic}
        </span>
        {project && (
          <button
            className="plain"
            disabled={busy}
            title={project.name}
            onClick={() => cite(saved ? ids.filter((id) => id !== r.id) : [...ids, r.id])}
          >
            {saved ? <BookmarkCheck /> : <Bookmark />}
            {saved ? 'Remove citation' : 'Cite in project'}
          </button>
        )}
      </div>
      <h2>{r.title}</h2>
      <p>{r.summary}</p>
      <nav className="rfTabs" aria-label="Reference sections">
        {['Read', 'Proofs', 'Sources'].map((t) => (
          <button key={t} aria-label={t} aria-pressed={t === tab} onClick={() => set(t)}>
            {t}
            {t === 'Proofs' && exact > 0 && <span>{exact} Lean</span>}
          </button>
        ))}
      </nav>
      <div
        className="rfMath"
        dangerouslySetInnerHTML={{
          __html: katex.renderToString(r.tex, { throwOnError: false, displayMode: true }),
        }}
      />
      {tab === 'Read' && (
        <>
          <CertaintyPanel key={r.id} id={r.id} />
          <PhysicsPanel id={r.id} />
          {isLaplace && (
            <>
              {valid ? (
                <Curve s={s} f={f} b={b!} />
              ) : (
                <p role="alert">Use whole counts between 0 and 9,999.</p>
              )}
              <div className="rfCounts">
                {counts.map((v, i) => (
                  <label key={i}>
                    {i ? 'Failures f' : 'Successes s'}
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      step={1}
                      value={v}
                      onChange={(e) => edit(counts.map((n, j) => (i === j ? e.target.value : n)))}
                    />
                  </label>
                ))}
                <button onClick={() => edit(['98', '0'])}>Reset</button>
              </div>
              <input
                className="rfSlider"
                type="range"
                aria-label="Vary successes"
                min="0"
                max={Math.max(200, valid ? s : 0)}
                value={valid ? s : 0}
                onChange={(e) => edit([e.target.value, counts[1]])}
              />
              <small>
                Finite evidence never reaches certainty in this model. The slope tends to zero as
                successes grow with failures fixed.
              </small>
            </>
          )}
          <h3>{r.kind === 'Definition' ? 'Interpretation' : 'Derivation'}</h3>
          <p>{r.reason}</p>
          {r.topic === 'Dynamics' && (
            <div className="rfNote">
              <b>Scope of the proof</b>
              <p>
                The hypotheses refer to complete states. Observed probabilities alone cannot
                establish that the physical world satisfies a recovery or return hypothesis.
              </p>
            </div>
          )}
          <button className="plain rfRead" onClick={() => set('Proofs')}>
            <BookOpen />
            {exact ? 'Inspect Lean declarations' : 'Read proof notes'}
            <ArrowRight />
          </button>
        </>
      )}
      {tab === 'Proofs' && (
        <>
          <p>{r.reason}</p>
          <Proofs entry={r} bundle={bundle} />
        </>
      )}
      {tab === 'Sources' && (
        <>
          <h3>Further reading</h3>
          <div className="rfSources">
            <External href={source.url} label={source.author + ' · ' + source.title} />
            {r.lecture > 0 && (
              <External
                href={reading.mit.url}
                label={'MIT OpenCourseWare · 6.041SC · Lecture ' + r.lecture}
              />
            )}
          </div>
          <button onClick={() => download(r.id + '.bib', bibliography([r]))}>
            <Download />
            Export sources as BibTeX
          </button>
          <PublicIndex title={r.title} />
        </>
      )}
      {b && (
        <div className="rfExample">
          <div className="eyebrow">
            {isLaplace
              ? 'Exact count model'
              : b.id === r.id
                ? 'Executable model'
                : 'Related example'}
          </div>
          <h3>{b.name}</h3>
          <p>
            {isLaplace
              ? 'Two scaled counts are normalized by an equal-weight Bayes node. The graph checks this instance. The general proof is under Proofs.'
              : 'Inspect the blueprint or create a new project with this example and its citation.'}
          </p>
          <div className="rfButtons">
            <button disabled={busy} onClick={() => activate(b)}>
              Blueprint
              <ArrowRight />
            </button>
            <button disabled={busy} onClick={() => add(fromReference(r, b), 1)}>
              Creator
            </button>
            <button disabled={busy} className="black" onClick={() => add(fromReference(r, b), 2)}>
              <ShieldCheck />
              Verifier
            </button>
            <button disabled={busy} onClick={() => add(fromReference(r, b), 4)}>
              <Cpu />
              Engine
            </button>
          </div>
        </div>
      )}
      {project && saved && (
        <div className="rfCited">
          <small>Cited in {project.name}</small>
          <div className="rfButtons">
            {[1, 2, 4].map((i, j) => (
              <button key={i} className="plain" onClick={() => open(i)}>
                {['Edit project', 'Verify project', 'Inspect engine'][j]}
                <ArrowUpRight />
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="rfRelated">
        {companion
          .filter((i) => i !== r.id)
          .slice(0, 5)
          .map((id) => (
            <button key={id} className="plain" onClick={() => navigate(id)}>
              {references.find((e) => e.id === id)?.title}
              <ArrowRight />
            </button>
          ))}
      </div>
    </article>
  )
}

export function References(props: Props) {
  const [bundle, load] = useState<LibraryBundle>()
  const [query, search] = useState(''),
    [filter, set] = useState('All'),
    [topic, group] = useState('')
  const [id, pick] = useState(props.initial || 'laplace'),
    [show, expand] = useState(!!props.initial)
  const [outside, discover] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/implementation', {
      headers: { 'X-LeanMath': 'studio' },
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok) throw Error()
        load(await res.json())
      })
      .catch(() => {
        if (!controller.signal.aborted) load({ files: {} })
      })
    return () => controller.abort()
  }, [])
  const cited = references.filter((r) => props.project?.citations?.includes(r.id))
  const subsets: Record<string, Reference[]> = {
    All: references,
    Definition: references.filter((r) => r.kind === 'Definition'),
    Formula: references.filter((r) => r.kind === 'Formula'),
    Theorem: references.filter((r) => r.kind === 'Theorem'),
    'Lean proofs': references.filter((r) => r.proofs.length > 0),
    Related: relevant(props.project),
    Cited: cited,
  }
  const matching = findReferences(
    subsets[filter].filter((r) => !topic || r.topic === topic),
    query,
  )
  const current = matching.find((r) => r.id === id) ?? matching[0]
  function reset() {
    search('')
    group('')
    set('All')
    discover(false)
  }
  function navigate(key: string) {
    reset()
    pick(key)
    expand(true)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    if (props.initial) navigate(props.initial)
  }, [props.initial])
  useEffect(() => {
    if (top.current) top.current.scrollTop = 0
  }, [filter, topic, query])
  useEffect(() => {
    if (current)
      window.history.replaceState(
        null,
        '',
        '?reference=' +
          encodeURIComponent(current.id) +
          (props.project ? '&project=' + encodeURIComponent(props.project.id) : ''),
      )
  }, [current?.id, props.project?.id])
  return (
    <div className={'rf' + (show && current ? ' rfDetail' : '')}>
      <div className="rfTools">
        <div className="rfFind">
          <Search />
          <input
            aria-label="Search references"
            type="search"
            placeholder={'Search ' + references.length + ' entries, proofs and formulas'}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <select aria-label="Subject" value={topic} onChange={(e) => group(e.target.value)}>
          <option value="">All subjects</option>
          {[...new Set(references.map((r) => r.topic))].sort().map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button onClick={() => discover(!outside)} aria-expanded={outside}>
          <Globe />
          Public research
        </button>
      </div>
      {outside && <PublicIndex title="probability" />}
      <div className="rfFilters">
        {Object.keys(subsets).map((k) => (
          <button
            key={
              k === 'Definition'
                ? 'Definitions'
                : k === 'Theorem'
                  ? 'Theorems'
                  : k === 'Formula'
                    ? 'Formulas'
                    : k
            }
            aria-pressed={filter === k}
            onClick={() => {
              set(k)
              expand(false)
            }}
          >
            {k === 'Definition'
              ? 'Definitions'
              : k === 'Theorem'
                ? 'Theorems'
                : k === 'Formula'
                  ? 'Formulas'
                  : k}
            <small>{subsets[k].length}</small>
          </button>
        ))}
      </div>
      <div className="rfSplit">
        <div className="rfIndex">
          <div className="row">
            <small>{matching.length} entries</small>
            {filter === 'Cited' && cited.length > 0 ? (
              <button
                className="plain"
                onClick={() => download('references.bib', bibliography(cited))}
              >
                <Download />
                BibTeX
              </button>
            ) : (
              <SlidersHorizontal size={15} />
            )}
          </div>
          <div className="rfList" ref={top}>
            {matching.map((r) => (
              <button
                key={r.id}
                aria-pressed={current?.id === r.id}
                aria-label={r.title}
                onClick={() => {
                  pick(r.id)
                  expand(true)
                  window.scrollTo(0, 0)
                }}
              >
                <span>
                  <b>{r.title}</b>
                  <small>
                    {r.topic} · {r.kind}
                  </small>
                </span>
                {cited.includes(r) ? (
                  <BookmarkCheck />
                ) : r.proofs.length > 0 && bundle && declaration(bundle, r.proofs[0]) ? (
                  <ShieldCheck aria-label="Lean source available" />
                ) : (
                  <BookOpen />
                )}
              </button>
            ))}
          </div>
          {!current && (
            <>
              <p>
                {filter === 'Cited' && !cited.length
                  ? 'Use Cite in project to build a reading list for the selected project.'
                  : 'No matching entries.'}
              </p>
              <button onClick={reset}>Show all references</button>
            </>
          )}
        </div>
        {current && (
          <div className="rfPane">
            <button className="plain rfBack" onClick={() => expand(false)}>
              <ArrowLeft />
              All references
            </button>
            <Reader
              key={current.id}
              {...props}
              entry={current}
              bundle={bundle}
              navigate={navigate}
            />
          </div>
        )}
      </div>
    </div>
  )
}
