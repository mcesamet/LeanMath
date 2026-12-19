# Verification and operations

## Studio checks

Use Node 24 and npm. The repository pins the dependency graph in lockfiles.

```sh
cd studio
npm ci
npm run check
npm test
npm run build
```

The tests include invalid domains, grid comparisons, exact rational fixtures, input limits, unsafe operation names, source generation and evidence invalidation. The Dockerfile runs tests before producing its standalone Next.js build.

## Lean tests and replay

Use the version in `Project/lean-toolchain`. On the prepared Windows installation, **Lean Terminal.cmd** opens directly in Project. From a fresh checkout with Elan, first change into Project.

```sh
lake exe cache get
lake build LeanMath LeanMath.Engine
lake test
lake env lean Playground.lean
lake env lean MathlibCheck.lean
```

The cache download is only needed when dependencies are missing. The whole-library Mathlib import can take several minutes on a cold system. The smaller engine imports are sufficient for replay. Save the exported source as `Project/Certificate.lean` and run `lake env lean Certificate.lean`. Compare the theorem and axiom list to the downloaded record. **Check Mathlib.cmd** runs the engine build and full import check in the Windows installation.

The Lean tests compare point and tail probabilities with enumeration over 1,188 cases, then run 8,514 checks on the auxiliary algorithms. The general proof for the optimized binomial formula is separate from the enumeration tests for the legacy dynamic program.

## Container smoke test

From the repository root with the services running, use a POSIX shell or Command Prompt.

```sh
docker compose exec -T engine node --experimental-strip-types --input-type=module < engine/smoke.mjs
```

This checks all eight models, including three graph templates, an extra event example and a negative control. The negative control changes a true 1/2 result to 1/3. The test expects a Lean proof failure.

## Browser regression suite

Use a disposable checkout with an empty `local/workspace`. The test creates a model, edits inputs and writes proof history. It checks the initial revision before making changes. Keep other Studio instances on a separate Compose project name and port.

```sh
mkdir -p local/workspace/engine
export LEANMATH_PORT=3211
docker compose -p leanmath-test up -d --build --wait
cd qa
npm ci
npx playwright install chromium
npm test
cd ..
docker compose -p leanmath-test down
```

Set `CHROME_CHANNEL=chrome` to use installed Chrome. By default, the suite writes screenshots and an exported certificate to `local/qa/results` when run from qa. The suite verifies the Bayesian task and a new graph assembled from a blank canvas. It checks drag connections, undo, stale previews, optimization, persistence and the task link. The dashboard filter, stale evidence, cancellation, retry, mobile viewport, persisted history and problem queue are checked. The suite connects to 127.0.0.1 on port 3211 only.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Worker offline | Run `docker compose ps` and `docker compose logs --tail=80 engine`. Verify write access to the engine directory. |
| Project save conflict | Export needed edits and reload the current workspace. Check for another browser tab using an earlier revision. |
| Missing or stale proof | Inspect the record fingerprints and rerun after saving. Rebuild both services together after compiler or dependency changes. |
| Address in use | Stop a second local instance or set `LEANMATH_PORT` for Compose. |
| Windows redirected path error | Run **Build Studio.cmd** to stream the source-only Docker contexts. **Build Native.cmd** temporarily maps a drive letter for Clang. |
| Input exceeds the exact arithmetic budget | Reduce trial count, simplify the expression or use fewer decimal digits. |
| Long first build | The Linux image fetches a checked Lean archive, pinned dependencies and selected Mathlib caches. Confirm network access and available storage. |

Back up `local/workspace` with both services stopped. Restore that directory to the same location before restarting. Workspace settings exports the project JSON. Proof records have their own export controls.

## Verifier and assistant

The Studio test suite exercises per-node axiom completeness, mapping Lean diagnostics to graph nodes, stale and cancelled evidence, invalid AI proposals, and origin, expiry and usage checks. A mock replaces the provider transport during API tests. The browser suite exercises verification, source inspection, the graph and trace views, node navigation and local loading and removal of a dummy key. CI needs no provider credentials and sends no paid requests.

## Release checks

Run `node scripts/release-check.mjs` with full Git history and `node --test demo/gateway.test.mjs` from the repository root. The latter sends concurrent simulated proof requests and checks the quota, session expiry and origin checks. With both production images built, Playwright installed under qa and port 3229 free, run `node qa/demo.mjs`. It creates temporary accounts under local/qa, checks cross-user denial, performs 24 concurrent reads, restarts a test worker mid-proof and requires a verified recovery. It uses the separate Compose project leanmath-test-demo and closes its containers in a finally block. Do not run two copies concurrently.
