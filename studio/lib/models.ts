import { type Step, evaluate, validSteps, pipelineFloat } from './algorithm.ts'
import { analyze, bayesGraph, type Circuit } from './circuit.ts'
export const models = [
  {
    name: 'Bivariate normal',
    type: 'Continuous',
    params: ['Correlation ρ', 'Horizontal x', 'Vertical y'],
    init: [0.48, 0, 0],
    tex: String.raw`f(x,y)=\frac{\exp\left(-\frac{x^2-2\rho xy+y^2}{2(1-\rho^2)}\right)}{2\pi\sqrt{1-\rho^2}}`,
    note: 'Joint density of two standard normal variables with correlation ρ. The correlation must lie strictly between −1 and 1.',
    source: 'BivariateNormalDistribution',
  },
  {
    name: 'Binomial',
    type: 'Discrete',
    params: ['Trials n', 'Successes k', 'Success probability p'],
    init: [10, 5, 0.5],
    tex: String.raw`P(X=k)=\binom{n}{k}p^k(1-p)^{n-k}`,
    note: 'Count successes in n independent trials with constant success probability p. Use integers with 0 ≤ k ≤ n ≤ 1000.',
    source: 'BinomialDistribution',
  },
  {
    name: 'Poisson',
    type: 'Discrete',
    params: ['Mean rate λ', 'Count k'],
    init: [4, 3],
    tex: String.raw`P(X=k)=\frac{\lambda^k e^{-\lambda}}{k!}`,
    note: 'Count events in a fixed interval at constant rate λ. Use 0 < λ ≤ 1000 and an integer count from 0 to 1000.',
    source: 'PoissonDistribution',
  },
  {
    name: 'Bayes’ theorem',
    type: 'Inference',
    params: ['Prior P(A)', 'Likelihood P(B | A)', 'Likelihood P(B | ¬A)'],
    init: [0.25, 0.8, 0.2],
    tex: String.raw`P(A\mid B)=\frac{P(B\mid A)P(A)}{P(B)}`,
    note: 'Update a prior using observed evidence. Each input is a probability. The evidence must have positive probability.',
    source: 'BayesTheorem',
  },
  {
    name: 'Normal',
    type: 'Continuous',
    params: ['Mean μ', 'Standard deviation σ', 'Observation x'],
    init: [0, 1, 0],
    tex: String.raw`f(x)=\frac{1}{\sigma\sqrt{2\pi}}e^{-(x-\mu)^2/(2\sigma^2)}`,
    note: 'Density at x for a normal variable with mean μ and positive standard deviation σ. A density may exceed one.',
    source: 'NormalDistribution',
  },
  {
    name: 'Geometric',
    type: 'Discrete',
    params: ['Success probability p', 'First success k'],
    init: [0.3, 3],
    tex: String.raw`P(X=k)=(1-p)^{k-1}p`,
    note: 'Trial index of the first success in independent trials with the same probability. Use 0 < p ≤ 1 and a positive integer k.',
    source: 'GeometricDistribution',
  },
  {
    name: 'Event pipeline',
    type: 'Composite',
    params: ['Initial probability p'],
    init: [0.5],
    tex: String.raw`p_{i+1}=T_i(p_i),\quad 0\leq p_i\leq 1`,
    note: 'Build a sequence of probability operations. Each input is an exact decimal probability. Repeated trials use fresh independent draws.',
    source: 'Probability',
  },
  {
    name: 'Probability graph',
    type: 'Visual',
    params: [],
    init: [],
    tex: '0 \\le P(E) \\le 1',
    note: 'Connect exact probability inputs, event operations and Bayesian updates to one result. Edit each wire to define the calculation.',
    source: 'Probability',
  },
]
export type Project = {
  citations?: string[]
  id: string
  name: string
  model: number
  args: number[]
  notes: string
  tasks: { text: string; done: boolean; solution?: string }[]
  circuit?: Circuit
  changed: number
  checked: boolean
  steps?: Step[]
}
export type Workspace = {
  templates?: import('./blueprints').Snapshot[]
  projects: Project[]
  pin: string
  rev: string
}
export function compute(m: number, params: number[], steps: Step[] = [], circuit?: Circuit) {
  if (m === 7) {
    if (params.length) return null
    try {
      return analyze(circuit ?? bayesGraph()).result?.num ?? null
    } catch {
      return null
    }
  }
  if (m === 6) {
    try {
      return params.length === 1 ? evaluate(params[0], steps).value : null
    } catch {
      return null
    }
  }
  const [a, b, c] = params
  const prob = (v: number) => v >= 0 && v <= 1
  const int = (v: number) => v >= 0 && v <= 1000 && Number.isInteger(v)
  const valid =
    params.length === models[m].params.length &&
    params.every((n) => Number.isFinite(n) && Math.abs(n) <= 1e6) &&
    [
      Math.abs(a) < 1,
      int(a) && int(b) && b <= a && prob(c),
      a > 0 && a <= 1000 && int(b),
      params.every(prob) && a * b + (1 - a) * c > 0,
      b > 0,
      prob(a) && a > 0 && Number.isInteger(b) && b >= 1,
    ][m]
  if (!valid) return null
  let v = 0
  switch (m) {
    case 0: {
      const d = 1 - a * a
      v = Math.exp(-((b - a * c) ** 2 / d + c * c) / 2) / (2 * Math.PI * Math.sqrt(d))
      break
    }
    case 1: {
      if (c === 1 || c === 0) v = Number(b === a * c)
      else {
        let log = b * Math.log(c) + (a - b) * Math.log1p(-c)
        for (let i = 1; i <= Math.min(b, a - b); i++) log += Math.log((a - i + 1) / i)
        v = Math.min(1, Math.exp(log))
      }
      break
    }
    case 2: {
      let log = b * Math.log(a) - a
      for (let i = 2; i <= b; i++) log -= Math.log(i)
      v = Math.exp(log)
      break
    }
    case 3:
      v = (a * b) / (a * b + (1 - a) * c)
      break
    case 4:
      v = Math.exp(-0.5 * ((c - a) / b) ** 2) / (b * Math.sqrt(2 * Math.PI))
      break
    case 5:
      v = a * (1 - a) ** (b - 1)
  }
  return Number.isFinite(v) ? v : null
}
export const format = (v: number) => Number(v.toPrecision(10)).toString()
export function checks(m: number, p: number[], steps: Step[] = [], circuit?: Circuit) {
  const value = compute(m, p, steps, circuit),
    density = m === 0 || m === 4
  const [a, b, c] = p
  let extra = false
  const close = (x: number, y: number) =>
    Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x), Math.abs(y))
  if (value !== null) {
    switch (m) {
      case 7:
        extra = close(value, analyze(circuit ?? bayesGraph()).result!.ref)
        break
      case 6:
        extra = validSteps(steps) && close(value, pipelineFloat(a, steps))
        break
      case 0:
        extra = close(value, compute(0, [a, c, b])!)
        break
      case 1: {
        let sum = 0
        for (let i = 0; i <= a; i++) sum += compute(1, [a, i, c])!
        extra = close(sum, 1)
        break
      }
      case 2:
        extra = b === 0 ? close(value, Math.exp(-a)) : close(value * b, compute(2, [a, b - 1])! * a)
        break
      case 3:
        extra = close(value * (a * b + (1 - a) * c), a * b)
        break
      case 4:
        extra = close(value, compute(4, [a, b, 2 * a - c])!)
        break
      case 5:
        extra = close(value + (1 - a) ** b, (1 - a) ** (b - 1))
    }
  }
  return [
    { name: 'Parameter domain and finite result', pass: value !== null },
    {
      name: density ? 'Nonnegative density' : 'Probability in [0, 1]',
      pass: value !== null && value >= 0 && (density || value <= 1),
    },
    {
      name: [
        'Symmetry under exchange of x and y',
        'Total probability mass equals one',
        'Poisson recurrence or base case',
        'Posterior × evidence equals joint probability',
        'Symmetry around the mean',
        'First-success and survival identity',
        'Reference and exact event calculations agree',
        'Reference and exact graph calculations agree',
      ][m],
      pass: extra,
    },
  ]
}
export function initial(): Workspace {
  const names = [
    'Bivariate Gaussian',
    'Binomial distribution',
    'Poisson arrivals',
    'Bayesian inference',
    'Normal density',
  ]
  const todo = [
    ['Derive the covariance matrix', 'Prove normalization'],
    [],
    ['Check the zero-count case'],
    ['Bound the posterior probability'],
    [],
  ]
  return {
    rev: 'initial',
    pin: 'sample0',
    projects: names.map((name, model) => ({
      id: 'sample' + model,
      name,
      model,
      args: models[model].init,
      changed: 0,
      checked: !todo[model].length && checks(model, models[model].init).every((t) => t.pass),
      tasks: todo[model].map((text) => ({ text, done: false })),
      notes: [
        'Explore how correlation shapes a joint probability density.',
        'Compare the mass function with exact Lean results.',
        'Model arrivals over a fixed time interval.',
        'Update a prior from binary evidence.',
        'Evaluate the Gaussian density at a point.',
      ][model],
    })),
  }
}
