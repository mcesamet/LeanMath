# Reproducible setup

Use a private checkout and run the commands from its root. Record `git rev-parse HEAD` for replay. The images use Node 24.24.0 and Lean 4.37.0. The project manifest pins Mathlib and transitive Lean dependencies. Use the checked-in npm lockfiles with `npm ci`. Building from scratch requires network access and several gigabytes for Docker layers.

## Linux

Use an x86-64 machine with Git, Docker Engine and Docker Compose v2. Create the data directories before starting Docker.

```sh
mkdir -p local/workspace/engine
docker compose config --quiet
docker compose up --build -d --wait
docker compose ps
docker compose exec -T engine node --experimental-strip-types --input-type=module < engine/smoke.mjs
```

The services write as UID 1000. If your UID differs, grant UID 1000 access to these two directories using your host's permissions or ACL tools. Do not make your home directory world writable.

## macOS

Use Docker Desktop in Linux container mode. Allow access to the checkout. On Intel Macs follow the Linux commands. On Apple Silicon the pinned Lean archive targets x86-64. Enable amd64 emulation and use the following commands in the same shell. Building and running proofs under emulation can be slower. Native ARM builds have not been tested.

```sh
export DOCKER_DEFAULT_PLATFORM=linux/amd64
mkdir -p local/workspace/engine
docker compose up --build -d --wait
docker compose ps
docker compose exec -T engine node --experimental-strip-types --input-type=module < engine/smoke.mjs
```

## Windows

Start Docker Desktop in Linux container mode. Use **Build Studio.cmd** on the first run or after edits. Use **Open Studio.cmd** for subsequent starts, **Stop Studio.cmd** to stop and **Lean Terminal.cmd** for the prepared portable environment. The private source checkout does not include portable binaries. Use Docker for a fresh checkout.

## Verify and stop

Open [Studio](http://127.0.0.1:3210), click **Try Bayes**, then **Verify in Lean**. The verifier should report five checked obligations and a posterior of 4/7. No model key is needed. Stop the regular stack with `docker compose down`. Data stays under `local/workspace`. For a separate demo with sign-in, use the [demo guide](release.md).
