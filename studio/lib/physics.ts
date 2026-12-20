// Visibility is in 70ths so both the ideal table and the local boundary are exact.
export function bellTable(ticks: number) {
  if (!Number.isInteger(ticks) || ticks < 0 || ticks > 70) throw RangeError('Visibility')
  return [3, 3, 4, -4].map((k, i) => {
    const same = 350 + ticks * k
    const other = 700 - same
    return {
      settings: ['00', '01', '10', '11'][i],
      counts: [same, other, other, same],
      correlation: (same - other) / 700,
    }
  })
}

export function argonTrace(velocity: number, steps: number) {
  if (
    !Number.isFinite(velocity) ||
    Math.abs(velocity) > 1 ||
    !Number.isInteger(steps) ||
    steps < 0 ||
    steps > 400
  )
    throw RangeError('Trajectory')
  const force = (r: number) => (24 * (2 - r ** 6)) / r ** 13
  const h = 0.0025
  let r = 1,
    v = velocity
  const trace = [r]
  for (let i = 0; i < steps; i++) {
    v += (h / 2) * force(r)
    r += h * v
    if (!(r > 0 && Number.isFinite(r))) throw RangeError('Nonphysical separation')
    v += (h / 2) * force(r)
    trace.push(r)
  }
  return trace
}
