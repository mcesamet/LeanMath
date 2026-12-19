# Algorithm Verifier and GPT-6.3 Astra

![Five verified node obligations and the Bayes update](verifier.png)

## Inspect a calculation

Open a project in **Algorithm verifier**. From a probability graph, select a node and choose **Inspect proof**. This saves the draft and opens that node in the verifier. Choose **Edit node** to return to the same selection. From a model or pipeline, use **Open verifier** or **Save and verify**. The **Verify in Lean** button starts a formal run.

The offline worker checks a complete generated Lean file. Numerical checks and AI reviews cannot grant a proof badge. A change of mathematical inputs, compiler, Lean library or dependency manifest requires a matching new run. After upgrading from 0.3, verify existing projects again to produce the additional evidence.

| View | What to inspect |
| --- | --- |
| Dependency graph | Select nodes and follow connecting lines. Scroll a large graph to reach additional branches. |
| Proof trace | Filter by theorem, status or node name. Use **Issues** to isolate failures. |
| Proof | Inspect the rule, input fractions, result, dependencies, shared expressions and axioms. |
| Lean source | Inspect the declaration, location and proof term or expand the full numbered file. |
| Diagnostics | Follow input failures and Lean errors back to a node. Inspect worker output and identify stale runs. |
| Proof history | Compare earlier inputs and fingerprints. Download a record or the exact source used by a run. |

**Trace** exports the current inspection as JSON. **Lean** exports the generated certificate. Recheck it with the [replay instructions](testing.md). The source is a proof script. Trace steps follow generated declarations and their dependencies, with no claim to record every internal tactic state.

### A worked example

Open the [Bayesian graph](creator.md) and run Lean. The three inputs, Bayes update and final output produce five obligations. In **Bayes update**, inspect evidence 7/20 and posterior 4/7. The generated theorem `check_g3` uses `Event.sound` for equivalence and bounds and `decide +kernel` for the exact fraction. The result uses `certificate`. Try setting both likelihoods to zero in a copy. The update becomes invalid, the result is blocked, and submission stops until the evidence is positive.

Only the subgraph feeding the result enters the proof. An unused branch has no formal status. A failed or incomplete run never awards partial verification. A pipeline has an obligation per stage and one for the final output. Built-in models use the single theorem specific to that model. Independence, data quality and model fit remain your assumptions.

## Optional AI assistance

The proof worker operates without an API key. On a trusted single-user machine, open **Workspace settings** or the **Astra** tab in the Creator or verifier. Enter a project-scoped [OpenAI API key](https://platform.openai.com/api-keys) and choose **Load key locally**. Loading checks the key format only. The first request determines model access. Do not put a real key in a project, example, test, repository or chat.

- **Creator → Astra** takes a question and the current node operations, values and connection indices. Describe a calculation and choose **Propose graph**. Review the suggested nodes and locally computed result. **Apply as draft** replaces the editable graph and supports Undo. Save and verify it before relying on the result.
- **Verifier → Astra** includes the selected obligation, inputs, formula, proof snippet and relevant diagnostics. Use **Ask Astra** to request an explanation or suggested correction. Review mode cannot edit the graph.
- Inspect **Context sent with your question** before sending. The Studio server makes one request to the [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create/) with [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra), structured output, `store: false` and a maximum of 1,800 output tokens. No model-generated Lean, script or tool command executes. Local validation rejects unsupported operations, cycles, disconnected designs and invalid probabilities.
- API use is billed separately from ChatGPT. The default Studio guard allows three attempts per rolling five hours. Each slot returns five hours after its request. Failures count and there are no automatic retries. The local counter does not change provider credits, rate limits or billing. Only timestamps are written to `local/workspace/assistant-usage.json`.
- The Studio process keeps one shared key in memory for at most five hours. Use **Disconnect** when finished. Restarting Studio clears the key. Closing a tab does not disconnect it. The local budget persists across restarts. See [security and privacy](../SECURITY.md).

An unavailable key, provider timeout or rejected suggestion leaves the saved project unchanged. If the provider denies access, check API project permissions and usage. All verification features work offline after installation.
