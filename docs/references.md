# Probability References

[Open the reader](http://127.0.0.1:3210/?reference=laplace) with Studio running. The reader indexes 116 entries and links to 360 audited Lean declarations across 24 modules. Definitions, explanatory derivations and formal statements have different scopes. The code shown in **Proofs** is authoritative for the exact claim checked by Lean.

## Information and thresholds

[Read the mathematical exposition](thresholds.md) or compare [one expected error under two laws](http://127.0.0.1:3210/?reference=laplace-horizon). The [centered information curve](http://127.0.0.1:3210/?reference=e-threshold) and [two-risk inflection explorer](http://127.0.0.1:3210/?reference=three-to-one) use floating-point arithmetic. The **Proofs** tab shows each supporting theorem and its formal assumptions. [Information for exact recovery](http://127.0.0.1:3210/?reference=minimum-bits) relates probability of success to guaranteed identification.

## Work with a project

1. Select a project using the References picker. Use **Related** to narrow the list by model, graph operations and citations. The book icon in Creator, Verifier and Engine returns to the project’s references. Workspace search also indexes the reader.
2. Select **Cite in project**. This saves a stable entry ID alongside the project. Citations do not enter generated Lean source or affect proof identity. **Cited** shows the current project's list and exports its supporting sources in BibTeX. Bibliographic entries are deduplicated by source.
3. **Read** shows definitions, assumptions, formulas and worked derivations. **Proofs** shows available Lean source, file and line number, module digest and axiom dependencies. Download the full module when a theorem uses surrounding definitions or namespace variables.
4. **Sources** lists further reading. **Public research** links to arXiv, Google Scholar, public Lean repositories on GitHub, Mathlib search and the Reservoir package directory. Search terms are sent to a provider only when opening its link. The app does not index private repositories or send model inputs to search providers. External indexes have their own coverage and availability.
5. An executable example opens in Blueprints. The Creator, Verifier and Engine shortcuts each create a fresh project with a citation. For a related example, read the displayed assumptions before applying its result to the general statement. Citing a theorem does not automatically prove an algorithm.

## Worked problem — approaching certainty

For a fixed unknown success probability θ, assume conditionally independent Bernoulli trials and a uniform prior on [0,1]. Write s for observed successes and f for failures. The likelihood of the specified ordered history is θˢ(1−θ)ᶠ. The count likelihood has an additional combinatorial factor that cancels in the posterior.

Let Z(s,f) be the integral of the ordered likelihood from 0 to 1. The Lean development proves the base integral Z(s,0)=1/(s+1) and the recurrence Z(s,f+1)=Z(s,f)−Z(s+1,f). Simultaneous induction proves strict positivity and the adjacent ratio. Thus

```math
p(s,f)=\frac{Z(s+1,f)}{Z(s,f)}=\frac{s+1}{s+f+2}.
```

At 98 successes and zero failures, the forecast is exactly 99/100. The reader uses a graph with equal branch weights and pseudo-counts scaled by 10,000. The scale cancels. The theorem `graph_bridge` proves this identity for the real expression. The graph Verifier checks the selected instance with exact rational arithmetic. The reader accepts 0–9,999 for each count so both graph inputs remain in the unit interval. The mathematical result covers arbitrary natural counts.

At fixed f, the remaining gap is (f+1)/(s+f+2). The continuous interpolation has derivative (f+1)/(x+f+2)² on x ≥ 0. Both quantities approach zero. The line y=1 is a horizontal asymptote, with no finite point of contact. Equal counts always give probability 1/2. More data alone does not imply a forecast approaching one.

Related reading — [Stanford Encyclopedia of Philosophy, The Problem of Induction](https://plato.stanford.edu/entries/induction-problem/) and [MIT 6.041SC, Bayesian inference, lectures 21–22](https://ocw.mit.edu/courses/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/resources/lecture-videos/).

## Conditional determinism and its limits

[Determinism](http://127.0.0.1:3210/?reference=determinism) formalizes discrete-time state evolution. If two trajectories start at the same complete state and follow a common function F, induction identifies each state with the corresponding iterate of F. The trajectories are equal. A unique past requires additional conditions. Injectivity suffices for uniqueness, and a constant Boolean map provides a counterexample without it.

The [observability result](http://127.0.0.1:3210/?reference=observability) sharpens the distinction. For an inhabited state space and a fixed horizon, an exact predictor from an observation exists exactly when every pair of states with the same observation have the same future state at that horizon. Its existence proof uses choice. A hidden bit evolving by a deterministic flip has no exact predictor from a constant observation. This result does not establish universal physical determinism, measurement precision, computational feasibility or a general algorithm for discovering laws.

Historical context — [Stanford Encyclopedia of Philosophy, Causal Determinism](https://plato.stanford.edu/entries/determinism-causal/).

## Dynamics and physics in the reader

Open **References**, select **Dynamics** or **Physics**, then select **Proofs** to inspect the exact hypotheses and download the module. A certificate applies to its Lean statement. Experimental inputs, the physical interpretation of a state and browser floating-point arithmetic lie outside that certificate.

| Entry | Model and scope |
| --- | --- |
| [Scheduled return](http://127.0.0.1:3210/?reference=return-iff) | The same sequence of scheduled times must drive each state's exact return probability to one. The resulting cycles give a unique history. Ordinary visits to a neighbourhood do not supply this premise. |
| [Recovery](http://127.0.0.1:3210/?reference=recovery-iff) | Compare the one-way finite theorem with the two-way measurable result and the infinite-state counterexample. The decoder's worst-case error differs from uncertainty in the rule of succession. |
| [Laplace simulation](http://127.0.0.1:3210/?reference=reversible-laplace) | An invertible clock with a hidden uniform real reproduces every finite binary word probability. Countable hidden states cannot do this. In any such deterministic realization a repeated state has probability zero. |
| [Free particle on a ring](http://127.0.0.1:3210/?reference=free-ring) | Two periodic free modes match the stationary density and current exactly while violating the stationary reference speed cap. The [general criterion](http://127.0.0.1:3210/?reference=channel-gap) quantifies the missing hypothesis in any finite dimension. |
| [Curvature and finite precision](http://127.0.0.1:3210/?reference=curvature) | The [research draft](../research/curvature/curvature.pdf) derives a boundary correction and a calibrated non-Gaussian profile test. Its orthogonal trial functions explain why exact certification does not provide a finite tolerance guarantee. |
| [Bohmian comparison](http://127.0.0.1:3210/?reference=pilot) | Move the time control across the missing interval. Inner and outer starting radii admit distinct paths under the proposed gradient bound. At the density peak both equal the guided solution. The standard individual guidance law fixes one path at every nonzero radius. |
| [Bell test](http://127.0.0.1:3210/?reference=bell) | Select **Ideal pair** for a score of 14/5. The 20-seed joint simulator uses both settings. Select **Local limit** for a score of 2 at visibility 5/7. The 28-seed model uses only local settings and a shared index. The limit applies to the specified axes, noise and setting independence. |
| [Trial statistics](http://127.0.0.1:3210/?reference=trial-stats) | From the [published aggregate](https://arxiv.org/pdf/1508.05949#page=6) of 196 wins in 245 trials, Lean bounds the maximum local tail probability between 0.039077 and 0.039078 for fresh uniform settings. The detectors may share the entire past. This calculation idealizes the setting generators. |
| [Argon](http://127.0.0.1:3210/?reference=argon) | Move the time slider to compare two initial radial velocities. Lean checks the force and reversibility of the discrete update over the reals. The plot uses a reduced time step of 0.0025 and positive separations. |
| [Radon](http://127.0.0.1:3210/?reference=radon) | Compare survival per half-life with one initial threshold. The displayed 1,024 seeds illustrate the continuous uniform model for the first ten intervals. |

For experimental context see [Hensen et al., Nature (2015)](https://www.nature.com/articles/nature15759) and [Bell’s theorem](https://plato.stanford.edu/entries/bell-theorem/). The simulation computes idealized probabilities from the specified preparation and measurement postulates. It does not replay laboratory data. The [argon potential](https://web.pa.msu.edu/people/duxbury/courses/phy480/mdlecture2.pdf) and [radon half-life](https://www.epa.gov/radiation/radionuclides) supply physical context for the two gas models.

## Reproduce the proofs

The independent module [References.lean](../Project/LeanMath/References.lean) imports the blueprint library and Mathlib's integral lemmas. The engine image builds it once and runs [the axiom audit](../engine/audit-library.mjs) against all library theorems. The audit requires an individual report for each declaration and permits only propext, Classical.choice and Quot.sound. The source API checks the bundled hashes. The browser never sends arbitrary Lean programs to the worker. This is a local trust model, not a signed remote attestation.

Rebuild both containers after changing the Lean files. Use **Build Studio.cmd** on the prepared Windows installation. From a checkout with Docker Compose, use the following commands.

```sh
docker compose up --build -d --wait
npm --prefix studio run check
npm --prefix studio test
node --experimental-strip-types qa/references.mjs
```

The reference test checks the installed sources and reports, replays the Laplace example and compares the reader against both exact Lean enumerations. To load the new modules from the Project folder, run `lake build LeanMath.Limits LeanMath.Recovery LeanMath.Bell LeanMath.Gas LeanMath.Trials LeanMath.Kinetic LeanMath.Instability LeanMath.Channels`. Limits imports Histories and TwoSided.

To use the original succession results directly from Lean, build the module with `lake build LeanMath.References` from the Project folder and import it explicitly.

```lean
import LeanMath.References
open LeanMath.References

example : predict 98 0 = 99 / 100 := worked
#check determinism
#check forecast_iff
#print axioms succession
#print axioms determinism
```
