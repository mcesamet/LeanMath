// Dimensionless units. This implements Kinetic.offset, rate and Pilot.branch.
// At both ends of the unsampled interval the perturbation and its derivative vanish.
export function pilotFrame(r: number, t: number) {
  if (!Number.isFinite(r) || r < 0.5 || r > 1.6 || !Number.isFinite(t))
    throw RangeError('Pilot coordinates')
  const R = r * r,
    d = t - 0.5,
    ramp = Math.max(0.25 - d * d, 0),
    a = (2 * Math.abs(R - 1)) / R
  const phase = a * ramp * ramp
  const rate = -4 * a * d * ramp
  const point = (angle: number) => ({ x: r * Math.cos(angle), y: r * Math.sin(angle) })
  const angle = t / R
  return {
    guided: point(angle),
    plus: point(angle + phase),
    minus: point(angle - phase),
    separation: 2 * r * Math.abs(Math.sin(phase)),
    phase,
    rate,
    omega: 1 / R,
    excess: R * rate * rate,
    allowance: (R - 1) ** 2 / R,
    density: R * Math.exp(1 - R),
  }
}
