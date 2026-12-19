# Developer console

Open **Developer** in the Creator, Verifier or LeanMathEngine. This optional read-only view follows the current run. Choose **Run Lean** to save and submit a Creator draft or to replay the selected project’s current inputs in the engine. The run selector also lets you inspect an older receipt without changing your project.

![A Lean file and the process events for its five declarations](developer.png)

| File | What it shows |
| --- | --- |
| Certificate.lean | Generated preview or the exact source submitted by the worker for a selected run |
| input.json | The normalized mathematical input, without the visual layout |
| algorithm.ts | Model validation, source generation and axiom report checks |
| circuit.ts | Exact arithmetic, dependency ordering and graph lowering |
| LeanMath/Engine.lean | The proof library embedded in the worker image |
| worker.mjs | Process startup, timeouts, cancellation and evidence collection |
| brain.ts | Studio’s structured model adapter and graph validation |

Filter by a symbol such as `check_g3`, `posterior` or `spawn(`. Copy and download operate on the full file. Source inspection has a fixed file list. It cannot run shell commands or edit the worker. Implementation files come from the installed builds. Historical receipts retain their generated Lean source and identify mismatched or unknown worker builds.

The right panel shows queue depth and elapsed time, the actual Lean command and PID, bounded output, exit status and declaration audit. Times are measured from submission. Studio polls while a proof is pending. Short runs can finish between polls. Earlier versions did not capture process events, so run an older example again to populate the timeline.

[Watch a 21-second example](leanmath-demo.mp4) or [inspect the proof explorer](verifier.md).
