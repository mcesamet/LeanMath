'use client'
import { createContext, useContext, useEffect, useState, useRef } from 'react'
import { KeyRound, BrainCircuit, ArrowRight, LoaderCircle } from 'lucide-react'
import { model, type Advice } from '../lib/brain'
import { catalog, type Circuit } from '../lib/circuit'
import './verification.css'
type Info = { remaining: number; allowance: number; next: number | null; expires: number | null }
type Props = { context?: string; apply?: (graph: Circuit) => void; design?: boolean }
export const DemoContext = createContext(false)
export function Brain(props: Props) {
  return useContext(DemoContext) ? (
    <p>AI assistance is disabled in the hosted demo. Use a private local installation for BYOK.</p>
  ) : (
    <LocalBrain {...props} />
  )
}
function LocalBrain({ context, apply, design = false }: Props) {
  const key = useRef<HTMLInputElement>(null)
  const [info, set] = useState<Info>(),
    [error, fail] = useState(''),
    [busy, lock] = useState(false)
  const [question, write] = useState(
    design ? '' : 'Explain this proof and identify any assumptions or corrections needed.',
  )
  const [advice, answer] = useState<Advice>()
  async function call(body?: object) {
    const r = await fetch('/api/brain', {
      method: body ? 'POST' : 'GET',
      cache: 'no-store',
      headers: { 'X-LeanMath': 'studio', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await r.json()
    if (!r.ok) throw Error(data.error || 'Assistant unavailable.')
    set(data)
    if (data.advice) answer(data.advice)
  }
  useEffect(() => {
    const load = () => call().catch(() => fail('Assistant unavailable. Use the local Studio URL.'))
    void load()
    const t = setInterval(load, 30000)
    return () => clearInterval(t)
  }, [])
  async function run(action: string) {
    if (busy) return
    fail('')
    lock(true)
    answer(undefined)
    try {
      const secret = key.current?.value.trim()
      if (key.current) key.current.value = ''
      await call(
        action === 'connect'
          ? { action, key: secret }
          : action === 'disconnect'
            ? { action }
            : { action, context, question, task: design ? 'Design' : 'Review' },
      )
    } catch (e) {
      fail((e as Error).message)
      await call().catch(() => {})
    } finally {
      lock(false)
    }
  }
  return (
    <div className="brain">
      <div className="row">
        <b>
          <BrainCircuit /> GPT-6.3 Astra
        </b>
        <span>{info?.expires ? 'Key loaded' : 'BYOK'}</span>
      </div>
      <p>
        {info
          ? info.remaining +
            ' of ' +
            info.allowance +
            ' local requests left in a rolling five-hour window.'
          : 'Reading local budget…'}{' '}
        {info?.next ? 'Next slot at ' + new Date(info.next).toLocaleTimeString() + '.' : ''}
      </p>
      {info?.expires ? (
        <div className="row">
          <small>Key expires at {new Date(info.expires).toLocaleTimeString()}</small>
          <button disabled={busy} onClick={() => run('disconnect')}>
            Disconnect
          </button>
        </div>
      ) : (
        <>
          <p>
            Use a private computer. Anyone using this local Studio can spend the loaded key’s API
            budget. The server keeps it in memory for up to five hours or until restart.
          </p>
          <label>
            OpenAI API key
            <input
              ref={key}
              type="password"
              autoComplete="off"
              placeholder="sk-…"
              maxLength={504}
              spellCheck={false}
            />
          </label>
          <button disabled={busy || !info} onClick={() => run('connect')}>
            <KeyRound />
            Load key locally
          </button>
        </>
      )}
      {context !== undefined && (
        <>
          <label>
            {design ? 'Describe a probability algorithm' : 'Ask about this obligation'}
            <textarea
              disabled={busy}
              rows={3}
              maxLength={900}
              value={question}
              onChange={(e) => {
                write(e.target.value)
                answer(undefined)
              }}
              placeholder="Find the probability of at least one success in three trials at p = 0.4"
            />
          </label>
          <details>
            <summary>Context sent with your question</summary>
            <pre>{context || 'Question only'}</pre>
          </details>
          <p>
            Send once to OpenAI using {model}. API charges apply. Each attempt uses a local slot,
            including errors.
          </p>
          <button
            className="black"
            disabled={!info?.expires || !info.remaining || busy || !question.trim()}
            onClick={() => run('ask')}
          >
            {busy ? <LoaderCircle className="spin" /> : <ArrowRight />}
            {design ? 'Propose graph' : 'Ask Astra'}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {advice && (
        <div className="advice">
          <b>Model suggestion · unverified</b>
          <p>{advice.answer}</p>
          {advice.graph && apply && (
            <>
              <ol>
                {advice.graph.map((n) => (
                  <li key={n.id}>
                    {n.label || catalog[n.op].title} · {catalog[n.op].title}{' '}
                    {n.value || n.op === 'atom' ? n.value : ''}{' '}
                    {n.inputs.length
                      ? '← ' + n.inputs.map((i) => Number(i.slice(1)) + 1).join(', ')
                      : ''}
                  </li>
                ))}
              </ol>
              <p>
                Local preview {advice.exact}. Applying replaces the editable graph. You can undo it
                or verify the new draft in Lean.
              </p>
              <button onClick={() => apply(advice.graph!)}>Apply as draft</button>
            </>
          )}
          {advice.usage !== undefined && <small>{advice.usage} tokens reported</small>}
        </div>
      )}
    </div>
  )
}
