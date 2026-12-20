# LeanMath

[![LeanMath checks](https://github.com/mcesamet/LeanMath/actions/workflows/ci.yml/badge.svg)](https://github.com/mcesamet/LeanMath/actions/workflows/ci.yml)

Build probability algorithms, compare evaluation strategies and check the corresponding theorems with Lean 4 and Mathlib. LeanMath Studio is a local, single-user Next.js workspace. A separate Docker worker checks generated Lean source offline.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/dashboard-dark.png">
  <img alt="LeanMath projects dashboard" src="docs/dashboard.png">
</picture>

## Quickstart

Run the Docker commands below, then open [Studio](http://127.0.0.1:3210) and click **Try Bayes**. Choose **Developer → Run Lean** to watch the proof, then **Verifier** to inspect five checked obligations and the exact posterior 4/7. No API key is required. Reopening the example preserves edits.

[Watch the short demo](docs/leanmath-demo.mp4) · [Developer console](docs/developer.md) · [Linux, macOS and Windows](docs/setup.md) · [Authenticated demo and release roadmap](docs/release.md) · [MIT license](LICENSE)

## Start with Docker

Use Docker Compose v2 on a Linux x86-64 engine, or Docker Desktop in Linux container mode. The proof image pins the x86-64 Lean release. The first build downloads the toolchain, the Mathlib dependencies and precompiled modules. Allow several gigabytes of free space. The tested setup used 8 GB of Docker memory.

```sh
git clone https://github.com/mcesamet/LeanMath.git
cd LeanMath
mkdir -p local/workspace/engine
docker compose up --build -d --wait
docker compose ps
```

On Linux, ensure that the workspace directory and its engine subdirectory are writable by container UID 1000. On the prepared Windows Desktop, double-click **Open Studio.cmd** to start the installed images. Use **Build Studio.cmd** after changing source or for the first build from a Windows checkout. Its source-only build context handles redirected Desktop paths.

Visit [http://127.0.0.1:3210](http://127.0.0.1:3210). Stop both services with `docker compose down` or **Stop Studio.cmd**. Saved data stays in `local/workspace`. The repository contains source, manifests and lockfiles. The Windows compiler, editor, local data, installed modules and caches are excluded.

## Appearance

Studio follows your system theme by default. Use the moon or sun in the header to switch immediately, or choose **Workspace settings → Appearance → System, Light or Dark**. The preference stays in this browser, synchronizes across tabs and leaves projects and proof records unchanged. If the browser blocks local storage, the choice lasts until you reload.

## Academic references

[When does one expected mistake give a 1/e chance of complete success?](docs/thresholds.md) covers independent errors, the shared-rate Laplace model, optimal stopping, graph connectivity and the limits of identifying a deterministic law. [Compare forecasts in Studio](http://127.0.0.1:3210/?reference=laplace-horizon) and open **Proofs** to inspect the Lean statements.

[Open References](http://127.0.0.1:3210/?reference=laplace) to browse 116 probability entries, cite sources in a project or inspect the worker’s audited Lean statements. The [reader guide](docs/references.md) explains the Laplace experiment, the conditional determinism theorem and a counterexample to exact prediction from partial information.

## Reusable probability blueprints

Browse [30 editable examples](docs/blueprints.md) and [15 general Lean lemmas](Project/LeanMath/Blueprints.lean). Try [Bayesian update](http://127.0.0.1:3210/?blueprint=posterior), change its prior and inspect the exact result. Open a copy in Creator, Verifier or LeanMathEngine. Save your own project as a blueprint or insert an existing graph as a branch.

## Visual algorithm creator

Create a **Probability graph** from **New project** or open the Bayesian problem in **Left to solve**. Connect nodes, inspect exact fractions, compare optimization plans and verify the result with the local Lean worker. The [editor walkthrough](docs/creator.md) includes the solved posterior example, node semantics, keyboard controls and proof scope.

## Formal verification and optional AI

Use the [Algorithm Verifier](docs/verifier.md) to follow the proof for each connected node, inspect Lean diagnostics and export a trace. The optional Astra tab accepts your own OpenAI API key for graph proposals and proof reviews. Lean runs offline and remains the authority for proof status.

## Verify an algorithm in five minutes

1. In **Blueprints**, choose **Event pipeline** and create a project. The starting event has probability 1/2.
2. Inspect the two default steps. At least one success in three independent trials has probability 7/8. Intersect that event with another independent event of probability 1/2 to obtain **7/16**.
3. In **Algorithm creator**, select **Inspect optimization**. LeanMathEngine shows the reference plan, optimized plan, exact intermediate values and estimated arithmetic cost.
4. Select **Verify in Lean**. Inspect the generated theorem, axiom report, run time and source hash in the proof history. Download **Export Lean** to replay the theorem independently.
5. Change the initial probability to 0.25 and save. The result becomes **37/128**. The original proof remains in history but no longer certifies the edited algorithm.

The dashboard supports list and grid views, search with Ctrl+K, status filters, pinning, and a project-linked **Left to solve** queue. Select a status badge to open the verifier. [Mobile dashboard](docs/mobile.png)

| Badge | Meaning |
| --- | --- |
| Lean verified | The latest matching attempt in recent history passed Lean for the saved mathematical inputs and matching worker build. |
| Numerical | The saved parameters passed the numerical suite. The badge makes no formal claim. |
| In progress | A project with task history and no current passing check displayed. |
| Draft | An unchecked project without task history. |

## What Lean checks

The [proof library](Project/LeanMath/Engine.lean) proves model identities and bounds. The [compiler](studio/lib/algorithm.ts) specializes these results to the saved parameters. Probabilities in graphs and event pipelines are evaluated as exact fractions of the saved decimal values. Built-in densities and mass functions use symbolic real-valued specifications in Lean.

| Model | Formal claim |
| --- | --- |
| Bivariate Gaussian | Completing the square preserves the joint density, which is strictly positive on the stated domain. |
| Binomial | The symmetric coefficient preserves the mass. Each valid mass is in [0, 1] and the sum is one. |
| Poisson | The exponential rewrite preserves the mass and the result is nonnegative. |
| Bayes | The factored evidence expression gives the same posterior in [0, 1] under positive evidence. |
| Normal | Standardization preserves a strictly positive density for positive scale. |
| Geometric | The difference of survival probabilities equals first-success mass in [0, 1]. |
| Probability graph | The connected event calculation agrees with its optimized form, lies in [0, 1] and equals the reported exact fraction. |
| Event pipeline | Each step preserves the reference semantics and probability bounds. Lean also checks the final rational value. |

The proof scope excludes floating-point rounding, empirical independence, distribution fit, timing and optimality of runtime. A density can exceed one. The compiler supports a closed operation set. There is no endpoint for arbitrary Lean execution.

## Guides

- [Architecture and verification protocol](docs/architecture.md)
- [Testing, independent replay and troubleshooting](docs/testing.md)
- [Lean library examples and command-line usage](Project/README.md)
- [Contribution guide](CONTRIBUTING.md) and [security and privacy](SECURITY.md)

The [CI workflow](.github/workflows/ci.yml) runs on pushes, pull requests and manual dispatches. It checks TypeScript, tests model arithmetic and evidence invalidation, builds both containers, runs Lean and browser regressions, and confirms rejection of an invalid theorem.
