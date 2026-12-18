# LeanMath

A local probability workspace for designing, inspecting and testing mathematical models. The Studio runs in a browser. Lean 4 and Mathlib run in the separate proof project.

## Start here on this computer

Open **Open Studio.cmd** and visit [the workspace](http://127.0.0.1:3210). Docker Desktop must be running with Linux containers. **Stop Studio.cmd** stops the service without deleting projects. Use **Build Studio.cmd** after changing the Studio source. It streams a small build context so the builder can work with the redirected Windows Desktop.

**Studio Local.cmd** runs Next.js development mode with the bundled Node runtime. Stop the Docker service first. Both modes bind to loopback and share the same project store. Use a single instance at a time.

Open **Open LeanMath.cmd** for the Lean editor. The project uses Lean 4.37.0 and Mathlib v4.37.0. The previous 4.37.1 compiler remains available in tools. Run **Check Project.cmd** for the algorithms and **Check Mathlib.cmd** for the full import and example proof. A cold Mathlib import can take several minutes.

## Try a complete experiment

1. In Projects choose **New project** and use the Binomial blueprint.
2. Enter 12 trials, 6 successes and probability 0.5. Choose **Save and verify**, then **Run checks**. The exact mass is 231/1024.
3. Choose **Export Lean experiment** and save the file as `Project/Experiment.lean`. From **Lean Terminal.cmd**, run `lake env lean Experiment.lean`. This evaluates an exact rational number. A proof of an identity requires a theorem and a proof term.
4. Add a conjecture to **Left to solve** and track it independently of the numerical checks.

## Capabilities and limits

- Projects supports creating, duplicating, renaming, deleting, filtering and pinning models. Five editable starter projects appear before the first save.
- Algorithm creator parameterizes six built-in models. It shows a scaled sketch, a value and research notes. The graph is a shape illustration. Use the displayed number for evaluation.
- Algorithm verifier checks the parameter domain, output range and one model-specific identity for a saved parameter set. Checked refers to numerical tests only. A small probability can underflow to zero.
- Blueprints and References share one model catalog. Each entry includes a formula, domain assumptions and a link to the corresponding Wolfram MathWorld article. The geometric model counts trials from one.
- LeanMathEngine v0.1 is a local TypeScript evaluator and batch checker. Binomial and Poisson masses use logarithmic arithmetic. The browser exports binomial inputs as Lean experiments and other models as JSON.
- The Docker image serves Studio. The Lean kernel, Mathlib and portable editor stay on the host. No arbitrary Lean execution, general-purpose algorithm synthesis, optimizer or automatic formal verification service is included in this UI-first version.

## Repository map

| Path | Responsibility |
| --- | --- |
| `studio/app` | Next.js App Router pages, typography, layout and workspace API |
| `studio/components` | Workspace interactions and SVG plots |
| `studio/lib/models.ts` | Formula catalog, probability evaluators and numerical checks |
| `studio/lib/store.ts` | Single-user JSON store, input validation and revision checks |
| `studio/tests` | Numerical fixtures, boundaries and invalid inputs |
| `Project/LeanMath` | Lean implementations and proofs |
| `Project/MathlibCheck.lean` | Full Mathlib import and an example using the local finite distribution |
| `local/workspace` | Private workspace data, excluded from version control |
| `tools`, `local`, `Project/.lake` | Machine-local dependencies and caches, excluded except launcher scripts |

Workspace changes are written to `local/workspace/workspace.json`. A temporary file and a short-lived lock protect writes. If another tab has saved a later revision, reload before continuing. Export a JSON copy from Workspace settings for backups. Browser downloads follow browser preferences. Choose a path under LeanMath to keep exports together. OneDrive may synchronize files on this Desktop. Do not expose this single-user installation to an untrusted network.

## Reproduce on another machine

The source tree excludes bundled runtimes. On a standard checkout with Docker Compose, create `local/workspace` writable by the container user (UID 1000 on Linux) and run `docker compose up --build -d --wait`. The default address is http://127.0.0.1:3210. For native web development, use Node 24 in `studio` and run `npm ci`, `npm test`, `npm run check` and `npm run build`. Use `npm run dev` for hot reload.

For Lean, use a matching toolchain in `Project` and run `lake exe cache get`, `lake build`, `lake test` and `lake env lean MathlibCheck.lean`. See [the Lean project guide](Project/README.md). The GitHub Actions workflow checks the web build, container startup and Lean project when hosted. This installation is local.