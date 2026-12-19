import { arrange, bayesGraph, type Circuit } from '../lib/circuit'
import { memo } from 'react'
import { compute } from '../lib/models'
const r = (x: number) => Number(x.toFixed(2))
function mesh(rho: number) {
  const pt = (u: number, v: number, h = true) => {
    const x = (u + v) * 0.7071,
      y = (v - u) * 0.7071
    const z = h ? Math.exp(-0.5 * ((x * x) / (1 + rho) + (y * y) / (1 - rho))) : 0
    return r(277 + u * 53 - v * 30) + ',' + r(165 + u * 9 + v * 13 - 131 * z)
  }
  const strips = [],
    grid = []
  for (let i = -3; i <= 3; i++) {
    grid.push(
      <path
        key={i}
        d={
          'M' +
          pt(i, -3, false) +
          ' L' +
          pt(i, 3, false) +
          ' M' +
          pt(-3, i, false) +
          ' L' +
          pt(3, i, false)
        }
      />,
    )
  }
  const n = 44
  for (let j = 0; j < n; j++) {
    const v = (j * 6) / n - 3,
      w = ((j + 1) * 6) / n - 3
    const row = (a: number) => Array.from({ length: n + 1 }, (_, i) => pt((i * 6) / n - 3, a))
    const back = row(v),
      front = row(w)
    strips.push(
      <g key={j}>
        <polygon
          points={[...back, ...front.slice().reverse()].join(' ')}
          fill="url(#paper)"
          stroke="none"
        />
        <path
          d={'M' + front.join(' L') + back.map((p, i) => ' M' + p + ' L' + front[i]).join('')}
        />
      </g>,
    )
  }
  return (
    <svg aria-label="Wireframe of a bivariate Gaussian density" role="img" viewBox="0 0 560 258">
      <defs>
        <linearGradient
          id="paper"
          x2="0"
          y2="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="scale(1 250)"
        >
          <stop stopColor="var(--surface)" />
          <stop offset=".7" stopColor="var(--muted)" />
          <stop offset="1" stopColor="var(--hover)" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="var(--edge)" strokeWidth=".8">
        <path
          d="M10 165 L275 246 L547 131 M82 209 L401 74 M111 76 L517 207"
          strokeDasharray="3 5"
        />
        {grid}
        <path
          d="M28 151V43m-3 20h6m-6 26h6m-6 26h6m-6 26h6 M28 99L187 166"
          stroke="var(--wire)"
          strokeDasharray="3 3"
        />
      </g>
      <g stroke="var(--ink)" strokeWidth=".83" fill="none" strokeLinejoin="round">
        {strips}
      </g>
      <g fontStyle="italic" fontSize="15" fontFamily="Georgia" fill="var(--secondary)">
        <text x="16" y="34">
          f(x, y)
        </text>
        <text x="453" y="220">
          x
        </text>
        <text x="72" y="218">
          y
        </text>
      </g>
    </svg>
  )
}
export const Graph = memo(function Graph({
  model,
  args,
  mini = false,
  steps,
  circuit,
}: {
  model: number
  args: number[]
  mini?: boolean
  circuit?: Circuit
  steps?: import('../lib/algorithm').Step[]
}) {
  if (model === 7) {
    const nodes = arrange(circuit ?? bayesGraph())
    const x = Math.max(...nodes.map((n) => n.x)),
      y = Math.min(...nodes.map((n) => n.y)),
      h = Math.max(...nodes.map((n) => n.y)) - y
    return (
      <svg
        role="img"
        aria-label="Probability graph preview"
        viewBox={[-90, y - 95, x + 180, h + 190].join(' ')}
      >
        {nodes.flatMap((n) =>
          n.inputs.map((id, i) => {
            const s = nodes.find((b) => b.id === id)
            return s ? (
              <path
                key={n.id + ':' + i}
                d={
                  'M' +
                  s.x +
                  ' ' +
                  s.y +
                  ' C' +
                  (s.x + 180) +
                  ' ' +
                  s.y +
                  ' ' +
                  (n.x - 180) +
                  ' ' +
                  n.y +
                  ' ' +
                  n.x +
                  ' ' +
                  n.y
                }
                fill="none"
                stroke="var(--wire)"
                strokeWidth={mini ? 13 : 4}
              />
            ) : null
          }),
        )}
        {nodes.map((n) => (
          <g key={n.id}>
            <rect
              x={n.x - 65}
              y={n.y - 40}
              width="130"
              height="80"
              rx="14"
              fill={n.op === 'result' ? 'var(--ink)' : 'var(--surface)'}
              stroke="var(--ink)"
              strokeWidth={mini ? 12 : 4}
            />
            <circle
              cx={n.x}
              cy={n.y}
              r="14"
              fill={n.op === 'result' ? 'var(--surface)' : 'var(--ink)'}
            />
          </g>
        ))}
      </svg>
    )
  }
  if (model === 6) {
    const ops = steps ?? [
      { op: 'anyOf' as const, value: 3, weight: 0.5 },
      { op: 'both' as const, value: 0.5, weight: 0.5 },
    ]
    const list = [args[0], ...ops.map((_, i) => compute(6, args, ops.slice(0, i + 1)) ?? 0)]
    const dx = 440 / Math.max(1, list.length - 1)
    const pts = list.map((v, i) => [40 + i * dx, 201 - v * 164])
    return (
      <svg viewBox="0 0 520 240" aria-label="Probability by calculation step">
        <path d="M35 37H484 M35 119H484 M35 201H484" stroke="var(--edge)" strokeDasharray="5 5" />
        <polyline
          points={pts.map((p) => p.join(',')).join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth={mini ? 14 : 2}
        />
        {pts.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={mini ? 20 : 5} fill="currentColor" />
            {!mini && (
              <text x={x} y={226} textAnchor="middle" fontSize="13">
                {i}
              </text>
            )}
          </g>
        ))}
      </svg>
    )
  }
  if (model === 0 && !mini) return mesh(Math.max(-0.98, Math.min(0.98, args[0])))
  let points: number[] = []
  const [a, b, c] = args,
    bars = [1, 2, 5].includes(model)
  const n =
    model === 1
      ? Math.min(80, a)
      : model === 2
        ? Math.min(80, Math.ceil(a + 5 * Math.sqrt(a) + 4))
        : model === 5
          ? 15
          : 80
  if (model === 0 && mini)
    return (
      <svg viewBox="0 0 60 48" fill="none" stroke="currentColor" strokeWidth="2.2">
        {[0, 1, 2, 3, 4].map((i) => (
          <ellipse
            key={i}
            cx="30"
            cy="24"
            rx={6 + 5 * i}
            ry={3 + 2.5 * i}
            transform="rotate(-32 30 24)"
          />
        ))}
      </svg>
    )
  for (let i = 0; i <= n; i++) {
    const x = i / Math.max(1, n)
    const value =
      model === 3
        ? compute(3, [x, b, c])
        : model === 4
          ? compute(4, [a, b, a + 8 * b * (x - 0.5)])
          : model === 1
            ? compute(1, [a, Math.round(a * x), c])
            : model === 2
              ? compute(2, [a, Math.round(x * Math.ceil(a + 5 * Math.sqrt(a) + 4))])
              : compute(5, [a, i + 1])
    points.push(value || 0)
  }
  const hi = Math.max(...points, 1e-50)
  const w = mini ? 60 : 520,
    h = mini ? 46 : 234,
    dx = (w - 10) / points.length
  return (
    <svg viewBox={'0 0 ' + w + ' ' + h} role="img" aria-label="Model shape preview">
      {!mini && (
        <path d="M5 6V229H515M5 173H515M5 117H515M5 61H515" stroke="var(--border)" fill="none" />
      )}
      {bars ? (
        points.map((p, i) => (
          <rect
            key={i}
            x={5 + dx * i}
            y={h - 5 - ((h - 12) * p) / hi}
            width={dx * 0.71}
            height={Math.max(0.6, ((h - 12) * p) / hi)}
            fill="currentColor"
          />
        ))
      ) : (
        <polyline
          points={points
            .map((p, i) => r(4 + (i * (w - 8)) / n) + ',' + r(h - 5 - ((h - 12) * p) / hi))
            .join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth={mini ? 3 : 1.8}
        />
      )}
    </svg>
  )
})
