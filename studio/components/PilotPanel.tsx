import { useState } from 'react'
import { pilotFrame } from '../lib/pilot'

function fmt(x: number) {
  return x.toFixed(4)
}
export default function PilotPanel() {
  const [radius, setRadius] = useState(55)
  const [step, setStep] = useState(50)
  const r = radius / 100,
    t = step / 100
  const sample = pilotFrame(r, t)
  const point = (p: { x: number; y: number }) => ({ cx: 101 + 54 * p.x, cy: 102 - 54 * p.y })
  const trace = Array.from({ length: 101 }, (_, i) =>
    [24 + 1.66 * i, 157 - 300 * pilotFrame(r, i / 100).separation].join(','),
  ).join(' ')
  return (
    <section className="rfNote rfLab rfPilot" aria-label="Bohmian comparison">
      <div className="row">
        <b>Trajectory comparison</b>
        <output>{r === 1 ? 'Unique on the peak ring' : 'Two paths allowed'}</output>
      </div>
      <p>
        Both alternatives follow the guided orbit outside 0 &lt; t &lt; 1. Inside this gap they
        preserve the mean current and satisfy the proposed speed bound.
      </p>
      <div className="pilotViews">
        <div>
          <span>Configuration · x, y</span>
          <svg
            viewBox="0 0 202 200"
            role="img"
            aria-label="Two particles on the configuration plane"
          >
            <g stroke="currentColor" fill="none">
              <path opacity=".2" d="M5 102H197 M101 6V198" />
              <circle opacity=".5" cx={101} cy={102} r={54} strokeDasharray="2 3" />
              <circle cx={101} cy={102} r={54 * r} strokeWidth={1.3} />
              <path
                strokeDasharray="3 2"
                d={`M${point(sample.plus).cx} ${point(sample.plus).cy} L${point(sample.minus).cx} ${point(sample.minus).cy}`}
              />
              <circle {...point(sample.plus)} r="5" fill="var(--paper)" strokeWidth={2} />
              <circle {...point(sample.minus)} r="3" fill="currentColor" />
            </g>
            <g fill="currentColor" fontSize={10}>
              <text x="108" y="12">
                y
              </text>
              <text x="191" y="97">
                x
              </text>
              <path
                transform={`translate(${point(sample.guided).cx} ${point(sample.guided).cy})`}
                d="M-4 -4L4 4M-4 4L4 -4"
                stroke="currentColor"
                strokeWidth={1.5}
              />
            </g>
          </svg>
        </div>
        <div>
          <span>Distance between paths</span>
          <svg
            viewBox="0 0 202 200"
            role="img"
            aria-label="Branch separation during the unobserved interval"
          >
            <g stroke="currentColor" fill="none">
              <path d="M24 37H190 M24 97H190 M24 157H190" opacity=".2" />
              <path d={`M${24 + 166 * t} 30V157`} opacity=".6" strokeDasharray="2 3" />
              <polyline points={trace} strokeWidth="1.8" />
              <circle
                cx={24 + 166 * t}
                cy={157 - 300 * sample.separation}
                r="3"
                fill="currentColor"
              />
            </g>
            <g fill="currentColor" fontSize={10}>
              <text x="2" y="40">
                0.4
              </text>
              <text x="2" y="100">
                0.2
              </text>
              <text x="11" y="160">
                0
              </text>
              <text x="24" y="174">
                0
              </text>
              <text x="100" y="174">
                0.5
              </text>
              <text x="169" y="174">
                t = 1
              </text>
            </g>
          </svg>
        </div>
      </div>
      <small>× guided · ○ and ● alternatives · dotted ring at peak density</small>
      <label>
        Starting radius <output>{r.toFixed(2)}</output>
        <input
          type="range"
          min={50}
          max={160}
          value={radius}
          className="rfSlider"
          aria-label="Starting radius"
          onChange={(e) => setRadius(Number(e.target.value))}
        />
      </label>
      <div className="rfPresets">
        {[
          [55, 'Inner'],
          [100, 'Peak ring'],
          [150, 'Outer'],
        ].map(([v, l]) => (
          <button
            className="plain"
            key={v}
            aria-pressed={radius === v}
            onClick={() => setRadius(Number(v))}
          >
            {l}
          </button>
        ))}
      </div>
      <label>
        Time <output>{t.toFixed(2)}</output>
        <input
          type="range"
          min={0}
          max={100}
          value={step}
          className="rfSlider"
          aria-label="Oscillator time"
          onChange={(e) => setStep(Number(e.target.value))}
        />
      </label>
      <dl>
        <div>
          <dt>Separation</dt>
          <dd>{fmt(sample.separation)}</dd>
        </div>
        <div>
          <dt>Density / peak</dt>
          <dd>{fmt(sample.density)}</dd>
        </div>
        <div>
          <dt>Excess mean squared speed</dt>
          <dd>{fmt(sample.excess)}</dd>
        </div>
        <div>
          <dt>Allowed excess</dt>
          <dd>{fmt(sample.allowance)}</dd>
        </div>
      </dl>
      <small>
        Each point is a joint configuration of two one-dimensional particles. The plot evaluates the
        formulas numerically. Lean checks the corresponding real-valued paths.
      </small>
    </section>
  )
}
