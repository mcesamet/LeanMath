# Public release roadmap

The repository remains private. The following work prepares a controlled pilot. Publishing, deploying on a public domain and contacting communities are separate decisions.

| Track | Delivered | Before wider access |
| --- | --- | --- |
| Source | [MIT for original code](../LICENSE), lockfile license inventory and history scan, runnable example, CI | Review any new findings and third-party redistribution notices |
| Hosted demo | Explicit sign-in, separate tenant services, storage and rate limits | Configure TLS, backup policy, credential rotation and operator alerts |
| Engine | Offline restricted worker per identity, separate Lean process and temporary directory per run, quotas and job telemetry | Size the host for simultaneous jobs and conduct an independent security review |
| QA | Lean, browser, multi-account isolation, load and crash recovery tests | Exercise the target host and monitor resource use |
| Tools | [Windows, Linux and macOS instructions](setup.md) | Validate Apple Silicon emulation on hardware |
| Growth | Try Bayes, [short video](leanmath-demo.mp4), [feedback invitation](feedback.md) | Choose recipients and share an approved link |

## Run the authenticated pilot

Use a trusted administrator shell with Node 24, Docker Compose and the production images built by the root Compose project. Keep the ordinary local Studio private. These commands use the separate project `leanmath-demo`. The setup script accepts one to eight lowercase names with 2–16 letters or digits starting with a letter. Start with one or two accounts.

```sh
docker compose build engine studio
node demo/setup.mjs ada noether
docker compose -f local/demo/compose.json up -d --no-build --wait
docker compose -f local/demo/compose.json ps
docker compose -f local/demo/compose.json logs --tail=40 worker-ada
```

Save the random access keys when the provisioning command displays them. Deliver them privately. The local configuration stores their SHA-256 digests. Provisioning refuses to overwrite an existing configuration. On Linux the container identity 1000 must be able to read the account file and write the two per-account directories. On Windows, use **Build Studio.cmd** if Docker cannot read the parent of the redirected Desktop.

Sign in at [the loopback demo](http://127.0.0.1:3220). A successful login replaces the previous session for that account. Sessions last one hour and end on sign-out or gateway restart. There is no public signup. The gateway resolves the Studio service from the session. Each Studio sees only its own data and worker records. BYOK and arbitrary upstream requests are blocked. Stop with `docker compose -f local/demo/compose.json down`.

For a managed pilot behind a TLS reverse proxy, set `DEMO_ORIGIN` to the exact HTTPS origin before provisioning. Preserve the original Host and Origin and route only to the loopback gateway. Set `DEMO_PORT` if port 3220 is taken. Do not expose port 3210, Docker or worker storage. Protect the proxy and apply an upstream client rate limit. Behind a proxy, login attempts can share one source address. The gateway process resets its in-memory minute limits on restart.

## Limits and recovery

- Each identity gets a 768 MiB Studio with one CPU and an offline worker capped at 4 GiB, two CPUs, 128 processes and 128 MiB temporary storage. The gateway has 256 MiB. Jobs run serially in separate Lean processes within each account's worker, sharing that worker's operating-system identity. They are generated from a fixed operation set. No custom code submission endpoint is exposed.
- The gateway limits login attempts to 15 per minute per source address. Each account gets 240 requests, 30 writes and six proof submissions per minute. It caps workspace writes at 512,000 bytes and 20 projects. The server permits two queued or running proofs and 24 proof jobs per hour, with bounded run retention. Worker checks have a 120-second timeout and a 3,072 MB Lean limit.
- Monitor Compose health and structured worker completion logs for queue delays, execution time, failure status and exit codes. The Developer console provides per-run details. A worker restart rechecks interrupted jobs. For a stuck account, check its logs before restarting only its worker. Back up the account directory after stopping the services. Access key rotation requires replacing the relevant digest with a fresh random key digest and restarting the gateway.
- Run `node scripts/release-check.mjs` on a full clone. It checks reachable Git blobs and commit text for common credential patterns and sensitive paths, then summarizes the licenses reported by both npm lockfiles. It does not inspect unreachable objects, classify arbitrary private data or replace manual review. The dependency licenses include MIT, Apache, ISC, BSD, OFL, CC BY and LGPL terms. Keep the corresponding notices with redistributed software. Lean, Mathlib, dependencies, fonts and base images retain their own licenses. The MIT file covers LeanMath's original work.

See [testing](testing.md) for the reproducible failure and load checks.
