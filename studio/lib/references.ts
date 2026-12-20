import { blueprints, laws, theorems, instance, type Blueprint } from './blueprints.ts'
import { type Project } from './models.ts'
import { bayesGraph } from './circuit.ts'

export const reading = {
  certification: {
    author: 'D. Hangleiter et al.',
    title: 'Direct certification of a class of quantum simulations',
    url: 'https://arxiv.org/abs/1602.00703',
  },
  hydro: {
    author: 'K. Renziehausen and I. Barth',
    title: 'Many-particle quantum hydrodynamics',
    url: 'https://arxiv.org/abs/1707.04474',
  },
  transform: {
    author: 'R. L. Frank and R. Seiringer',
    title: 'Non-linear ground state representations and sharp Hardy inequalities',
    url: 'https://arxiv.org/abs/0803.0503',
  },
  tensor: {
    author: 'S. Sen and E. I. Tellgren',
    title:
      'A local tensor that unifies kinetic energy density and vorticity dependent exchange-correlation functionals',
    url: 'https://arxiv.org/abs/1805.06043',
  },
  bohm: {
    title: 'Bohmian mechanics',
    author: 'Stanford Encyclopedia of Philosophy',
    url: 'https://plato.stanford.edu/entries/qm-bohm/',
  },
  existence: {
    title: 'On the global existence of Bohmian mechanics',
    author: 'K. Berndl et al.',
    url: 'https://arxiv.org/abs/quant-ph/9503013',
  },
  alternatives: {
    title: 'Bohmian mechanics revisited',
    author: 'E. Deotto and G. C. Ghirardi',
    url: 'https://arxiv.org/abs/quant-ph/9704021',
  },
  logic: {
    title: 'Quantum logic and probability theory',
    author: 'Stanford Encyclopedia of Philosophy',
    url: 'https://plato.stanford.edu/entries/qt-quantlog/',
  },
  kinetic: {
    title: 'Energy densities in quantum mechanics',
    author: 'Quantum (2024)',
    url: 'https://quantum-journal.org/papers/q-2024-01-10-1223/',
  },
  experiment: {
    title:
      'Loophole-free Bell inequality violation using electron spins separated by 1.3 kilometres',
    author: 'B. Hensen et al. · Nature (2015)',
    url: 'https://www.nature.com/articles/nature15759',
  },
  quantum: {
    title: 'CHSH inequality',
    author: 'IBM Quantum',
    url: 'https://quantum.cloud.ibm.com/docs/en/tutorials/chsh-inequality',
  },
  bellTheory: {
    title: 'Bell’s theorem',
    author: 'Stanford Encyclopedia of Philosophy',
    url: 'https://plato.stanford.edu/entries/bell-theorem/',
  },
  argon: {
    title: 'Molecular dynamics · Lennard-Jones model for argon',
    author: 'Michigan State University',
    url: 'https://web.pa.msu.edu/people/duxbury/courses/phy480/mdlecture2.pdf',
  },
  radon: {
    title: 'Radionuclides · Radon',
    author: 'US Environmental Protection Agency',
    url: 'https://www.epa.gov/radiation/radionuclides',
  },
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
    .map((n) => (n.includes('.') ? n : 'References.' + n))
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
    'unique-history',
    'When one state fixes all time',
    systems,
    'Theorem',
    '\\forall x\\;\\exists!\\,u:\\mathbb Z\\to S,\\quad u_0=x,\\quad P(u_t,\\{u_{t+1}\\})>0\\ \\forall t',
    'Start with a time-homogeneous Markov evolution on a measurable space with measurable singletons. Assume a common sequence of scheduled times tending to infinity at which each state’s exact return probability tends to one.',
    'The return theorem gives a deterministic law whose orbits are cycles. This makes the law bijective. Positive and negative powers construct the entire history. Induction in each direction proves uniqueness. The return premise concerns complete states, even those an observer cannot see.',
    0,
    undefined,
    'TwoSided.unique_history TwoSided.orbit TwoSided.cycle_bijection',
    'causal',
  ),
  ref(
    'return-iff',
    'Scheduled returns and deterministic cycles',
    systems,
    'Theorem',
    '\\begin{gathered}\\exists t_j\\to\\infty\\ \\forall x,\\ P_{t_j}(x,\\{x\\})\\to1\\\\ \\iff P_n(x,\\cdot)=\\delta_{f^n(x)},\\quad\\forall x\\ \\exists m>0,\\ f^m(x)=x\\end{gathered}',
    'A single schedule works for every starting state. Convergence may be arbitrarily slower at some states. Random hitting times and returns to nearby points do not meet this definition.',
    'Split a return into one step and the remaining steps, in either order. If the first row has no unit atom, the probability of going back to the initial state in the remaining steps tends to zero from every intermediate state. Dominated convergence contradicts the assumed return probability. Point masses give a measurable map. Every orbit then has a period. Conversely factorial times eventually hit every fixed period.',
    0,
    undefined,
    'TwoSided.return_iff TwoSided.return_atom TwoSided.return_law TwoSided.loss TwoSided.atom TwoSided.measurable_choice',
    'causal',
  ),
  ref(
    'branching',
    'A stochastic counterexample',
    systems,
    'Theorem',
    'P_n(x,\\{y\\})=\\tfrac12\\qquad(n>0,\\ x,y\\in\\{0,1\\})',
    'The same axioms for composing time steps allow two histories to agree now and disagree one step later.',
    'At zero steps use the current state. At every positive time use the fair two-point law. Composing positive steps preserves that law. Exact return probability is always one half, so the scheduled return hypothesis fails.',
    0,
    undefined,
    'TwoSided.branching TwoSided.fair TwoSided.coin_prob',
    'causal',
  ),
  ref(
    'two-sided',
    'Recovery on measurable spaces',
    systems,
    'Theorem',
    '\\begin{gathered}\\forall\\varepsilon>0\\;\\exists Q:\\ PQ,QP\\text{ recover each state with }p\\ge1-\\varepsilon\\\\ \\iff P(x,\\cdot)=\\delta_{\\pi(x)},\\quad \\pi:S\\simeq_{\\rm meas} S\\end{gathered}',
    'Allow any probability kernel on a measurable space with measurable singletons. For each tolerance the same reverse kernel must work at every state in both orders.',
    'A large average forces a reverse atom above one half. The opposite round trip then forces a forward atom of mass at least 1−2ε. For small ε, unique majorities pair all states and give measurable maps in both directions. As ε shrinks, the same atom must have mass one. The inverse bijection provides the converse.',
    0,
    undefined,
    'TwoSided.equivalence TwoSided.rigidity TwoSided.permutation TwoSided.pair TwoSided.witness TwoSided.majority TwoSided.loss TwoSided.measurable_choice TwoSided.atom',
    'causal',
  ),
  ref(
    'recovery-iff',
    'Recoverability on finite spaces',
    systems,
    'Theorem',
    '\\begin{gathered}\\forall\\varepsilon>0\\;\\exists Q\\;\\forall x,\\ \\sum_y P_{xy}Q_{yx}\\ge 1-\\varepsilon\\\\\\iff\\exists!\\,\\pi\\in\\mathrm{Sym}(S)\\;\\forall x,\\ P_{x,\\pi(x)}=1\\end{gathered}',
    'On one finite state space, start with a stochastic matrix. Require a decoder for all starting states at each tolerance. Only the forward then reverse order is required.',
    'Each possible input needs a distinct output where the decoder gives it majority probability. Finiteness makes this pairing a permutation. Improved tolerances force mass one on the same permutation. Any two possible trajectories sharing a state at the same time coincide throughout.',
    0,
    undefined,
    'Recovery.recovery_iff Recovery.laplace_recovery Recovery.rigidity Recovery.perfect_inverse Recovery.high_mass Recovery.support_iff Recovery.recovered_path',
    'causal',
  ),
  ref(
    'recovery-bound',
    'The price of imperfect recovery',
    systems,
    'Theorem',
    '\\exists\\pi\\;\\forall x,\\quad P_{x,\\pi(x)}\\ge a=\\frac{1-2\\varepsilon}{1-\\varepsilon},\\quad p_{\\rm path}(n)\\ge a^n',
    'For a finite stochastic matrix, a common decoder with worst-case error ε below one half gives a lower bound on the probability of following a single permutation.',
    'At the output paired with another input, the decoder spends at least 1−ε probability on that other input. Bounding all such errors gives the one-step inequality. Multiplying along a path gives the n-step bound. A two-state example attains the one-step bound and allows branching for every positive tolerance below one half. At 1% error the path bound is (98/99)ⁿ.',
    0,
    undefined,
    'Recovery.recovery_bound Recovery.sharp_recovery Recovery.path_bound Recovery.one_percent Recovery.decoder_permutation Recovery.decoder_witness Recovery.wrong_decode Recovery.recovery_upper Recovery.entry_le Recovery.two_le Recovery.one_majority',
    'causal',
  ),
  ref(
    'infinite-branch',
    'A hidden bit defeats one-way recovery',
    systems,
    'Theorem',
    'y=2x+b,\\quad b\\in\\{0,1\\},\\qquad \\lfloor y/2\\rfloor=x',
    'On the natural numbers every output can identify its predecessor while two distinct successors are available from every input.',
    'Integer division removes the final bit. Quotient and remainder show that every output is reachable. This is a statement about the allowed transitions. The finite-state counting argument no longer applies.',
    0,
    undefined,
    'Recovery.infinite_counterexample',
    'causal',
  ),
  ref(
    'laplace-ambiguity',
    'Laplace’s rule with a hidden state',
    systems,
    'Theorem',
    '\\frac{\\mu([w1])}{\\mu([w])}=\\frac{s+1}{s+f+2}',
    'A reversible deterministic system with one hidden uniform real and an integer clock reproduces Laplace’s probabilities at every finite observation horizon. Here [w] denotes the event that the record starts with word w.',
    'The hidden seed selects nested intervals. The clock selects which bit is read. Every finite word has positive probability, with both next bits possible to the observer. A table of all finite word probabilities cannot distinguish this construction from the branching probability rule. This model uses unlimited precision.',
    0,
    undefined,
    'Histories.laplace_ambiguity Histories.laplace_conditional Histories.laplace_full Histories.no_separator Histories.reversible_realization Histories.clock_record',
    'causal',
  ),
  ref(
    'word-law',
    'A deterministic realization of binary laws',
    systems,
    'Theorem',
    '\\mu\\{r\\in[0,1):\\mathrm{record}_n(r)=w\\}=\\prod_{j<n}p(w_j\\mid w_{<j})',
    'Choose any binary probability rule depending on the complete observed history. A single uniform seed suffices to reproduce all finite record probabilities simultaneously.',
    'Split each half-open interval at the current probability fraction. Its selected child contains the seed. Induction identifies the set of seeds for each word with exactly that interval, whose length equals the product of the branch probabilities.',
    0,
    undefined,
    'Histories.realization Histories.same_law Histories.cylinder Histories.select_child Histories.nested Histories.width Histories.child_width Histories.child_bounds Histories.cut_bounds Histories.positive Histories.extend Histories.consistent',
    'causal',
  ),
  ref(
    'state-bound',
    'How many hidden states are needed?',
    systems,
    'Theorem',
    '|\\mathcal S|\\ge 2^n',
    'A finite deterministic system that can emit every binary record of length n needs at least 2ⁿ possible starting states.',
    'Distinct words require distinct starting states. An n-bit shift register attains the bound for coverage at one horizon. Matching a full branching law at all horizons would require arbitrarily many states.',
    0,
    undefined,
    'Histories.state_bound Histories.sharp_coverage Histories.shift_record Histories.all_records Histories.no_finite_realization',
    'causal',
  ),
  ref(
    'countable-limit',
    'Why countable hidden states fail',
    systems,
    'Theorem',
    '\\max_{|w|=n}\\mu([w])=\\frac{1}{n+1}',
    'Under Laplace’s rule, no deterministic realization using only countably many possible states and a uniform seed can match the law at all horizons.',
    'At each step the larger branch is at most (j+1)/(j+2) after j observations. The product telescopes. All successes attain the bound. The seeds selecting a particular hidden state lie inside a word event for every n, hence have measure zero. A countable union still has measure zero.',
    0,
    undefined,
    'Histories.no_countable_realization Histories.null_fiber Histories.word_bound Histories.sharp_word Histories.branch_bound Histories.count_bits Histories.record_length',
    'causal',
  ),
  ref(
    'no-revisits',
    'No hidden state repeats almost surely',
    systems,
    'Theorem',
    '\\mu\\{r:\\exists i<j,\\ F^i(x_r)=F^j(x_r)\\}=0',
    'In any deterministic realization of Laplace’s full law with a fixed readout and uniform seed, even a single repeated hidden state has probability zero. Repeated observed bits are allowed.',
    'Every specific infinite bit stream has probability zero. An eventually periodic stream is fixed by two integers and a finite prefix. Countably many such streams still have total probability zero. Repeating a hidden state forces just such a stream.',
    0,
    undefined,
    'Limits.no_revisits Limits.null_loops Limits.periodic_extension Limits.null_stream Limits.stream_record',
    'causal',
  ),
  ref(
    'reversible-laplace',
    'Reversibility without returns',
    systems,
    'Theorem',
    '\\mathrm{Realizes}(\\mathrm{Laplace})\\ \\land\\ \\mathrm{Approx}(P_1)\\ \\land\\ \\neg\\mathrm{Returns}(P)',
    'A reversible clock can match Laplace’s probabilities. Scheduled exact return with probability tending to one is incompatible with any such deterministic realization.',
    'The clock advances by one and can always be reversed. Its transition is a measurable bijection. Scheduled return would require every orbit to be a cycle, contradicting the zero probability of revisits. This separates the two hypotheses.',
    0,
    undefined,
    'Limits.reversible_laplace Limits.incompatible',
    'causal',
  ),
  ref(
    'curvature',
    'Can curvature certify a quantum state?',
    'Foundations & physics',
    'Theorem',
    'V(x)=\\frac{4}{1+x^2}-\\log(1+x^2),\\quad C=4\\iff\\psi_i(x)=\\frac{c_i}{1+x^2}',
    'Use units ℏ = m = 1 and a finite family of unnormalised one-dimensional Schrödinger channels with a common potential. At the tested instant, take C to be the limiting integral of x² times the summed density acceleration. Assume total mass one, regularity as in Solution, continuous density acceleration and vanishing total edge correction.',
    'The potential cancels the position-dependent part of a weighted virial identity. Half the curvature minus two is a sum of squared first-order residuals. Equality forces every channel to be a constant complex multiple of the target. This conditional statement does not assert existence of a propagator or a finite-noise certificate.',
    0,
    undefined,
    'Readout.readout_iff Readout.lower_bound Readout.calibrated_score Readout.calibration',
    'certification',
  ),
  ref(
    'window',
    'The missing boundary correction',
    'Foundations & physics',
    'Theorem',
    'D_{a,b}=\\int_a^b(\\tfrac12x^2\\rho_{tt}+(xV^\\prime+A^\\prime+A^2)\\rho)\\,dx+[B]_a^b',
    'For a positive reference profile R, choose A = R′/R. Compare a Schrödinger channel with this reference on a finite observation interval.',
    'Lean derives local continuity and momentum balance from the real and imaginary Schrödinger equations and regular mixed derivatives. The exact endpoint term B = x²jₜ/2 + xT + ρ′/4 − Aρ uses stress T = |ψ′|² − ρ″/4. The corrected value is the integral of |ψ′ − Aψ|². Dropping the endpoints can change the verdict.',
    0,
    undefined,
    'Virial.physical_window Virial.local_balance Virial.acceleration Virial.momentum Virial.continuity Virial.current_rate Virial.hamiltonian Virial.grad_mass Virial.grad_half Virial.continuous_cost Virial.window Virial.zero_cost',
    'hydro',
  ),
  ref(
    'profile-test',
    'A general profile test',
    'Foundations & physics',
    'Theorem',
    '\\lim_{L\\to\\infty}\\sum_i D_{-L,L}^{(i)}=0\\iff\\forall i,\\ \\psi_i=c_iR',
    'Choose a positive profile with differentiable logarithmic derivative. The potential may be arbitrary within the regularity assumptions. The score includes the measured or calculated edge correction.',
    'On nested windows every squared residual has a nondecreasing integral. A zero limit forces all these integrals to vanish. Continuity gives pointwise equality. The ratio to the positive reference then has zero derivative and is constant.',
    0,
    undefined,
    'Readout.certify Readout.follows_iff Readout.proportional Readout.score_eq',
    'transform',
  ),
  ref(
    'instability',
    'Exact agreement and finite precision',
    'Foundations & physics',
    'Theorem',
    'f_L(x)=\\frac{x}{(1+x^2/L^2)^2},\\qquad\\frac{\\int_{-B}^B|f_L^\\prime-Af_L|^2}{\\int_{-B}^B|f_L|^2}\\le\\frac{99}{L^2}',
    'For every B ≥ L > 0 the packet is orthogonal to the even target 1/(1+x²) on the symmetric interval. Its normalized residual can be arbitrarily small.',
    'The packet is odd. A rational auxiliary derivative bounds the integral from above with a nonpositive endpoint term. The estimate is uniform in the window once B ≥ L. No positive tolerance on this normalized residual alone guarantees nonzero overlap. These are trial functions for the quadratic form.',
    0,
    undefined,
    'Instability.arbitrarily_small Instability.ratio Instability.orthogonal Instability.point_bound Instability.auxiliary Instability.derivative Instability.dy Instability.positive',
    'certification',
  ),
  ref(
    'channel-bound',
    'Deriving a velocity bound',
    'Foundations & physics',
    'Theorem',
    '\\sum_i \\rho_i |v_i|^2 \\le \\sum_i |\\nabla\\psi_i|^2',
    'Assume a finite resolution into orthogonal channels, each with guidance velocity jᵢ/ρᵢ off its nodes. Use all spatial directions, in any finite dimension.',
    'For each direction, the squared current plus the squared half-gradient of density equals density times the squared wave derivative. Summing gives the bound. The energy on the right belongs to the complete resolution. The mean current alone cannot give such a bound for arbitrary velocities.',
    0,
    undefined,
    'Channels.bound Channels.channel_bound Channels.directional Channels.mean_alone',
    'tensor',
  ),
  ref(
    'free-ring',
    'Can the same density hide motion?',
    'Foundations & physics',
    'Theorem',
    '\\psi_{\\pm}=\\frac{e^{i(\\pm x-t/2)}}{\\sqrt{4\\pi}},\\quad \\psi_0=\\frac{1}{\\sqrt{2\\pi}}',
    'A unit-mass free particle on a ring of length 2π. Compare two incoherent channels of opposite momentum with a single stationary reference.',
    'Both preparations have the same uniform density and zero current at every time. The channels have speeds +1 and −1 while the reference gradient vanishes. Their mean squared speed is one, exceeding the scalar cap of zero. The resolved kinetic bound still holds. A kinetic energy measurement distinguishes the preparations.',
    0,
    undefined,
    'Channels.ring_counterexample Channels.ring_period Channels.free_violation Channels.mode_free Channels.mode_space Channels.mode_data',
    'tensor',
  ),
  ref(
    'channel-gap',
    'How much velocity spread can remain?',
    'Foundations & physics',
    'Theorem',
    '\\sum_i\\rho_i|v_i-v|^2\\le\\sum_i|\\nabla\\psi_i|^2-|\\nabla\\psi|^2',
    'Compare finite channels with a nonzero scalar reference having the same density, density gradient and current at the point.',
    'Subtract the reference complex logarithmic derivative from each channel derivative. The sum of squared remainders equals the kinetic difference. Opposite phase slopes attain the bound. With no extra energy all positive-density channel velocities coincide with guidance, even away from a density peak. The scalar cap holds exactly when the weighted velocity spread is at most the squared density gradient divided by four times the density.',
    0,
    undefined,
    'Channels.spread Channels.rigidity Channels.gap Channels.expansion Channels.residual Channels.sharp Channels.scalar_cap_iff',
    'tensor',
  ),
  ref(
    'directional-cap',
    'Single-channel kinetic inequality',
    'Foundations & physics',
    'Theorem',
    '\\rho\\,(j/\\rho)^2\\le|\\partial_x\\psi|^2',
    'In one spatial direction the guidance velocity is fixed by the physical current and density. The formula includes the convention of zero contribution at nodes.',
    'Resolve the wave derivative along the two perpendicular component directions given by the complex amplitude and its quarter turn. The discarded square is nonnegative. An arbitrary hidden velocity need not obey the same relation.',
    0,
    undefined,
    'Virial.cap',
    'tensor',
  ),
  ref(
    'pilot',
    'When does the wave fix the path?',
    'Foundations & physics',
    'Theorem',
    '\\begin{gathered} R=x^2+y^2>0,\\qquad \\rho=R e^{-R}\\\\ \\text{Every fitting pair agrees}\\iff R=1 \\end{gathered}',
    'In this two-particle model, suppose there is an open gap in the sampling times and a sample at time zero. Under the proposed speed bound, the observations and mean current force a unique path exactly at maximum configuration density.',
    'Consider two equally weighted angular motions with continuous speeds. Both must match the guided position and velocity at every sample. Their mean angular speed is 1/R. Require mean squared linear speed at most |∇ψ|²/ρ. The excess available is (R−1)²/R. At the peak it vanishes and each path follows guidance. Away from the peak a differentiable deviation can fit within any positive allowance. The speed bound is a hypothesis. Standard Bohmian mechanics imposes individual guidance everywhere off the node.',
    0,
    undefined,
    'Kinetic.peak_iff Kinetic.shell_test Kinetic.recover Kinetic.binding Kinetic.density_peak',
    'kinetic',
  ),
  ref(
    'pilot-wave',
    'A nonseparable oscillator state',
    'Foundations & physics',
    'Theorem',
    '\\psi=(x+iy)e^{-(x^2+y^2)/2}e^{-2it}',
    'Take two distinguishable one-dimensional oscillators, each with unit mass and frequency. Use ℏ = 1 and omit a common normalization factor. Lean verifies both real equations of the time-dependent Schrödinger equation.',
    'The Gaussian and its first excitation are eigenfunctions. The two products have equal total energy 2 and differ by which coordinate is excited. Their superposition cannot factor into separate single-particle amplitudes. A nonzero minor at four configurations witnesses this. Squaring gives a stationary density.',
    0,
    undefined,
    'Vortex.schrodinger Vortex.entangled Vortex.energy Vortex.density Vortex.second Vortex.ground Vortex.first Vortex.dg Vortex.de',
    'bohm',
  ),
  ref(
    'pilot-current',
    'Nonlocal Bohmian guidance',
    'Foundations & physics',
    'Theorem',
    'v=\\frac{j}{\\rho}=\\frac{(-y,x)}{x^2+y^2}',
    'In the oscillator state, a particle’s velocity depends on the joint configuration. The fixed wave alone leaves the configuration unspecified.',
    'At x = 0, changing y from 1 to −1 reverses the first velocity. No function of x alone gives that velocity everywhere for this wave at a fixed time. The dependence is in configuration space. It provides no signalling protocol. At the origin the density vanishes, so the velocity ratio is outside the model’s domain.',
    0,
    undefined,
    'Vortex.nonlocality Vortex.guidance Vortex.flux Vortex.phase Vortex.nonnode',
    'bohm',
  ),
  ref(
    'pilot-orbit',
    'A unique past and future',
    'Foundations & physics',
    'Theorem',
    'q(t)=\\operatorname{Rot}_{(t-s)/R}q(s),\\qquad R=\\|q(s)\\|^2>0',
    'Given this wave, one complete nonzero position and the individual guidance law, exactly one path exists for all real times.',
    'The velocity is perpendicular to the position, so the squared radius is constant. Both candidate paths then solve the same rotation equation. The squared distance between them is constant and vanishes at the common time. An explicit rotation gives existence. The node is excluded by the positive-density requirement.',
    0,
    undefined,
    'Pilot.unique Pilot.orbit_guided Pilot.guided_spin Pilot.spin_unique Pilot.spin_radius Pilot.spin_rotation Pilot.rotation Pilot.node',
    'existence',
  ),
  ref(
    'pilot-gap',
    'Motion between exact samples',
    'Foundations & physics',
    'Theorem',
    '\\phi(t)=\\frac{2|R-1|}{R}\\max(0,\\tfrac14-(t-\\tfrac12)^2)^2',
    'The display compares the guided phase t/R with t/R ± φ(t). Both paths coincide with the guided one at every real time outside the interval (0,1).',
    'The phase and its first derivative vanish at the boundaries. Both speeds obey the mean and excess conditions. For displayed starting radii from 0.5 through 1.6 other than 1, the paths differ at t = 0.5. Their labels would be extra information if supplied at the start. The two alternatives solve a weaker model than individual guidance.',
    0,
    undefined,
    'Kinetic.demo Kinetic.demo_split',
    'alternatives',
  ),
  ref(
    'pilot-budget',
    'A proposed kinetic bound',
    'Foundations & physics',
    'Theorem',
    '\\frac{|\\nabla\\psi|^2}{\\rho}-|v_B|^2=\\frac{(R-1)^2}{R}',
    'Test the additional pointwise condition that mean squared trajectory speed at a configuration cannot exceed the positive gradient expression |∇ψ|²/ρ. This choice needs independent physical justification.',
    'Differentiating both wave components gives a squared gradient of [1+(R−1)²]e⁻ᴿ. The Bohmian squared speed is 1/R. Subtracting leaves a nonnegative allowance. Only on the unit circle does it vanish. The theorem concerns a proposed local expression, distinct from the expectation of the total energy.',
    0,
    undefined,
    'Kinetic.gap Kinetic.gradient_value Kinetic.guided_speed Kinetic.budget_iff Kinetic.nonnegative Kinetic.invariant',
    'kinetic',
  ),
  ref(
    'pilot-inverse',
    'How dense must observations be?',
    'Foundations & physics',
    'Theorem',
    '\\text{Path uniqueness}\\iff\\overline D=\\mathbb{R}\\ \\lor\\ \\delta=0',
    'Fix a positive squared radius R. Sample both position and velocity at times D including zero, and bound excess mean squared speed by δ ≥ 0. Compare two equally weighted branches with continuous angular speeds averaging 1/R.',
    'Dense position samples fix continuous paths. Zero allowance forces the two angular speeds to agree at every instant. In every other case an arbitrarily small phase pulse inside a missing interval moves the two paths apart. Their distance squared is 4R sin²φ. This is an exact-data result with no guarantee of stability under noisy measurements.',
    0,
    undefined,
    'Pilot.identifiability Pilot.indistinguishable Pilot.zero_slack Pilot.split_distance Pilot.branch_spin',
    'alternatives',
  ),
  ref(
    'pilot-mean',
    'Current and individual motion',
    'Foundations & physics',
    'Theorem',
    '\\tfrac12\\rho(v_++v_-)=j,\\qquad \\Delta=R\\,b^2',
    'Add and subtract the same angular speed b at a fixed point. The equal-weight fields preserve the mean current pointwise. This comparison concerns the fields at a common configuration.',
    'A rotation preserves the density at each point. Uniform angular averages of continuous periodic observables on a fixed ring are unchanged by an angular shift. The excess mean squared speed is exactly Rb². The general two-vector identity shows that a specified mean and zero excess force both velocities to equal the mean.',
    0,
    undefined,
    'Pilot.mean_current Pilot.excess Pilot.collapse Pilot.rho_rotation Pilot.average',
    'alternatives',
  ),
  ref(
    'pilot-pulse',
    'A differentiable hidden deviation',
    'Foundations & physics',
    'Theorem',
    "\\forall\\varepsilon>0,\\ \\exists\\phi\\ne0:\\ \\phi|_D=\\phi'|_D=0,\\quad |\\phi'|<\\varepsilon",
    'For every non-dense set D of real times, exact values and exact first derivatives can leave a differentiable function undetermined.',
    'Place the square of a clipped quadratic in a missing interval. Its derivative vanishes at each endpoint. Rescale it to stay below any positive derivative tolerance. Conversely, equality on a dense set extends by continuity.',
    0,
    undefined,
    'Sampling.invisible Sampling.reconstruction Sampling.speed_bound Sampling.pulse_deriv Sampling.ramp_deriv',
    'alternatives',
  ),
  ref(
    'pilot-logic',
    'What counts as a complete state?',
    'Foundations & physics',
    'Theorem',
    'S(u)=S(v)\\Longrightarrow u=v',
    'Let u and v range over admissible histories. A state description fixes history exactly when it settles every proposition about those histories. Existence must be checked separately.',
    'If a family of questions distinguishes every distinct pair, settling all its answers suffices. Conversely a unique history settles each answer. Including the entire history in the state trivially guarantees uniqueness. That move explains no physical mechanism. A physical theory must specify what belongs in the state and which histories are possible.',
    0,
    undefined,
    'Foundations.all_propositions Foundations.reverse_logic Foundations.history_label',
    'causal',
  ),
  ref(
    'pilot-rays',
    'Quantum propositions and hidden states',
    'Foundations & physics',
    'Theorem',
    'P\\wedge(Q\\vee R)\\ne(P\\wedge Q)\\vee(P\\wedge R)',
    'Use the lattice of complex subspaces in two dimensions. A proposition holds with certainty when the state vector belongs to its subspace.',
    'The diagonal line and the two coordinate axes witness failure of distributivity. All subspace membership answers identify the span of a nonzero vector. If different histories share the same ray, these answers cannot distinguish them. This concerns certainty questions in a two-dimensional example.',
    0,
    undefined,
    'Foundations.nondistributive Foundations.ray_iff Foundations.quantum_tests',
    'logic',
  ),
  ref(
    'pilot-worlds',
    'Two laws with opposite verdicts',
    'Foundations & physics',
    'Theorem',
    '\\text{Fixed for all fitting pairs}\\iff \\overline D=\\mathbb R\\ \\lor\\ \\delta=0',
    'For the oscillator, take the present description to be the fixed wave and the joint position at zero. Compare a single guided history with a pair of histories allowed by the weaker mean-current constraint.',
    'With a sampling gap and positive allowance, both alternatives match the prescribed data and share all wave-only predicates. A proposition about history still separates them. The comparison shows a limit of inference from those premises. It does not show that actual particles branch or that the two laws agree on every possible experiment.',
    0,
    undefined,
    'Foundations.opposite_verdicts Foundations.baseline Foundations.reverse_verdict Foundations.missing_interval',
    'causal',
  ),
  ref(
    'bell',
    'Can local hidden states explain the data?',
    'Physics',
    'Theorem',
    'S=E_{00}+E_{01}+E_{10}-E_{11}\\le 2,\\qquad S_{\\Phi^+}=\\frac{14}{5}',
    'For the four settings below, no deterministic response functions A(i,λ) and B(j,λ) reproduce the ideal quantum correlations with a single probability distribution for λ independent of both settings.',
    'For each fixed hidden state the four binary responses give a score of ±2. Integrating gives the bound for arbitrary probability spaces with integrable products. The Born calculation gives 2.8. This excludes the stated local explanation. More general deterministic models remain possible. The simulator uses theoretical values, separate from experimental observations.',
    0,
    undefined,
    'Bell.no_local_model Bell.chsh Bell.local_bound Bell.quantum_score Bell.noise_limit',
    'experiment',
  ),
  ref(
    'bell-state',
    'Two-qubit measurement probabilities',
    'Physics',
    'Theorem',
    'P(a,b\\mid i,j)=\\frac{1+(-1)^{a+b}\\,\\mathbf u_i\\cdot\\mathbf v_j}{4}',
    'Prepare the Bell state (|00⟩ + |11⟩)/√2. Alice measures Z or X. Bob measures (3Z + 4X)/5 or (3Z − 4X)/5. These real axes are in the Z–X plane.',
    'Use projectors (I ± M)/2. Lean checks idempotence and completeness, then compares the squared norm of each projected state with the expanded Born formula. All outcomes have positive probability. Both one-party marginals are uniform, independent of the other setting. State preparation and the Born rule are inputs.',
    0,
    undefined,
    'Bell.projection_check Bell.born_formula Bell.normalized Bell.idempotent Bell.complete Bell.quantum_score',
    'quantum',
  ),
  ref(
    'bell-simulation',
    'What changes with a remote setting?',
    'Physics',
    'Theorem',
    'P(a,b\\mid i,j)=\\#\\{r<20:\\ g(i,j,r)=(a,b)\\}/20',
    'A deterministic joint simulator reproduces all 16 quantum probabilities by enumerating 20 equally likely seeds. It gives Bob access to Alice’s setting.',
    'Split the seeds into two equal groups for Alice. Within each group use the first 8, 9 or 1 seeds for agreement, depending on the pair of settings. Lean checks every count and a seed where changing Alice’s setting changes Bob’s output. This is a mathematical simulator, with no proposed mechanism for distant communication.',
    0,
    undefined,
    'Bell.exact_table Bell.remote_setting Bell.normalized',
    'bellTheory',
  ),
  ref(
    'trial-stats',
    'Bell trials with memory',
    'Physics',
    'Theorem',
    '0.039077 < \\max_{\\pi} P_\\pi(W\\ge196) < 0.039078',
    'Hensen and colleagues reported 196 wins in 245 trials (Figure 4). Here every new setting pair is uniform and independent of the devices and their history. Each detector sees its own current setting. Between trials the detectors can share all previous settings.',
    'At most three of four setting pairs can win per trial under a local deterministic plan. Count strings with at most 49 losses by induction on the remaining trials. Always reporting zero on each side attains the bound. Lean checks the integer tail sum against both endpoints. The published analysis also accounts for imperfect settings. This tail probability is conditional on the model. It gives no probability that determinism is true.',
    0,
    undefined,
    'Trials.hensen Trials.tail_interval Trials.adaptive Trials.attainable Trials.three Trials.recurrence Trials.pascal Trials.fast_eq',
    'experiment',
  ),
  ref(
    'bell-noise',
    'How much noise restores a local model?',
    'Physics',
    'Theorem',
    'P_v=v P_{\\Phi^+}+(1-v)/4,\\qquad S_v=14v/5',
    'Mix the specified Bell measurements with uniform output noise. Above visibility 5/7 a local deterministic model with independent settings is impossible. At 5/7 an explicit local model works.',
    'The score scales with visibility. At the boundary use 28 equally likely hidden states. Each side needs just its local setting and the hidden index. Lean counts every outcome pair. This threshold concerns these four settings and this particular noise model.',
    0,
    undefined,
    'Bell.noise_limit Bell.boundary',
    'quantum',
  ),
  ref(
    'argon',
    'Argon pair dynamics',
    'Physics',
    'Theorem',
    "U(r)=4(r^{-12}-r^{-6}),\\quad F(r)=-U'(r)=24(2-r^6)/r^{13}",
    'Model two argon atoms with a Lennard–Jones interaction, positive separation and one radial coordinate. Use reduced units with unit reduced mass and zero angular momentum.',
    'Differentiation gives the force. Completing a square gives the minimum −1 at r⁶ = 2. At rest there, the pair remains fixed. A half kick, drift and half kick form a reversible velocity Verlet update in exact arithmetic. This idealized discrete model omits many-body effects and cannot establish microscopic determinism.',
    0,
    undefined,
    'Gas.gradient Gas.well Gas.stationary Gas.replay Gas.reversible Gas.undo_kick Gas.undo_drift',
    'argon',
  ),
  ref(
    'hidden-speed',
    'When position and energy are insufficient',
    'Physics',
    'Theorem',
    'r=1,\\quad v=\\pm1,\\quad h=1/12\\quad\\Longrightarrow\\quad r_+=7/6,\\ r_-=1',
    'In the same argon pair model two states have identical separation and energy. Their radial velocities have opposite signs.',
    'At separation one the force is 24, so the first half kick adds one to the velocity. The two drift velocities are two and zero. If the velocity is hidden the next separation is ambiguous. This is an example of uncertainty from missing information.',
    0,
    undefined,
    'Gas.opposite_motion Gas.unseen_velocity',
    'argon',
  ),
  ref(
    'radon',
    'Radon and the hidden decay time',
    'Physics',
    'Theorem',
    'P(T>n)=2^{-n}=\\mu\\{u\\in[0,1):u<2^{-n}\\}',
    'Count time in half-lives of radon-222, approximately 3.8 days each. A radioactive noble gas illustrates the difference between chemical reactivity and nuclear stability.',
    'Assume a survival factor of one half per interval. A different construction draws a uniform number once and keeps the atom alive while the number is below a shrinking threshold. Lean verifies identical survival probabilities at all integer times and identical conditional survival. This gives no evidence that real atoms carry a hidden countdown.',
    0,
    undefined,
    'Gas.half_life_equivalence Gas.survival_ratio Gas.threshold_mass Gas.irreversible_decay',
    'radon',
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
