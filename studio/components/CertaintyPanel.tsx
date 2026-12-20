import { useState } from 'react'
import { errorPair, horizon, recoveryWindow } from '../lib/certainty'

const fmt = (v: number) => v.toFixed(6)
function cost(logCost: number) {
  if (logCost < 12) return Math.expm1(logCost).toLocaleString('en-US', { maximumFractionDigits: 2 })
  const l = logCost / Math.LN10
  return (10 ** (l - Math.floor(l))).toFixed(3) + ' × 10^' + Math.floor(l)
}

export function CertaintyPanel({ id }: { id: string }) {
  const [n, setN] = useState(64)
  const [c, setC] = useState(0)
  const [r, setR] = useState(2)
  if (id === 'laplace-horizon' || id === 'posterior-threshold') return <HorizonPanel />
  const pair = ['three-to-one', 'odds-curvature'].includes(id)
  if (!pair && !['e-threshold', 'diffuse-errors'].includes(id)) return null
  const lo = pair ? 0 : -2,
    hi = pair ? 4 : 3
  const data = recoveryWindow(n, c)
  const { center, inflection } = errorPair(r, 0)
  const mark = pair ? center : c
  const x = (u: number) => 34 + ((u - lo) / (hi - lo)) * 400
  const y = (p: number) => 172 - 154 * p
  const line = (fn: (u: number) => number) =>
    Array.from({ length: 301 }, (_, i) => {
      const u = lo + ((hi - lo) * i) / 300
      return [x(u), y(fn(u))].join(',')
    }).join(' ')
  const success = (u: number) => (pair ? errorPair(r, u).success : recoveryWindow(n, u).success)
  const level = success(mark)
  return (
    <section className="rfNote rfLab rfCert" aria-label="Certainty threshold explorer">
      <div className="row">
        <b>{pair ? 'Two unequal risks' : 'All decisions correct'}</b>
        <output>{fmt(level)}</output>
      </div>
      <svg
        viewBox="0 0 458 202"
        role="img"
        aria-label={
          pair
            ? 'Success curve with one expected error marked by a dot and any inflection by a square'
            : 'Finite success curve and dashed limiting curve against centered information'
        }
      >
        {[0, 1 / Math.E, 1].map((p) => (
          <g key={p}>
            <text x="26" y={y(p) + 4} textAnchor="end" fill="currentColor" fontSize="12">
              {p === 1 / Math.E ? '1/e' : p}
            </text>
            <path d={'M34 ' + y(p) + 'h400'} stroke="currentColor" opacity=".19" />
          </g>
        ))}
        {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((t) => (
          <text key={t} x={x(t)} y="192" textAnchor="middle" fill="currentColor" fontSize="12">
            {t}
          </text>
        ))}
        {!pair && (
          <polyline
            points={line((u) => recoveryWindow(n, u).limit)}
            fill="none"
            stroke="currentColor"
            opacity=".56"
            strokeWidth="1.8"
            strokeDasharray="5 4"
          />
        )}
        <polyline points={line(success)} fill="none" stroke="currentColor" strokeWidth="2.1" />
        <path d={'M' + x(mark) + ' 172V' + y(level)} stroke="currentColor" strokeDasharray="3 3" />
        <circle cx={x(mark)} cy={y(level)} r="4" fill="currentColor" />
        {pair && inflection !== null && (
          <rect
            x={x(inflection) - 5}
            y={y(success(inflection)) - 5}
            width="10"
            height="10"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.6"
          />
        )}
      </svg>
      {pair ? (
        <>
          <small>
            Horizontal axis c · Errors exp(−c) and exp(−c) / ratio. The dot marks one expected
            error. The square marks the inflection.
          </small>
          <div className="row">
            <span>Risk ratio A/B</span>
            <output>{r.toFixed(2)}</output>
          </div>
          <input
            className="rfSlider"
            type="range"
            aria-label="Risk ratio"
            min="1"
            max="5"
            step=".05"
            value={r}
            onChange={(e) => setR(Number(e.target.value))}
          />
          <div className="rfPresets">
            {[1, 2, 3, 4].map((v) => (
              <button className="plain" key={v} aria-pressed={r === v} onClick={() => setR(v)}>
                {v} to 1
              </button>
            ))}
          </div>
          <div className="row">
            <span>Inflection</span>
            <output>
              {inflection === null ? 'No interior inflection' : 'c = ' + fmt(inflection)}
            </output>
          </div>
          <div className="row">
            <span>One expected error</span>
            <output>c = {fmt(center)}</output>
          </div>
        </>
      ) : (
        <>
          <small>
            Horizontal axis c · Solid shows finite recovery. Dashed shows the limit. Curves overlap
            as n grows.
          </small>
          <div className="rfPresets">
            {[16, 64, 256, 1024].map((v) => (
              <button className="plain" key={v} aria-pressed={n === v} onClick={() => setN(v)}>
                n = {v}
              </button>
            ))}
          </div>
          <div className="row">
            <span>Centered information</span>
            <output>c = {c.toFixed(2)}</output>
          </div>
          <input
            className="rfSlider"
            type="range"
            aria-label="Centered information"
            min="-2"
            max="3"
            step=".01"
            value={c}
            onChange={(e) => setC(Number(e.target.value))}
          />
          <div className="row">
            <span>Budget I/s</span>
            <output>{cost(data.logCost)}</output>
          </div>
          <div className="row">
            <span>Expected errors</span>
            <output>{fmt(data.load)}</output>
          </div>
          <div className="row">
            <span>Limiting success</span>
            <output>{fmt(data.limit)}</output>
          </div>
          <div className="row">
            <span>Slope in c</span>
            <output>{fmt(data.gradient)}</output>
          </div>
          <button className="plain" onClick={() => setC(0)}>
            Return to one expected error
          </button>
        </>
      )}
      <small>Numerical illustration · Open Proofs for exact Lean statements.</small>
    </section>
  )
}

function HorizonPanel() {
  const [m, setM] = useState(100)
  const [b, setB] = useState(1)
  const h = horizon(m, b)
  const pct = (p: number) => (100 * p).toFixed(3) + '%'
  return (
    <section className="rfNote rfLab rfCert" aria-label="Whole forecast comparison">
      <div className="row">
        <b>Every prediction correct</b>
        <span>One expected error</span>
      </div>
      <small>Forecast length</small>
      <div className="rfPresets">
        {[10, 100, 1000, 10000].map((v) => (
          <button className="plain" key={v} aria-pressed={m === v} onClick={() => setM(v)}>
            {v.toLocaleString('en-US')} trials
          </button>
        ))}
      </div>
      <small>Observed failures</small>
      <div className="rfPresets">
        {[1, 2, 10, 100].map((v) => (
          <button className="plain" key={v} aria-pressed={b === v} onClick={() => setB(v)}>
            {v - 1} {v === 2 ? 'failure' : 'failures'}
          </button>
        ))}
      </div>
      <p>
        Laplace history · {h.successes.toLocaleString('en-US')} successes, {h.failures} failures.
        Both models give {pct(h.marginal)} for each future position before observing the block.
      </p>
      <figure className="rfHorizon">
        {(
          [
            ['Shared rate', h.shared],
            ['Independent trials', h.independent],
          ] as const
        ).map(([label, p]) => (
          <div key={label}>
            <div className="row">
              <span>{label}</span>
              <output>{pct(p)}</output>
            </div>
            <div className="rfTrack">
              <div style={{ width: p * 100 + '%' }} />
            </div>
          </div>
        ))}
        <figcaption>Bars span 0 to 100%. The vertical line marks 1/e.</figcaption>
      </figure>
      <div className="row">
        <span>Shared limit at fixed b = {b}</span>
        <output>{pct(h.limit)}</output>
      </div>
      <small>
        Changing the forecast length also changes the history to keep one expected error. Both laws
        have reversible deterministic realizations. Open Proofs for the exact claims.
      </small>
    </section>
  )
}
