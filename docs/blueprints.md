# Probability blueprints

Open **Blueprints** in Studio or use [Bayesian update](http://127.0.0.1:3210/?blueprint=posterior) with the local stack running. The library contains 14 algorithms, 8 theorem examples and 8 templates. All 30 accept editable numerical inputs. None requires an API key.

## Try a posterior and its complement

1. Select **Bayesian update**. The prior is 1/4 and the likelihoods are 4/5 and 1/5. The evidence is 7/20, so the posterior is 4/7.
2. Change the prior to 0.5. The posterior becomes 4/5. Open **Lean code** to inspect the generated certificate. **Foundations** shows the general result and definitions from the installed worker.
3. Expand **New project** to change its name. **Open in Creator**, **Verifier** and **Engine** each save a new independent project and open the selected tool. Use the sidebar to switch tools on that same project. The Verifier waits for **Verify in Lean**.
4. In the Creator select **Insert blueprint** and choose **Complement rule**. Bind the current result to **A · p**, then choose **Use inserted branch as result** and insert. The result is 1/5. Undo restores 4/5.
5. Select **Verify in Lean**. Check the live nodes, their exact fractions, the Lean source and axiom reports. Change an input to create a new proof obligation.

## Catalog

Search across titles, formulas, descriptions, operation names and theorem identifiers. Combine search with a category or topic. Workspace search also lists blueprints. URLs identify a recipe. Parameter edits become persistent when you create a project.

| Topic | Examples | Interpretation |
| --- | --- | --- |
| Inference | Bayesian update, sequential Bayes, false discovery probability, negative predictive value, total probability, Bayes’ theorem, three-component mixture, joint probability chain | Check positive evidence for conditioning. The sequential model assumes conditional independence within each hypothesis. |
| Stochastic processes | Two-state Markov chain | Two applications of the same transition rule to a binary state. |
| Reliability | Two out of three, standby redundancy, parallel paths in series, series chains in parallel | Check whether independent failures are a reasonable model. Reusing a rate for multiple trials does not imply a shared failure event. |
| Trials | All successes, at least one success, geometric survival, first success in a window | Independent trials with a common success probability. The window excludes its left endpoint. |
| Event algebra | Complement, independent intersection and union, neither, exactly one, agreement | The product and union formulas for marginal probabilities assume independence. A product with a conditional rate instead implements the chain rule. |
| Discrete | Binomial, binomial normalization, Poisson, geometric | The binomial preview is one mass. Its certificate proves normalization over every count. |
| Continuous | Normal and bivariate normal | The results are densities and can exceed one. |
| Composite | Event pipeline | A seed followed by up to 16 editable operations. |

## Reuse and storage

- From **Projects**, open a project’s actions and select **Save as blueprint**. Snapshots include model inputs, pipeline steps or the graph with labels and layout. Project notes, tasks, proof records and numerical check flags are excluded. Document custom assumptions in the new project.
- **Saved** holds up to 100 snapshots in the same workspace as projects. The existing workspace request size limit still applies. Removing a snapshot leaves its source and all copies intact.
- **Insert blueprint** lists only graph recipes. Each insertion creates fresh node identifiers, retains the single result node and respects the 40-node graph limit. A disconnected branch is excluded from the current proof. With an empty result the branch connects automatically. Bind one template input to the previous result to compose computations.
- A snapshot preserves draft branches, while insertion copies only nodes needed by its result. The active computation must be valid before saving a template. Graph and pipeline powers use 1–64 trials and exact rationals subject to the engine’s 512-bit denominator limit.

## Proof boundaries

The [catalog](../studio/lib/blueprints.ts) feeds the same closed set of operations into the editor and compiler. Graphs and pipelines certify exact rational values, bounds and agreement of reference and optimized calculations. Distribution models certify the particular analytic claims shown in the code panel. Lean does not certify floating-point rounding or the suitability of empirical assumptions. Mathematical meaning depends on how you assign rates to the inputs.

The [general lemmas](../Project/LeanMath/Blueprints.lean) cover rational event identities. Import the module explicitly to use them in a Lean file.

```lean
import LeanMath.Blueprints

open LeanMath.Engine

example (p : Event) (m n : ℕ) :
    ((p.flip.every m).both (p.anyOf n)).fast =
      (1 - p.fast)^m - (1 - p.fast)^(m + n) :=
  LeanMath.Blueprints.firstWindow p m n
```

The worker image builds this module. The general lemmas are available independently of any one project’s proof record. **Foundations** exposes the installed source and **Lean code** gives the actual declarations to be submitted for the chosen inputs.

## Validation

Run these commands from the repository root with the rebuilt Docker stack running and Studio dependencies installed.

```sh
npm --prefix studio run check
npm --prefix studio test
node --experimental-strip-types qa/blueprints.mjs
```

The last command checks all default instances in separate Lean namespaces, then audits every expected axiom report and each general lemma. It writes no projects. The browser workflow in [qa/browser.mjs](../qa/browser.mjs) requires a fresh isolated workspace on port 3211 and exercises editing, composition, undo, persistence, theorem inspection and proof submission.
