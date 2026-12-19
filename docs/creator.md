# Probability graph editor

Open **New project**, choose **Probability graph**, and select a blank canvas or one of the three worked templates. Use **Algorithm creator** to return to the selected project. The editor runs locally. Save before switching workspaces or closing the tab.

![A verified Bayesian graph with the compiled plan open](creator.png)

## Reproduce the Bayesian result

In **Left to solve**, locate **Bayesian inference** and choose **Build graph** beside **Bound the posterior probability**. The action copies the three saved parameters to a separate project and links it to that task. The task remains open until you resolve it. **Open graph** returns to a linked solution. For a standalone copy, choose the Bayesian inference template or import the [example graph](../studio/tests/fixtures/posterior.graph.json).

With the starter inputs, the prior is 1/4 and the two conditional likelihoods are 4/5 and 1/5. They describe an observation B under A and under its complement.

| Quantity | Calculation | Exact value |
| --- | --- | --- |
| Joint mass | (1/4)(4/5) | 1/5 |
| Evidence | (1/4)(4/5) + (3/4)(1/5) | 7/20 |
| Posterior | (1/5) / (7/20) | 4/7 |

The **Bayes update** node requires strictly positive evidence. The factored expression for the evidence is `b + p(a − b)`. Lean checks this rewrite, the probability bounds and the exact answer. **Verify in Lean** saves the current graph and submits it to the offline worker. Once **Lean verified** appears, open **LeanMathEngine** for the source, hashes, axiom report and run history. The [example certificate](../studio/tests/fixtures/Posterior.lean) can also be checked from the Project directory with `lake env lean ../studio/tests/fixtures/Posterior.lean` after building LeanMath.Engine.

A checked task tracks human progress. The proof badge tracks a matching Lean run. Saving a different calculation reopens linked work. If you change the original Bayesian parameters, create a fresh graph from the task to use the new inputs.

## Make your own graph

1. Start with **Blank canvas**. The result node is required. Open **Add node** or press **A**, search for Probability, then click or drag it onto the canvas.
2. Set its probability to 0.2 in **Inspector**. Add **Any success** and set trials to 3. Drag from the probability output to the success input and from the trial output to the result input. Each inspector input also offers a source list.
3. Select **Trace** to inspect the dependency order. The result is `1 − (1 − 1/5)³ = 61/125`. Select a step to center it.
4. Open **Optimize** to compare estimated arithmetic counts. The compiler automatically skips unconnected branches, reuses equal expressions and applies algebraic rewrites. **Merge & trim graph** makes sharing visible by removing duplicates and unused nodes. Two equal inputs then share one editable value. Undo restores the separate nodes.
5. Run **Verify in Lean**. Open **Verifier** for the independent numerical comparison or to inspect a failed run. A preview alone carries no proof.

| Node | Inputs in order | Interpretation |
| --- | --- | --- |
| Probability | Decimal in [0,1] | Exact rational of the saved numeric value |
| Complement | x | 1 − x |
| Intersection | x, y | xy under independent draws |
| Union | x, y | x + y − xy under independent draws |
| Mixture | x, y, w | wx + (1 − w)y |
| All succeed | x and a trial count n | xⁿ for independent trials |
| Any success | x and a trial count n | 1 − (1 − x)ⁿ for independent trials |
| Bayes update | prior p, likelihood a, alternative likelihood b | pa / (pa + (1 − p)b) |
| Result | x | The single quantity to certify |

The graph represents a calculation on probabilities. Reusing a probability on two independent ports means two draws with the same rate. It does not model the dependence of an event with itself. Lean verifies the formulas and their bounds. Evidence quality, independence and model fit remain modeling assumptions.

## Controls and limits

- Right-click to add at a position. Drag the grid to pan, scroll to zoom and press **F** to fit. Auto layout arranges nodes into dependency layers.
- Select a wire and press **Delete** to disconnect it. Select a node and press **Ctrl+D** to duplicate it. **Ctrl+Z**, **Ctrl+Y** and **Ctrl+S** undo, redo and save. History holds 80 edits in the current session.
- Export graph saves the node array as JSON. Import graph replaces the editable graph and can be undone. The file has no project ID, proof record or task state. Each node carries an ID, operation, coordinates, label, numeric value and ordered source IDs. An empty source is an open port.
- Use up to 40 nodes, 1–64 trials, and input files up to 64 KiB. The evaluator limits reduced denominators to 512 bits and rejects excessive powers. Decimal input passes through JavaScript number storage. Check the displayed fraction before certification, especially for long decimals.
- Disconnected drafts can be saved. Missing required inputs, invalid probabilities and zero evidence block certification on the result path. Cycles and dangling references are rejected anywhere. Moving or renaming nodes leaves the mathematical certificate unchanged.
- Operation counts model scalar arithmetic, including a binary-power estimate. They exclude fraction reduction, memory traffic and proof checking. Use a benchmark to compare actual runtimes.
