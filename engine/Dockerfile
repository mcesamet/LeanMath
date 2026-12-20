FROM node:24.24.0-bookworm-slim
ENV LEAN_VERSION=4.37.0 PATH="/opt/lean/bin:${PATH}" LEAN_NUM_THREADS=4
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates curl zstd && rm -rf /var/lib/apt/lists/*
RUN curl -fLsS --retry 4 -o /tmp/lean.tar.zst https://github.com/leanprover/lean4/releases/download/v4.37.0/lean-4.37.0-linux.tar.zst && \
    echo '7b808df6098591a7f3ce1d473e7a6d55043683fc9fb35242db744ce871f25a43  /tmp/lean.tar.zst' | sha256sum -c - && \
    mkdir -p /opt/lean && tar --zstd -xf /tmp/lean.tar.zst --strip-components=1 -C /opt/lean && rm /tmp/lean.tar.zst && lean --version
WORKDIR /proof
RUN chown node:node /proof
USER node
COPY --chown=node:node Project/lakefile.toml Project/lake-manifest.json Project/lean-toolchain ./
COPY --chown=node:node engine/fetch-pinned.mjs ./
RUN node fetch-pinned.mjs
RUN lake exe cache get Mathlib.Analysis.SpecialFunctions.Trigonometric.Basic Mathlib.Analysis.SpecialFunctions.Exp Mathlib.Data.Nat.Choose.Sum Mathlib.Tactic.Ring Mathlib.Tactic.Linarith Mathlib.Tactic.FieldSimp Mathlib.Tactic.NormNum Mathlib.Tactic.Positivity && rm -rf /home/node/.cache/mathlib

COPY --chown=node:node Project/LeanMath/Engine.lean LeanMath/Engine.lean
RUN lake build LeanMath.Engine && lake env printenv LEAN_PATH > .leanpath
COPY --chown=node:node Project/LeanMath/Blueprints.lean LeanMath/Blueprints.lean
RUN lake build LeanMath.Blueprints
RUN lake exe cache get Mathlib.Analysis.SpecialFunctions.Integrals.Basic && rm -rf /home/node/.cache/mathlib
COPY --chown=node:node Project/LeanMath/References.lean LeanMath/References.lean
RUN lake build LeanMath.References
COPY --chown=node:node Project/LeanMath/Histories.lean Project/LeanMath/Recovery.lean Project/LeanMath/TwoSided.lean LeanMath/
RUN lake build LeanMath.Histories LeanMath.Recovery LeanMath.TwoSided
COPY --chown=node:node Project/LeanMath/Limits.lean LeanMath/
RUN lake build LeanMath.Limits
COPY --chown=node:node Project/LeanMath/Bell.lean Project/LeanMath/Gas.lean LeanMath/
RUN lake build LeanMath.Bell LeanMath.Gas
COPY --chown=node:node Project/LeanMath/Trials.lean LeanMath/
RUN lake build LeanMath.Trials
COPY --chown=node:node Project/LeanMath/Vortex.lean Project/LeanMath/Sampling.lean Project/LeanMath/Pilot.lean Project/LeanMath/Foundations.lean Project/LeanMath/Kinetic.lean LeanMath/
RUN lake build LeanMath.Kinetic
COPY --chown=node:node Project/LeanMath/Virial.lean Project/LeanMath/Readout.lean Project/LeanMath/Channels.lean Project/LeanMath/Instability.lean LeanMath/
RUN lake build LeanMath.Channels LeanMath.Instability
COPY --chown=node:node Project/LeanMath/Certainty.lean Project/LeanMath/Stopping.lean Project/LeanMath/Isolation.lean Project/LeanMath/SideInfo.lean LeanMath/
RUN lake build LeanMath.Certainty LeanMath.Stopping LeanMath.Isolation LeanMath.SideInfo
COPY --chown=node:node Project/LeanMath/Horizon.lean LeanMath/
RUN lake build LeanMath.Horizon
COPY --chown=node:node engine/audit-library.mjs ./
RUN node audit-library.mjs
COPY --chown=node:node engine/worker.mjs studio/lib/algorithm.ts studio/lib/circuit.ts ./
ENV NODE_NO_WARNINGS=1
CMD ["node","--experimental-strip-types","worker.mjs"]