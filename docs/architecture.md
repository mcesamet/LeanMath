# LeanMathEngine architecture

## Processing a saved project

```mermaid
flowchart LR
  A[Studio editor] --> B[Model validation]
  B --> C[Reference and optimized previews]
  B --> D[Workspace API]
  D --> E[(Local workspace)]
  E --> F[Proof queue API]
  F --> G[(Job directory)]
  G --> H[Isolated worker]
  H --> I[Lean kernel and Mathlib]
  I --> G
  G --> J[Evidence checks]
  J --> A
```

Studio and the worker share the compiler implementation. The engine image contains a prebuilt Lean library and the Mathlib modules used in its proofs. The worker has no network, a read-only root filesystem, a temporary filesystem for generated code and a writable records directory. The Studio server mounts the parent workspace and listens on loopback via Docker. Browser clients never need a Docker socket.

## Components

| Path | Role |
| --- | --- |
| `studio/components/Studio.tsx` | Project navigation, editing, task tracking and revision-aware status filters |
| `studio/components/Canvas.tsx` | Controlled graph editor, inspector, trace, optimization plan and direct proof submission |
| `studio/lib/circuit.ts` | Graph validation, exact evaluation, canonical dependency order and lowering into Lean event definitions |
| `studio/components/Engine.tsx` | Step editor, exact trace, numerical comparison, certificate controls and history |
| `studio/lib/models.ts` | Model catalog, numerical implementations and diagnostic checks |
| `studio/lib/algorithm.ts` | Validated operations, rational evaluator, algebraic rewrites and Lean source generator |
| `studio/lib/evidence.ts` | Shared matching rules for the dashboard and verifier |
| `studio/lib/store.ts` | JSON workspace persistence with optimistic revision checks and atomic replacement |
| `engine/worker.mjs` | Serial execution, cancellation, time limits, axiom checks and record persistence |
| `Project/LeanMath/Engine.lean` | General equivalence theorems and the proof-carrying event structure |
| `Project/LeanMath/Probability.lean` | Separate finite distribution library, conditioning, moments and exact binomial dynamic programming |

## Event programs

A pipeline starts with probability x. Each of up to 16 instructions consumes the preceding result. Inputs are JSON numbers. Lean receives the rational encoding of the saved number’s decimal representation. Digits lost before serialization cannot be recovered. Each repeat accepts 1 through 64 trials. A 512-bit denominator limit bounds interactive computation.

| Operation | Reference | Optimized expression |
| --- | --- | --- |
| Complement | 1 − x | 1 − x |
| Independent intersection | xy | xy |
| Independent union | x + y − xy | x + (1 − x)y |
| Weighted mixture | wx + (1 − w)y | y + w(x − y) |
| All trials succeed | Product of n identical probabilities | xⁿ |
| At least one succeeds | Complement of n successive failures | 1 − (1 − x)ⁿ |

Independence is an input assumption for products and repeated trials. For dependent observations, provide an appropriate conditional model. The mixture weight multiplies the previous result. Cost estimates count scalar arithmetic under binary powering and exclude integer size, allocation and fraction reduction.

## Proof explorer and assistant

The compiler emits a theorem for each connected graph node or event stage and the final certificate. The worker requires a complete axiom report. Studio checks that report again when matching records. The proof explorer maps canonical declaration names and source lines back to the saved node identifiers. A graph with missing inputs remains inspectable before it can compile.

The Studio-only assistant endpoint accepts local session actions and explicit requests. It sends structured requests to a fixed API endpoint and accepts a bounded probability graph or a text review. It cannot set a verification state. See [the verifier guide](verifier.md).

## API and evidence

- `PUT /api/workspace` accepts a complete workspace at its current revision. Stale edits return HTTP 409. Reload before retrying.
- `GET /api/engine` returns the workspace revision and verified project IDs. The dashboard only applies a summary matching its own revision.
- `GET /api/engine?project=ID` returns worker health, queue depth, the normalized input key and twelve recent records. Earlier inputs are marked as previous versions.
- `POST /api/engine` accepts JSON with action `submit`, project ID in `project` and current `rev`. For action `cancel`, add the job `id`. Writes require the `X-LeanMath: studio` header. The server reads the model from the saved project.

The queue coalesces active duplicates and limits active requests to 12. A single worker processes the oldest job first and rechecks interrupted work on restart. The worker regenerates Lean source, checks hashes and invokes Lean without a shell. A run has a 120-second timeout, a 3,072 MB Lean memory parameter and bounded diagnostics. Cancellation is cooperative between the worker and the queue.

A passing run requires a zero Lean exit status, an axiom report for every generated theorem and no disallowed proof placeholders. Allowed Lean axioms are `propext`, `Classical.choice` and `Quot.sound`. The UI compares the normalized input, source, library, compiler, release and manifest fingerprints. It takes the newest matching attempt in the recent history. A failed or cancelled retry cannot inherit an earlier success. Renaming a project or editing notes leaves its mathematical input unchanged.

The results are local records, not signed attestations. A person with filesystem access could modify them. Replay exported source in a trusted checkout before relying on it externally. Up to 40 recent records are retained per project during normal submissions. Export important runs to preserve them.
