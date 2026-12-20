# When does one expected mistake give a 1/e chance of complete success?

[Explore forecasts](http://127.0.0.1:3210/?reference=laplace-horizon) · [Explore the curve](http://127.0.0.1:3210/?reference=e-threshold) · [Lean statements](../Project/LeanMath/Horizon.lean)

**The answer depends on how errors occur together.** Consider 100 predictions, each with a 99% chance of being correct. Before seeing any outcomes, the expected number of errors is exactly one. The probability of a perfect forecast depends on the joint law.

| Model | Probability all 100 are correct | Approximation |
| --- | --- | ---: |
| Independent outcomes | $(99/100)^{100}$ | 36.6032% |
| One unknown rate, uniform prior, 98 successes and no failures | $99/199$ | 49.7487% |
| Exactly one mistake at a uniformly chosen position | $0$ | 0% |
| All 100 mistakes occur together with probability $1/100$ | $99/100$ | 99% |

The last two rows attain the entire range allowed by the marginals. Indeed, the chance of at least one mistake is at least the chance of an error at position one and at most the sum of the marginal probabilities. Mixtures interpolate without changing any marginal. The first two rows are verified exactly in `Horizon.hundred`. The last two are elementary comparison models.

This note distinguishes four questions. Is a single bit known? Is a whole forecast correct? Is a stopping decision optimal? Does complete state determine a unique future? The same number can occur in answers to different questions. No claim of historical priority is made.

## 1. Which information curve?

Fix a cost scale $s>0$ and let $x=I/s\ge 0$. Cost could count observations or computation. The law connecting cost to evidence must be specified separately. Extra computation on an unchanged observation cannot distinguish two states that give the algorithm identical inputs.

A bounded logarithmic model for the probability of **resolving** a question is

$$
R(x)=1-\frac{1}{1+\log(1+x)},\qquad
R'(x)=\frac{1}{(1+x)(1+\log(1+x))^2}.
$$

The derivative is positive and strictly decreasing. The function tends to one, stays strictly below one at every finite cost, and satisfies

$$
R(x)\ge 1-\varepsilon\quad\Longleftrightarrow\quad
I\ge s\big(\exp(1/\varepsilon-1)-1\big),\quad 0<\varepsilon<1.
$$

For a fair binary question, guessing when unresolved changes success to $(1+R)/2$. In particular, reaching 99% *resolution* costs $s(e^{99}-1)$, while reaching 99% *correctness* with guessing costs $s(e^{49}-1)$. These large values are consequences of the chosen slow law.

A literal tangent contact is also possible. With $[z]_+=\max(z,0)$, define

$$
T_b(x)=1-\left(\frac{[b-\log(1+x)]_+}{b}\right)^2,\qquad b>0.
$$

At the first contact $x_\star=e^b-1$ the left and right derivatives are zero. The second derivative changes from a left limit of $-2/(b^2e^{2b})$ to zero. Choosing $b=\log(1+I_\star/s)$ places contact at **any** positive budget. The value at contact is one. The constant $e$ is a base of logarithms, and cannot itself be a probability. Even the numerical appearance of $e$ in the budget depends on the scale.

[Certainty.lean](../Project/LeanMath/Certainty.lean) proves the range, inverse, diminishing derivative and limit of `slow` and the first contact, range and horizontal tangent of `contact`. The one-sided second derivative above follows by ordinary differentiation.

## 2. A genuine transition on a specified axis

Require all $n\ge2$ independent fair binary decisions to be correct. Use the same budget **per decision**. An unresolved answer is guessed independently. The error probability and expected count are

$$
q(x)=\frac{1}{2(1+\log(1+x))},\qquad \lambda=nq(x).
$$

Define the critical budget by $\lambda=1$. It is $I_\star=s(\exp(n/2-1)-1)$. For $n=2$ this occurs at the boundary $I=0$. For $n>2$ it is an interior point. On the centered information axis $c=-\log\lambda$ the full success curve is

$$
F_n(c)=(1-e^{-c}/n)^n,\quad
c\ge\log(2/n),\quad
I(c)=s\left(\exp\left(\tfrac n2 e^c-1\right)-1\right).
$$

Put $u=e^{-c}$. Differentiation gives

$$
F_n'(c)=u(1-u/n)^{n-1},\qquad
F_n''(c)=u(u-1)(1-u/n)^{n-2}.
$$

The slope peaks at $c=0$. There is no kink at finite $n$. The finite probability and slope straddle $1/e$ for $n>1$,

$$
F_n(0)=(1-1/n)^n < e^{-1} < (1-1/n)^{n-1}= F_n'(0).
$$

The left inequality follows from $1-y<e^{-y}$ for $y>0$. The right follows by applying $1+y<e^y$ at $y=1/(n-1)$ and taking reciprocals. For fixed $c$, the finite error estimate in `Certainty.binomial_error` gives, whenever $0<u<n$,

$$
0<e^{-u}-F_n(c)\le u^2/n.
$$

Thus $G(c)=\exp(-e^{-c})$ is the limiting distribution function and $G(0)=G'(0)=1/e$. The equality of value and slope belongs to this coordinate. In the original budget, $c'(x)>0$ and $c''(x)<0$. At the centered inflection the chain rule gives $d^2F_n/dx^2=F_n'(0)c''(x)<0$. Calling $I_\star$ the steepest point on the raw budget axis would be incorrect.

A sharp large-system distinction follows more generally. If $\lambda_n\to0$, the union bound makes perfect success tend to one. For independent errors, $\lambda_n\to\infty$ forces it to zero by the product bound. In the intermediate regime the distribution of risk matters.

## 3. A converse and a curvature test for unequal errors

Let $p_i\in[0,1]$ be independent error probabilities, $P=\prod_i(1-p_i)$, $L=\sum_i p_i$, and $m=\max_i p_i$ in a nonempty finite family. The elementary estimate

$$
x^2/4\le e^{-x}-(1-x)\le x^2,\qquad 0\le x\le1,
$$

follows by squaring $e^{-x/2}\ge1-x/2$ and using $e^{-x}\le1/(1+x)$. Replace factors in the product one at a time. Every multiplier lies in $[0,1]$, giving the upper bound below. For the lower bound replace all except a largest factor by exponentials and keep that factor's deficit.

$$
e^{-L}m^2/4 \le e^{-L}-P\le\sum_i p_i^2\le mL.
$$

Consequently, at $L=1$, $P\to 1/e$ **if and only if** $m\to0$. This is a statement about exact recovery under independence. [Le Cam's 1960 theorem](https://msp.org/pjm/1960/10-4/pjm-v10-n4-p11-s.pdf) treats approximation of the entire count distribution. The direct two-sided estimate above only needs the zero-count probability. See `defect` and `diffuse_iff`.

### An inflection can shift or disappear

Take $p_i=w_i e^{-c}\in(0,1)$, $r_i=p_i/(1-p_i)$ and $A=\sum_i r_i$. Then $P'=PA$, also the probability of exactly one error. A second differentiation yields

$$
\frac{P''}{P}=A^2-\sum_i\frac{p_i}{(1-p_i)^2}
=(L-1)A^2-\sum_i p_i\left(\frac1{1-p_i}-A\right)^2.
$$

At $L=1$ the sum on the right is a weighted variance. It vanishes exactly when all active error probabilities are equal. At probabilities $1/4,3/4$ the success probability is $3/16$ and the second derivative is $-1/4$.

For two risks $a e^{-c}, b e^{-c}$ with $a\ge b>0$, the open probability domain is $e^{-c}<1/a$. The only possible root is $e^{-c}=(a+b)/(4ab)$. It lies inside the domain exactly when $a<3b$. At that inflection the expected count is

$$
L_\star=1+\frac{(a-b)^2}{4ab}.
$$

At ratio three the root reaches the excluded boundary. Above three the curve is strictly concave throughout the domain. [Vary the ratio](http://127.0.0.1:3210/?reference=three-to-one) or inspect `curvature`, `flat_iff`, `pair_phase` and `pair_peak`.


## 4. Laplace prediction with exactly one expected mistake

Let $h$ be an ordered binary history with $s$ successes and $f$ failures. In this section $s$ counts successes. Start with a uniform prior for a shared unknown Bernoulli rate. Set $a=s+1$, $b=f+1$ and $T=a+b$. Laplace's rule gives the next success probability $a/T$. The [beta-binomial predictive model](https://cran.wustl.edu/web/packages/vibass/vignettes/p1.html) and [Pólya's urn](https://www.randomservices.org/random/urn/Polya.html) give two descriptions of this same future law. The Lean proof uses the sequential rule directly.

Fix a forecast length $m\ge2$. Calibrate the history by $T=bm$, so $s=b(m-1)-1$ and $f=b-1$ for integer $b\ge1$. All future positions, assessed **before opening the block**, have marginal failure probability $1/m$. To see this without assuming independence, average the updated failure probability over the next bit,

$$
\frac aT\frac b{T+1}+\frac bT\frac{b+1}{T+1}=\frac bT.
$$

Iteration proves the claim for every position. Linearity of expectation gives one failure in expectation. On the branch where all predictions have succeeded, the next conditional failure probability after $j$ successes is instead $b/(bm+j)$.

### The optimal whole forecast

The most probable word is an all-success word, with ties possible. At position $j+1$ either outcome along any prefix has conditional probability at most $(a+j)/(T+j)$ because $a\ge b$. Multiplying the bounds gives

$$
S_{b,m}=\max_{w\in\{0,1\}^m}\Pr(w\mid h)
=\prod_{j=0}^{m-1}\left(1-\frac b{bm+j}\right).
$$

For $b=1$ this telescopes to $(m-1)/(2m-1)$, with limit $1/2$. For fixed positive integer $b$, put $a=b(m-1)$ and cancel common factors in the rising factorials,

$$
S_{b,m}=\frac{(a)^{\overline m}}{(a+b)^{\overline m}}
=\prod_{j=0}^{b-1}\frac{a+j}{a+m+j}
\longrightarrow\left(\frac b{b+1}\right)^b.
$$

Here $(x)^{\overline m}=x(x+1)\cdots(x+m-1)$. The right side has only $b$ factors, so the limit is elementary. [Horizon.lean](../Project/LeanMath/Horizon.lean) checks `every_position`, `one_expected`, `most_likely`, `swap` and `fixed_shape`.

| Failures already seen | Successes already seen | All 100 correct | Limit with $b$ fixed |
| ---: | ---: | ---: | ---: |
| 0 | 98 | 0.497487 | 0.500000 |
| 1 | 197 | 0.442212 | 0.444444 |
| 9 | 989 | 0.383607 | 0.385543 |
| 99 | 9,899 | 0.367855 | 0.369711 |
| Independent, calibrated separately | — | 0.366032 | 0.367879 |

Each row uses the same marginal probability 0.99 for every future position. The limit column changes the history together with the forecast horizon. These histories are prescribed separately. Typical data need not follow those counts.

### A necessary and sufficient condition, without swapping limits

Consider any sequence of calibrated histories with $m\to\infty$. Then

$$
\boxed{S_{b,m}\to e^{-1}\quad\Longleftrightarrow\quad b\to\infty
\quad\Longleftrightarrow\quad A_{b,m}\to0.}
$$

Here $A_{b,m}$ is the sum of the covariances of all **ordered** distinct pairs of failure indicators. The middle condition means that the number of observed failures grows without bound even while the observed failure fraction tends to zero.

**Proof of the first equivalence.** Write $q_j=b/(bm+j)$, $L=\sum_{j=0}^{m-1}q_j$ and $D=1-L$. Summation along the all-success branch gives

$$
D=\sum_{j=0}^{m-1}\frac{j}{m(bm+j)},\qquad
\frac{1}{4(b+1)}\le\frac{m-1}{2m(b+1)}\le D\le\frac{1}{2b}.
$$

These $q_j$ are conditional risks. The product estimate in Section 3 applies algebraically to their product without assuming the future outcomes independent. Since $q_j\le1/m$, the sum of their squares is at most $1/m$. Also $e^{-1}D\le e^{-L}-e^{-1}\le D$ by the exponential tangent inequality at the two endpoints. Hence

$$
\frac{e^{-1}}{4(b+1)}-\frac1m
\ \le\ S_{b,m}-e^{-1}\ \le\ \frac1{2b}.
$$

The upper and lower bounds squeeze the difference to zero if $b\to\infty$. Conversely, any bounded subsequence of $b$ leaves a strictly positive asymptotic gap along that subsequence. This handles simultaneous variation of $b$ and $m$, which a fixed-$b$ calculation alone would not justify.

**Proof of the second equivalence.** The joint probability of two failures is $(b/T)((b+1)/(T+1))$. The law is exchangeable because the product of successive prediction factors depends only on the counts. For two distinct indicators $X_i,X_j$,

$$
\operatorname{Corr}(X_i,X_j)=\frac{1}{bm+1},\qquad
A_{b,m}=m(m-1)\operatorname{Cov}(X_1,X_2)
=\frac{(m-1)^2}{m(bm+1)}.
$$

This lies between $1/(4(b+1))$ and $1/b$. In particular each pairwise correlation vanishes even for $b=1$, yet the sum approaches one in that case. The variance of the number of failures is $1-1/m+A_{b,m}$. A variance tending to one is therefore another equivalent diagnostic **within this calibrated family**. It is insufficient for general count distributions. For example, a count equal to zero or two with equal chances has mean and variance one and zero-count probability one half.

Lean verifies `band`, `recovery_iff`, `pair_formula`, `pair_bounds` and `pair_iff`. The code defines pair excess by multiplying the first-pair covariance by the ordered pair count. Exchangeability, the variance interpretation and the comparison count distribution are explained here.

## 5. What this says about Laplacean determinism

Laplace's probability rule predicts observations. Laplacean determinism concerns uniqueness of evolution given the complete state. A direct construction shows why predictive accuracy cannot settle the latter.

Take a seed $r$ uniform on $[0,1)$ and an integer clock $t$. Use the same invertible evolution $T(r,t)=(r,t+1)$ in both experiments. To read a bit, successively subdivide the seed interval according to the chosen rule's conditional probabilities. A seed picks a unique child at every split by the half-open interval convention. The interval length of each word equals its probability. Reversibility concerns the full state, which retains the seed.

For the mass $M_q(h)$ of seeds yielding prefix $h$ under readout $q$, the formal result is

$$
\frac{M_q(hw)}{M_q(h)}=\Pr_q(w\mid h).
$$

The construction works for the independent rule and Laplace's rule. Their different readouts yield different observable laws even with identical clock dynamics. Conversely, the entire table of finite word probabilities for either model is reproduced by its deterministic realization. A test of that table cannot separate a probabilistic reading of the rule from its deterministic seed realization. This is an identifiability result. It does not say that the two different probability tables are equal.

Two consequences matter.

* **Fixed evidence.** Every finite Laplace history leaves both next bits possible. With the history held fixed, every specified continuation of length $k$ has conditional probability at most $(|h|+1)/(|h|+k+1)$, tending to zero. The bound holds even when the chosen word changes with $k$.
* **Growing evidence.** At one expected error, predictability of each position tends to one. The best probability of recovering the entire word can tend to $1/2$ or $1/e$ on the *same reversible dynamics*. Neither value diagnoses determinism. A uniform real seed can encode unbounded information. This construction supplies no finite-memory algorithm for predicting an unknown seed.

See [Histories.lean](../Project/LeanMath/Histories.lean) for `reversible_realization`, `word_bound` and `no_separator`, and [Horizon.lean](../Project/LeanMath/Horizon.lean) for `conditional`, `independent_clock`, `deterministic_iff`, `still_open`, `fixed_history` and `contrast`.

### How much information actually resolves the ambiguity?

For a finite list of possible histories $X$ and a deterministic observation $O$, an encoder that knows the actual history can identify it by sending a fixed-width binary word to a decoder that also knows $O(x)$. The least number of bits is

$$
k_{\min}=\left\lceil\log_2\max_y |O^{-1}(y)|\right\rceil.
$$

Labels must be distinct within each observation class. Conversely, reuse a labeling separately in each class. Within a uniform class of size $M$, the sharp success rate with $k$ bits is $\min(1,2^k/M)$. This is a zero-error counting problem in the spirit of [Hartley's measure of information](https://doi.org/10.1002/j.1538-7305.1928.tb01236.x). It does not establish the availability of such a measurement or its physical cost.

As an application, take the existing circular histories $\theta(t)=\phi+dt$ with known initial phase and $d\in\{-1,0,1\}$. Aggregate data coincide. A binary direction takes one bit if motion is guaranteed. Including rest requires two fixed-width bits. An arbitrary continuous initial angle cannot be specified exactly by any finite fixed-width message, even if $d$ is known.

For one noisy position sample in the plane, the two possible squared separations are $2-2\cos t$ and $4(1-\cos^2t)$. The smaller is at most three, with equality at $t=2\pi/3$. Closed error disks are disjoint exactly when every squared separation exceeds $4\delta^2$. The sharp achievable guarantee is $\delta<\sqrt3/2$. At equality, an adversary can report the midpoint. [SideInfo.lean](../Project/LeanMath/SideInfo.lean) verifies these coding and sampling statements, including `optimal_noise` with squared radius as its parameter.


## 6. Where the classical thresholds fit

### Choosing the best candidate

For $N$ distinct candidates in uniform random order, only relative ranks are visible and rejected candidates cannot return. Reject $k\ge1$ and take the next record. Conditional on the best arriving at position $j>k$, the best among its predecessors is uniformly placed. The chance of waiting long enough to take the best is $k/(j-1)$. Thus

$$
W(k,N)=\frac kN\sum_{i=k}^{N-1}\frac1i
\longrightarrow -x\log x\quad\text{if } k/N\to x\in(0,1).
$$

The continuous derivative is $-1-\log x$. Its unique zero is $x=1/e$ and the objective there also equals $1/e$. [Ferguson's historical account](https://www2.math.upenn.edu/~kazdan/210/LectureNotes/secretary/Sec.pdf) discusses the early solutions, including work by Lindley and Dynkin.

The online ranks are independent, with the rank at step $j$ uniform on $1,\dots,j$. Inserting each arrival at its recorded rank gives a bijection between permutations and rank sequences. Thus the record probability is $1/j$ and its odds are $1/(j-1)$. The maximum is the last record. For $N\ge2$ skipping the first arrival is optimal or tied because the future odds already sum to at least one.

In [Stopping.lean](../Project/LeanMath/Stopping.lean), `records` starts from these odds. The Lean checks begin at the independent-record model. With $N=n+2$, `secretary_finite` constructs an optimal cutoff with

$$
|k/N-1/e|\le 1/N,\qquad 1/e\le W(k,N)\le 1/e+2/N.
$$

The bounds follow by comparing the harmonic tail with the integral of $1/x$ on adjacent intervals. The infinite-horizon limit here concerns a sequence of known finite horizons.

### Stopping on the last success

For independent indicators of known probabilities $p_i<1$, write $r_i=p_i/(1-p_i)$. For a suffix let $Q$ denote the product of failure probabilities and $A$ the sum of odds. Taking the first success in that suffix wins exactly when it contains one success, with probability $QA$.

Let $V$ be the optimal value on the suffix. Prepending odds $r$ produces the recursion

$$
V_{\rm new}=\frac{V+r\max(Q,V)}{1+r}.
$$

When a success is observed, stop precisely when the odds of **later** trials sum to at most one, permitting ties. [Bruss's odds theorem](https://doi.org/10.1214/aop/1019160340) and [his lower-bound paper](https://doi.org/10.1214/aop/1068646368) give the context. `stop_iff` and `odds_bound` prove the decision comparison and lower bound via the recursion.

At the crossing, the later sum is $A\le1$ and $A+r\ge1$. The later failure product obeys $Q\ge e^{-A}$. Moreover $(A+r)/(1+r)\ge 1/(2-A)\ge e^{A-1}$. Multiplication yields $V_{\rm new}\ge e^{-1}$. If the total odds never reach one, this guarantee need not hold. A single trial of probability 0.1 has value 0.1.

The distinction matters. The last-success rule centers on the **sum of odds**. Complete recovery in Section 3 centers on the **sum of probabilities**. Their difference is $\sum_i p_i^2/(1-p_i)$, which tends to zero for diffuse errors of bounded total intensity.

### Graph connectivity

In $G(n,p)$ with independent edges, set $p=(\log n+c)/n$ for fixed $c$ and sufficiently large $n$. Write $q=1-p$ and let $Z$ count isolated vertices. Isolation events share edges, so their probabilities cannot simply be multiplied. For a fixed set of $k$ isolated vertices, exactly $kn-k(k+1)/2$ edges must be absent. Summing over such sets gives

$$
\mathbb E\binom Zk=\binom nk q^{kn-k(k+1)/2}
\longrightarrow \frac{e^{-ck}}{k!}.
$$

The analytic step uses $-p^2/(1-p)\le\log(1-p)+p\le0$ and $np^2\to0$. Hence $nq^n\to e^{-c}$. Truncating inclusion-exclusion at odd and even orders bounds the zero-count probability from below and above. The limiting exponential series gives $\Pr(Z=0)\to \exp(-e^{-c})$. At $c=0$ this is $1/e$.

To transfer to connectivity, one also needs the probability of disconnection without isolated vertices to vanish. [Erdős and Rényi's 1959 paper](https://www.cse.cuhk.edu.hk/~cslui/CMSC5734/erdos-1959-11.pdf) treats the fixed-edge random graph. [Durrett, Section 1.9](https://sites.math.duke.edu/~rtd/DoG/Chapter1.pdf) presents the independent-edge theorem and component argument.

[Isolation.lean](../Project/LeanMath/Isolation.lean) checks the logarithmic bounds, moment limits and alternating squeeze. The finite graph counting identity is an input to `no_isolate`, and the vanishing component gap is an additional input to `connectivity`. This is a conditional formalization of the analytic argument. It does not encode the full probability space of simple graphs.

## 7. Scope and reproduction

The five new modules contain 98 named theorems. All are registered for worker source hashing and transitive axiom reporting. The reader shows the exact declarations in **Proofs**. The audit allows only `propext`, `Classical.choice` and `Quot.sound`. Lean verifies the stated implications under their hypotheses. The bibliography, interpretations, plotted decimals and broader historical claims remain outside the proof kernel.

| Module | Main result to inspect | Theorems |
| --- | --- | ---: |
| [Certainty](../Project/LeanMath/Certainty.lean) | `diffuse_iff`, `curvature`, `pair_phase`, `symmetric_curvature` | 30 |
| [Horizon](../Project/LeanMath/Horizon.lean) | `one_expected`, `deterministic_iff`, `pair_iff`, `contrast`, `hundred` | 27 |
| [Stopping](../Project/LeanMath/Stopping.lean) | `stop_iff`, `odds_bound`, `secretary_finite` | 14 |
| [Isolation](../Project/LeanMath/Isolation.lean) | `moment_limit`, `no_isolate`, `connectivity` | 8 |
| [SideInfo](../Project/LeanMath/SideInfo.lean) | `fixed_width`, `attainable`, `motion_bits`, `optimal_noise` | 19 |

From `Project` with the pinned Lean and Mathlib dependencies available, build the four targets below. The first imports `Certainty`.

```sh
lake build LeanMath.Horizon LeanMath.Stopping LeanMath.Isolation LeanMath.SideInfo
```

For the packaged application, follow the [repository setup](../README.md). From the repository root, use the installed worker to check source hashes, axiom reports and selected Lean examples. Run the numerical regressions separately.

```sh
node --experimental-strip-types qa/references.mjs
npm --prefix studio run check
npm --prefix studio test
```

The [interactive comparison](http://127.0.0.1:3210/?reference=laplace-horizon) uses sums of logarithms for the shared model. The independent curve uses `log1p`. The values printed by the interface are rounded. The exact comparison at 100 predictions is in `Horizon.hundred`.
