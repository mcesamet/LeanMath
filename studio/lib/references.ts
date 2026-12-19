import { blueprints, laws, theorems, instance, type Blueprint } from './blueprints.ts'
import { type Project } from './models.ts'
import { bayesGraph } from './circuit.ts'

export const reading = {
  mit: {
    title: 'Probabilistic Systems Analysis and Applied Probability',
    author: 'MIT OpenCourseWare',
    url: 'https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-videos/',
  },
  induction: {
    title: 'The Problem of Induction',
    author: 'Stanford Encyclopedia of Philosophy',
    url: 'https://plato.stanford.edu/entries/induction-problem/',
  },
  causal: {
    title: 'Causal Determinism',
    author: 'Stanford Encyclopedia of Philosophy',
    url: 'https://plato.stanford.edu/entries/determinism-causal/',
  },
  book: {
    title: 'Introduction to Probability, Statistics, and Random Processes',
    author: 'Hossein Pishro-Nik',
    url: 'https://www.probabilitycourse.com/',
  },
  lean: {
    title: 'Probability mass functions',
    author: 'Mathlib documentation',
    url: 'https://leanprover-community.github.io/mathlib4_docs/Mathlib/Probability/ProbabilityMassFunction/Basic.html',
  },
}
type Kind = 'Definition' | 'Formula' | 'Theorem'
export type Reference = {
  id: string
  title: string
  topic: string
  kind: Kind
  tex: string
  summary: string
  reason: string
  example?: string
  proofs: string[]
  lecture: number
  source: keyof typeof reading
}
const R = (names: string) =>
  names
    .split(' ')
    .filter(Boolean)
    .map((n) => 'References.' + n)
function ref(
  id: string,
  title: string,
  topic: string,
  kind: Kind,
  tex: string,
  summary: string,
  reason: string,
  lecture: number,
  example?: string,
  names = '',
  source: keyof typeof reading = 'book',
): Reference {
  return {
    id,
    title,
    topic,
    kind,
    tex,
    summary,
    reason,
    lecture,
    example,
    proofs: R(names),
    source,
  }
}
const inference = 'Inference',
  systems = 'Dynamics',
  base = 'Foundations',
  rv = 'Random variables',
  bounds = 'Bounds & limits',
  mom = 'Moments'
const core: Reference[] = [
  ref(
    'laplace',
    'Laplace’s rule of succession',
    inference,
    'Theorem',
    'P(X_{n+1}=1\\mid s,f)=\\frac{s+1}{s+f+2}',
    'Assume a uniform prior on the success rate and conditionally independent Bernoulli trials with that same rate. Observe s successes and f failures in n = s + f trials.',
    'Integrate the ordered likelihood tˢ(1−t)ᶠ over the unit interval to get Z(s,f). Appending a success changes it to Z(s+1,f). The next success probability is their ratio. Split Z(s,f) into the success and failure branches. Starting at Z(s,0)=1/(s+1), induction gives the ratio and proves the denominator stays positive.',
    21,
    'posterior',
    'succession evidence_step split_evidence evidence_zero graph_bridge worked',
    'induction',
  ),
  ref(
    'certainty',
    'The certainty asymptote',
    inference,
    'Theorem',
    '1-p_s=\\frac{f+1}{s+f+2},\\qquad p_s\\to 1',
    'Hold the failure count fixed while successes grow without bound. The posterior predictive probability stays strictly below one at every finite count.',
    'Subtract the predictive ratio from one. Its numerator stays fixed while the denominator grows. Differentiating the continuous extension gives a strictly positive slope (f+1)/(x+f+2)² tending to zero. The graph has a horizontal asymptote. There is no finite point of tangency. If successes and failures grow equally the prediction instead stays at one half.',
    21,
    'posterior',
    'finite_uncertainty uncertainty limit_one continuous_limit slope flattening',
    'induction',
  ),
  ref(
    'gain',
    'Marginal information from success',
    inference,
    'Theorem',
    'p_{s+1}-p_s=\\frac{f+1}{(s+f+2)(s+f+3)}',
    'For fixed f each additional success increases the prediction by a smaller amount. This is a change in probability, measured in probability units.',
    'Subtract the two fractions over a common denominator. Their cross products differ by f+1. The numerator is fixed and positive and the denominator strictly increases.',
    21,
    'posterior',
    'next_gain',
    'induction',
  ),
  ref(
    'threshold',
    'Evidence for a target confidence',
    inference,
    'Theorem',
    '1-p_s\\le\\varepsilon\\iff f+1\\le\\varepsilon(s+f+2)',
    'This threshold concerns a predictive probability under the uniform prior. It does not give a frequentist confidence interval.',
    'Multiply by the strictly positive denominator of the gap. With no failures, a gap at most 0.01 requires at least 98 successes. With one failure, it requires at least 197.',
    21,
    'posterior',
    'threshold worked',
    'induction',
  ),
  ref(
    'determinism',
    'Laplacean determinism',
    systems,
    'Theorem',
    '\\begin{gathered}u_0=v_0,\\quad u_{n+1}=F(u_n),\\\\ v_{n+1}=F(v_n)\\implies u=v\\end{gathered}',
    'In discrete time, assume a complete initial state and the same total, single-valued transition law at every step. The state space can be any type.',
    'Induction proves that each trajectory at time n equals the n-fold iterate of F applied to its initial state. Equal starting states therefore give equal values at every time. Function extensionality identifies the trajectories. This is a conditional result. It asserts neither that the universe obeys such a law nor that F is computable.',
    0,
    undefined,
    'determinism trajectory',
    'causal',
  ),
  ref(
    'observability',
    'When is exact prediction possible?',
    systems,
    'Theorem',
    '\\begin{gathered}(\\exists g,\\ g\\circ h=F^n)\\iff\\\\ \\forall x,y,\\ h(x)=h(y)\\Rightarrow F^n(x)=F^n(y)\\end{gathered}',
    'For a fixed horizon n and nonempty state space, the observer sees h(x) instead of the full state x. Ask whether this observation determines the future state.',
    'A predictor must agree on states with the same observation. Conversely choose a representative of each nonempty observation class. Agreement makes its forecast valid for every member. This existence proof uses choice. A hidden bit with constant observation and a deterministic flip refutes universal predictability.',
    0,
    undefined,
    'forecast_iff hidden_bit',
    'causal',
  ),
  ref(
    'past',
    'Reconstructing the past',
    systems,
    'Theorem',
    'F\\text{ injective},\\quad F^n(x)=F^n(y)\\implies x=y',
    'Forward uniqueness alone does not guarantee a unique past. Injectivity suffices for uniqueness of a predecessor when one exists.',
    'Compose the injective map n times. A constant Boolean map supplies the counterexample without injectivity. Both inputs lead to the same output.',
    0,
    undefined,
    'unique_past lost_past',
    'causal',
  ),
  ref(
    'space',
    'Probability space',
    base,
    'Definition',
    '(\\Omega,\\mathcal F,P),\\qquad P(\\Omega)=1',
    'A sample space, a sigma algebra of events and a nonnegative countably additive measure of total mass one.',
    'On a finite space, assign each outcome a nonnegative weight with weights summing to one. Add the weights in an event to obtain its probability.',
    1,
    'complement',
  ),
  ref(
    'event',
    'Event and indicator',
    base,
    'Definition',
    '\\mathbf 1_A(\\omega)\\in\\{0,1\\},\\quad E[\\mathbf 1_A]=P(A)',
    'An event is a measurable subset of the outcome space. Its indicator is one on the event and zero elsewhere.',
    'Split the expectation into A and its complement. The second term vanishes.',
    1,
    'complement',
  ),
  ref(
    'conditional',
    'Conditional probability',
    base,
    'Definition',
    'P(A\\mid B)=P(A\\cap B)/P(B)',
    'Condition on an event of strictly positive probability. The elementary ratio is undefined when the conditioning probability is zero.',
    'Restrict probability mass to B and divide by its total. The conditional probability of B becomes one.',
    2,
    'posterior',
  ),
  ref(
    'independent',
    'Independence',
    base,
    'Definition',
    'P(A\\cap B)=P(A)P(B)',
    'Independence is a statement about a joint distribution. Pairwise independence need not imply mutual independence.',
    'For positive P(B), dividing both sides by P(B) gives P(A | B)=P(A). Shared causes can invalidate this assumption.',
    3,
    'intersection',
  ),
  ref(
    'partition',
    'Inclusion and exclusion',
    base,
    'Theorem',
    'P(A\\cup B)=P(A)+P(B)-P(A\\cap B)',
    'This identity holds whether or not A and B are independent.',
    'Split A and B into disjoint pieces. Adding their probabilities counts the intersection twice. Subtract it once. The linked graph specializes to independent events.',
    1,
    'union',
  ),
  ref(
    'union-bound',
    'Union bound',
    bounds,
    'Theorem',
    'P(\\bigcup_i A_i)\\le\\sum_i P(A_i)',
    'For a finite or countable union, the sum of probabilities gives an upper bound. Dependence is allowed.',
    'The indicator of a union is bounded by the sum of indicators. Take expectations and use monotone convergence for a countable family. The Lean lemma below treats the independent two-input engine operation only.',
    1,
    'union',
    'union_bound',
  ),
  ref(
    'random',
    'Random variable',
    rv,
    'Definition',
    'X:\\Omega\\to\\mathbb R,\\qquad\\{X\\le x\\}\\in\\mathcal F',
    'A real random variable is a measurable function on a probability space.',
    'The probability of an interval is the probability of its inverse image under X.',
    5,
    'binomial',
  ),
  ref(
    'pmf',
    'Probability mass function',
    rv,
    'Definition',
    'p_X(x)=P(X=x),\\qquad\\sum_x p_X(x)=1',
    'A discrete variable assigns nonnegative probability to countably many possible values with total mass one.',
    'The singleton outcome events are disjoint and exhaust the support. Countable additivity gives the normalization.',
    5,
    'bin-total',
    '',
    'lean',
  ),
  ref(
    'cdf',
    'Cumulative distribution function',
    rv,
    'Definition',
    'F_X(x)=P(X\\le x)',
    'The CDF is nondecreasing and right-continuous with limits zero and one at the two ends of the real line.',
    'Nested events imply monotonicity. Continuity of the measure from above applied to decreasing thresholds gives right continuity.',
    8,
    'at-least',
  ),
  ref(
    'density',
    'Probability density',
    rv,
    'Definition',
    'P(a<X\\le b)=\\int_a^b f_X(t)\\,dt',
    'An absolutely continuous law has a nonnegative density integrating to one. A density value may exceed one.',
    'Integrate the density over an interval to get its probability. A singleton has zero length, hence zero probability under an absolutely continuous law.',
    8,
    'normal',
  ),
  ref(
    'bernoulli',
    'Bernoulli trial',
    rv,
    'Definition',
    'P(X=1)=p,\\quad P(X=0)=1-p',
    'A binary trial with success probability p between zero and one. No independence assumption is needed for one trial.',
    'The mean is p. Since X²=X, the variance equals p−p².',
    13,
    'complement',
  ),
  ref(
    'beta',
    'Beta–Bernoulli update',
    inference,
    'Formula',
    '\\theta\\mid s,f\\sim\\operatorname{Beta}(\\alpha+s,\\beta+f)',
    'Use a beta prior with positive shape parameters and independent trials conditional on their common success rate.',
    'Multiply the beta density by the Bernoulli likelihood. The exponents increase by the success and failure counts. For α=β=1 this yields Laplace’s rule.',
    21,
    'posterior',
  ),
  ref(
    'expectation',
    'Mathematical expectation',
    mom,
    'Definition',
    'E[X]=\\sum_x x p_X(x)',
    'For an integrable discrete variable, the expectation is its probability-weighted average.',
    'Absolute summability makes the order of the sum immaterial. For a density, replace the sum by an integral.',
    5,
    'binomial',
  ),
  ref(
    'linearity',
    'Linearity of expectation',
    mom,
    'Theorem',
    'E[aX+bY]=aE[X]+bE[Y]',
    'For integrable variables and constants a and b, dependence does not affect linearity.',
    'Expand the integral of the linear combination and distribute the integral. Independence is unnecessary.',
    5,
    'mixture',
  ),
  ref(
    'variance',
    'Variance',
    mom,
    'Definition',
    '\\operatorname{Var}(X)=E[(X-\\mu)^2]=E[X^2]-\\mu^2',
    'Assume a finite second moment and μ=E[X]. Variance measures squared spread about the mean.',
    'Expand the square and use linearity with E[X]=μ. Nonnegativity follows from the square.',
    6,
    'normal',
  ),
  ref(
    'covariance',
    'Covariance',
    mom,
    'Definition',
    '\\operatorname{Cov}(X,Y)=E[XY]-E[X]E[Y]',
    'For square-integrable variables, covariance measures linear co-movement. Zero covariance need not imply independence.',
    'Expand the product of centered variables and take expectations. If X and Y are independent, E[XY]=E[X]E[Y].',
    11,
    'bivariate',
  ),
  ref(
    'tower',
    'Law of iterated expectation',
    mom,
    'Theorem',
    'E[E[X\\mid Y]]=E[X]',
    'The conditional expectation of an integrable variable has the same unconditional mean.',
    'In the discrete case weight each conditional mean by its conditioning probability. The product rule restores the joint probabilities. Sum over y, then over x.',
    12,
    'total',
  ),
  ref(
    'markov-bound',
    'Markov’s inequality',
    bounds,
    'Theorem',
    'P(X\\ge a)\\le E[X]/a',
    'Assume a nonnegative random variable with finite mean and a positive threshold. The Lean proof uses finite nonnegative weights.',
    'Pointwise, a times the event indicator is bounded by X. Take the weighted sum and divide by a.',
    19,
    undefined,
    'finite_markov',
  ),
  ref(
    'chebyshev',
    'Chebyshev’s inequality',
    bounds,
    'Theorem',
    'P(|X-\\mu|\\ge a)\\le\\operatorname{Var}(X)/a^2',
    'Assume finite variance and a positive threshold. The formal finite version accepts any center and bounds the squared deviation event.',
    'Apply Markov’s inequality to the nonnegative squared deviation with threshold a². At the mean its expectation is the variance.',
    19,
    undefined,
    'finite_chebyshev finite_markov',
  ),
  ref(
    'wlln',
    'Weak law of large numbers',
    bounds,
    'Theorem',
    'P(|\\bar X_n-\\mu|\\ge\\varepsilon)\\le\\frac{\\sigma^2}{n\\varepsilon^2}',
    'For independent identically distributed variables with finite variance, the sample mean converges in probability to the common mean.',
    'Independence makes the variance of the sum nσ². Dividing by n² gives the variance of the average. Apply Chebyshev and take the limit for any fixed positive ε.',
    19,
    'binomial',
  ),
  ref(
    'clt',
    'Central limit theorem',
    bounds,
    'Theorem',
    '\\frac{\\sqrt{n}(\\bar X_n-\\mu)}{\\sigma}\\xrightarrow{d}\\mathcal N(0,1)',
    'Assume independent identically distributed variables with positive finite variance. This is convergence in distribution.',
    'Proof outline. Standardize each variable. The characteristic function near zero is 1−t²/2+o(t²). Evaluate at t/√n, raise to power n using independence, and use the continuity theorem for characteristic functions.',
    20,
    'normal',
  ),
  ref(
    'markov-property',
    'Markov property',
    'Stochastic processes',
    'Definition',
    'P(X_{n+1}=j\\mid X_0,\\ldots,X_n)=P(X_{n+1}=j\\mid X_n)',
    'In a discrete Markov process the current state contains all the past information needed for the next-state distribution.',
    'For a two-state chain, condition on the current state to propagate its distribution. Deterministic transitions are the special case of point masses.',
    16,
    'markov',
  ),
  ref(
    'poisson-process',
    'Poisson process',
    'Stochastic processes',
    'Definition',
    'N(t+h)-N(t)\\sim\\operatorname{Pois}(\\lambda h)',
    'A homogeneous Poisson counting process starts at zero, has independent stationary increments and Poisson counts with rate λ per unit time.',
    'Independent increments give independent counts in disjoint intervals. The probability of no arrival over length h is exp(−λh).',
    14,
    'poisson',
  ),
]

const explanations: Record<string, [number, string]> = {
  posterior: [
    2,
    'Multiply the prior by the likelihood. Divide by the sum of that joint rate and its complementary branch.',
  ],
  sequential: [
    2,
    'Apply Bayes twice. Conditional independence lets the two likelihoods multiply within each hypothesis. Cancel the intermediate normalizing factor.',
  ],
  'false-discovery': [
    2,
    'The false positive branch has mass (1−p)b. Normalize it by the total mass of positive tests.',
  ],
  'negative-test': [
    2,
    'The true negative branch has mass (1−p)b. False negatives contribute p(1−a) to the same denominator.',
  ],
  total: [
    2,
    'Split the event into two disjoint pieces according to whether A holds. Use the product rule on each piece.',
  ],
  bayes: [
    2,
    'Write the same joint mass as P(A | B)P(B) and P(B | A)P(A). Solve for the first conditional probability.',
  ],
  mixture: [
    12,
    'Condition on the first gate. Inside its second branch apply total probability again. The component weights are u, (1−u)v and (1−u)(1−v).',
  ],
  markov: [
    16,
    'The probability of state one evolves by T(x)=b+(a−b)x. Substitute the first update into the second.',
  ],
  majority: [
    3,
    'Three sequences have exactly two successes, each of probability p²(1−p). Add the probability p³ of three successes.',
  ],
  standby: [
    3,
    'The disjoint success paths are primary success and primary failure followed by a working switch and backup.',
  ],
  'parallel-series': [
    3,
    'Each stage fails only if all of its units fail. Complement each failure probability and multiply the independent stage probabilities.',
  ],
  'series-parallel': [
    3,
    'A single chain succeeds with probability pᵐ. A system failure requires all n chains to fail. Complement this joint failure.',
  ],
  all: [3, 'Apply independence successively. Multiplying n identical factors gives the nth power.'],
  'at-least': [
    13,
    'The complementary event has no successes. Multiply the n failure probabilities and subtract from one.',
  ],
  wait: [
    13,
    'A first arrival after n requires n initial failures. A later success is irrelevant to the first n observations.',
  ],
  'first-window': [
    13,
    'Subtract the probability of surviving m+n trials from the probability of surviving m. Factor the first m failure probabilities.',
  ],
  complement: [
    1,
    'The two disjoint alternatives exhaust the space. Their probabilities sum to one.',
  ],
  intersection: [
    3,
    'The product rule reduces to the product of marginals exactly under independence.',
  ],
  union: [
    3,
    'Include the first event, then include the second only when the first is absent. Expand p+(1−p)q.',
  ],
  neither: [
    3,
    'Apply De Morgan’s law to the complement of the union. Multiply the independent failure probabilities.',
  ],
  xor: [3, 'Add the disjoint cases in which only A occurs or only B occurs.'],
  agreement: [
    3,
    'Both succeed or both fail. The agreement probability is the complement of exclusive or.',
  ],
  joint: [
    2,
    'Rearrange the definition of a conditional probability. Use P(A)>0 when deriving the conditional rate by division.',
  ],
  binomial: [
    13,
    'Choose k positions for successes. Each pattern has the same mass by independence. Multiply by the number of patterns.',
  ],
  poisson: [
    14,
    'Use the probability generating function exp(λ(z−1)). Expanding the exponential gives the coefficient of zᵏ.',
  ],
  geometric: [
    13,
    'The first k−1 trials must fail and trial k must succeed. Multiply the corresponding probabilities.',
  ],
  normal: [
    8,
    'Standardize the observation by subtracting the mean and dividing by the positive standard deviation. The change of scale contributes the factor 1/σ.',
  ],
  bivariate: [
    9,
    'Factor the joint density into a marginal standard normal and a conditional normal with mean ρy and variance 1−ρ². Complete the square.',
  ],
  'bin-total': [
    13,
    'Expand (p+(1−p))ⁿ using the binomial theorem. Its value is one, including n=0.',
  ],
  pipeline: [
    3,
    'Start with a bounded rational input. Each event operator preserves the interval and the equality of the reference and optimized values. Apply this successively.',
  ],
}
export const references: Reference[] = [
  ...core,
  ...blueprints.map((b): Reference => {
    const [lecture, reason] = explanations[b.id]
    const law = laws[b.id]
    return {
      id: b.id,
      title: b.name,
      kind: b.kind === 'Theorem' ? 'Theorem' : 'Formula',
      topic: b.topic,
      summary: b.note,
      reason,
      tex: b.tex,
      lecture,
      source: 'book',
      example: b.id,
      proofs: [
        ...(law ? ['Blueprints.' + law] : []),
        ...theorems[b.input.model].map((t) => 'Engine.' + t),
        ...(b.input.circuit?.some((n) => n.op === 'every' || n.op === 'anyOf')
          ? ['Engine.Event.product_eq']
          : []),
      ],
    }
  }),
]
const ids = new Set(references.map((r) => r.id))
export function validCitations(value: unknown) {
  return (
    value === undefined ||
    (Array.isArray(value) &&
      value.length <= references.length &&
      new Set(value).size === value.length &&
      value.every((id) => typeof id === 'string' && ids.has(id)))
  )
}
export function relevant(p?: Project) {
  if (!p) return []
  const ops = new Set([...(p.circuit ?? []).map((n) => n.op), ...(p.steps ?? []).map((n) => n.op)])
  const related = new Set(p.citations ?? [])
  const direct = [
    'bivariate',
    'binomial',
    'poisson',
    'bayes',
    'normal',
    'geometric',
    'pipeline',
    'event',
  ][p.model]
  related.add(direct)
  for (const b of blueprints)
    if (
      b.input.model === p.model &&
      (p.model !== 7 ||
        b.input.circuit?.some((n) => n.op !== 'result' && n.op !== 'atom' && ops.has(n.op)))
    )
      related.add(b.id)
  return references.filter((r) => related.has(r.id) || (r.example && r.example === direct))
}
export function findReferences(list: Reference[], query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/)
  return list.filter((r) => {
    const index = [
      r.id,
      r.kind,
      r.topic,
      r.title,
      r.summary,
      r.reason,
      r.tex,
      ...r.proofs,
      reading[r.source].author,
    ]
      .join(' ')
      .toLowerCase()
    return terms.every((t) => index.includes(t))
  })
}
export const laplaceIds = ['laplace', 'certainty', 'gain', 'threshold']
export function laplaceExample(s: number, f: number): Blueprint {
  if (![s, f].every((n) => Number.isInteger(n) && n >= 0 && n <= 9999))
    throw Error('Use whole counts from 0 to 9,999.')
  const circuit = bayesGraph(0.5, (s + 1) / 10000, (f + 1) / 10000)
  const labels = [
    'Equal branch weights',
    '(s + 1) / 10000',
    '(f + 1) / 10000',
    'Normalize counts',
    'Next success',
  ]
  circuit.forEach((b, i) => {
    b.label = labels[i]
  })
  return {
    id: 'laplace',
    name: 'Laplace · ' + s + ' successes, ' + f + ' failures',
    kind: 'Template',
    topic: 'Inference',
    tex: core[0].tex,
    note: 'Uniform prior. The equal-weight Bayes node normalizes two scaled pseudo-counts. Changing those inputs changes the model. See References → Laplace’s rule of succession.',
    input: { model: 7, args: [], circuit },
  }
}
export function fromReference(r: Reference, b: Blueprint) {
  const p = instance(b, b.input, b.name)
  p.citations = Array.from(new Set([r.id, b.id]))
  return p
}
export function publicSearch(words: string) {
  const term = words.trim() || 'probability'
  return [
    ['arXiv', 'https://arxiv.org/search/?searchtype=all&query=' + encodeURIComponent(term)],
    ['Google Scholar', 'https://scholar.google.com/scholar?q=' + encodeURIComponent(term)],
    [
      'Lean projects on GitHub',
      'https://github.com/search?type=repositories&q=' +
        encodeURIComponent(term + ' language:Lean'),
    ],
    [
      'Mathlib declarations',
      'https://leanprover-community.github.io/mathlib4_docs/search.html?q=' +
        encodeURIComponent(term),
    ],
    ['Reservoir package index', 'https://reservoir.lean-lang.org/'],
  ]
}
export function bibliography(list: Reference[]) {
  const sources = new Set(
    list.flatMap((r) => (r.lecture ? [r.source, 'mit' as const] : [r.source])),
  )
  return [...sources]
    .map((k) => {
      const s = reading[k]
      return (
        '@misc{leanmath-' +
        k +
        ',\n  author = {{' +
        s.author +
        '}},\n  title = {{' +
        s.title +
        '}},\n  url = {' +
        s.url +
        '}\n}'
      )
    })
    .join('\n\n')
}
export type LibraryBundle = {
  files: Record<string, string>
  audit?: { toolchain: string; hashes: Record<string, string>; reports: Record<string, string[]> }
}
export function declaration(bundle: LibraryBundle, key: string) {
  const segments = key.split('.')
  const path = 'LeanMath/' + segments[0] + '.lean'
  const source = bundle.files[path]
  const axioms = bundle.audit?.reports['LeanMath.' + key]
  if (!source || !axioms) return
  const lines = source.split(/\r?\n/)
  const start = lines.findIndex(
    (l) => l.startsWith('theorem ' + segments.at(-1) + ' ') || l === 'theorem ' + segments.at(-1),
  )
  if (start < 0) return
  let end = start + 1
  while (lines[end] && /^\s/.test(lines[end])) end++
  return { path, line: start + 1, source: lines.slice(start, end).join('\n'), axioms }
}
