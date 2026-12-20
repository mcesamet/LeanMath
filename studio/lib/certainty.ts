// Floating-point exploration of the exact identities in LeanMath.Certainty.
export function recoveryWindow(n: number, c: number) {
  const load = Math.exp(-c)
  if (!Number.isSafeInteger(n) || n < 2 || !Number.isFinite(c) || load > n / 2)
    throw new RangeError('Choose a nonnegative budget and at least two decisions')
  const error = load / n
  const logCost = (n / 2) * Math.exp(c) - 1
  return {
    load,
    logCost,
    success: Math.exp(n * Math.log1p(-error)),
    limit: Math.exp(-load),
    gradient: load * Math.exp((n - 1) * Math.log1p(-error)),
  }
}

// Normalize the larger marginal to exp(-c), so the open domain is c > 0.
export function errorPair(ratio: number, c: number) {
  if (!Number.isFinite(ratio) || ratio < 1 || !Number.isFinite(c) || c < 0)
    throw new RangeError('Use A/B ≥ 1 and c ≥ 0')
  const p = Math.exp(-c)
  const q = p / ratio
  return {
    success: (1 - p) * (1 - q),
    curvature: 4 * p * q - p - q,
    center: Math.log1p(1 / ratio),
    inflection: ratio < 3 ? Math.log(4 / (ratio + 1)) : null,
  }
}

// Calibrate a Laplace posterior with m predictions and b observed failures plus one.
// The product follows the one branch on which every prediction succeeds.
export function horizon(m: number, b: number) {
  if (!Number.isInteger(m) || m < 2 || m > 10000 || !Number.isInteger(b) || b < 1 || b > 10000)
    throw new RangeError('Use 2–10000 predictions and a positive shape up to 10000')
  let logSuccess = 0
  for (let j = 0; j < m; j++) logSuccess += Math.log1p(-b / (b * m + j))
  return {
    successes: b * (m - 1) - 1,
    failures: b - 1,
    marginal: 1 - 1 / m,
    shared: Math.exp(logSuccess),
    independent: Math.exp(m * Math.log1p(-1 / m)),
    limit: Math.exp(-b * Math.log1p(1 / b)),
  }
}
