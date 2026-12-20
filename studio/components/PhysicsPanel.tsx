import PilotPanel from './PilotPanel'
import { useState } from 'react'
import { argonTrace, bellTable } from '../lib/physics'

function BellPanel() {
  const [ticks, set] = useState(70)
  const rows = bellTable(ticks)
  return (
    <section className="rfNote rfLab" aria-label="Bell simulation">
      <div className="row">
        <b>Two-qubit simulation</b>
        <output>CHSH {(ticks / 25).toFixed(2)}</output>
      </div>
      <p>
        Visibility {ticks}/70 ·{' '}
        {ticks > 50
          ? 'Above the local bound'
          : ticks === 50
            ? 'Local boundary'
            : 'Within the local bound'}
      </p>
      <input
        aria-label="Visibility in seventieths"
        className="rfSlider"
        type="range"
        min={0}
        max={70}
        value={ticks}
        onChange={(e) => set(Number(e.target.value))}
      />
      <div className="rfPresets">
        {[
          [0, 'Uniform'],
          [50, 'Local limit'],
          [70, 'Ideal pair'],
        ].map(([v, l]) => (
          <button
            className="plain"
            key={v}
            aria-pressed={ticks === v}
            onClick={() => set(Number(v))}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="rfMatrix">
        <table>
          <caption>Joint probabilities by detector settings</caption>
          <thead>
            <tr>
              <th>i j</th>
              {['00', '01', '10', '11'].map((x) => (
                <th key={x}>{x}</th>
              ))}
              <th>E</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.settings}>
                <th scope="row">{r.settings}</th>
                {r.counts.map((v, i) => (
                  <td key={i}>{(v / 1400).toFixed(3)}</td>
                ))}
                <td>{r.correlation.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>
        Columns 00–11 are outcome pairs. Entries are rounded.{' '}
        {ticks === 70
          ? 'The deterministic joint simulator reproduces each row with 20 seeds and access to both settings.'
          : ticks === 50
            ? 'The local simulator reproduces each row with 28 seeds.'
            : 'Changing visibility mixes the ideal table with uniform noise.'}
      </small>
    </section>
  )
}

function GasPanel() {
  const [steps, set] = useState(160)
  const series = [argonTrace(1, 400), argonTrace(-1, 400)]
  const y = (r: number) => 144 - (r - 0.95) * 100
  return (
    <section className="rfNote rfLab" aria-label="Argon simulation">
      <div className="row">
        <b>Argon pair · reduced units</b>
        <output>t = {(steps / 400).toFixed(4)}</output>
      </div>
      <svg
        viewBox="0 0 420 164"
        role="img"
        aria-label="Separation over one unit of time from opposite starting velocities"
      >
        <path d="M10 4 V144 H410" fill="none" stroke="currentColor" opacity=".3" />
        {series.map((line, j) => (
          <polyline
            key={j}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeDasharray={j ? '5 4' : undefined}
            points={line.map((r, i) => i + 10 + ',' + y(r)).join(' ')}
          />
        ))}
        <path d={'M' + (steps + 10) + ' 4 V144'} stroke="currentColor" opacity=".5" />
        {series.map((line, j) => (
          <circle key={j} cx={steps + 10} cy={y(line[steps])} r="3" fill="currentColor" />
        ))}
        <g fill="currentColor" fontSize="11">
          <text x="10" y="159">
            0
          </text>
          <text x="370" y="159">
            t = 1
          </text>
        </g>
      </svg>
      <input
        aria-label="Argon time step"
        className="rfSlider"
        type="range"
        min={0}
        max={400}
        value={steps}
        onChange={(e) => set(Number(e.target.value))}
      />
      <p>
        Solid · v₀ = +1 · r = {series[0][steps].toFixed(5)}
        <br />
        Dashed · v₀ = −1 · r = {series[1][steps].toFixed(5)}
      </p>
      <small>
        Numerical velocity Verlet simulation with step 0.0025. Lean verifies the update algebra over
        the reals. Floating-point trajectories are illustrative.
      </small>
    </section>
  )
}

function DecayPanel() {
  const [n, set] = useState(3)
  return (
    <section className="rfNote rfLab" aria-label="Decay simulation">
      <b>Radon-222 · {n} half-lives</b>
      <input
        type="range"
        className="rfSlider"
        aria-label="Elapsed half-lives"
        min={0}
        max={10}
        value={n}
        onChange={(e) => set(Number(e.target.value))}
      />
      <p>
        Survival 1/{2 ** n} · {1024 / 2 ** n} of 1,024 equally spaced seeds remain
      </p>
      <progress max={1024} value={1024 / 2 ** n} aria-label="Surviving seeds" />
      <small>
        Seed k/1024 survives while k/1024 &lt; 2⁻ⁿ. These counts illustrate the threshold rule.
      </small>
    </section>
  )
}

export function PhysicsPanel({ id }: { id: string }) {
  if (id === 'pilot' || id === 'pilot-gap' || id === 'pilot-inverse') return <PilotPanel />
  if (id === 'bell' || id.startsWith('bell-')) return <BellPanel />
  if (id === 'argon' || id === 'hidden-speed') return <GasPanel />
  if (id === 'radon') return <DecayPanel />
  return null
}
