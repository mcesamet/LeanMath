import {
  references,
  declaration,
  laplaceExample,
} from "../studio/lib/references.ts";
import { preview } from "../studio/lib/blueprints.ts";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const readWorker = (path) =>
  execFileSync("docker", ["compose", "exec", "-T", "engine", "cat", path], {
    encoding: "utf8",
  });
const bundle = JSON.parse(readWorker("/records/implementation.json"));
const needed = new Set(references.flatMap((r) => r.proofs));
for (const [file, hash] of Object.entries(bundle.audit.hashes)) {
  assert.equal(bundle.files[file], readWorker(file));
  assert.equal(
    createHash("sha256").update(bundle.files[file]).digest("hex"),
    hash,
  );
}
for (const name of needed) {
  const d = declaration(bundle, name);
  assert.ok(d, name);
  assert.ok(
    d.axioms.every((a) =>
      ["propext", "Classical.choice", "Quot.sound"].includes(a),
    ),
  );
}
assert.equal(needed.size, Object.keys(bundle.audit.reports).length);
const example = preview(laplaceExample(98, 0).input);
assert.equal(example.exact, "99/100");
const log = execFileSync(
  "docker",
  [
    "compose",
    "exec",
    "-T",
    "engine",
    "sh",
    "-ec",
    'export LEAN_PATH="$(cat .leanpath)"; lean -j2 -M3072 --stdin',
  ],
  { input: example.source, encoding: "utf8", timeout: 120000 },
);
assert.match(log, /LeanMath\.Generated\.certificate/);
console.log(
  "Checked " +
    needed.size +
    " installed declarations across " +
    references.length +
    " entries and replayed the Laplace instance.",
);

import { bellTable } from "../studio/lib/physics.ts";

// Compare the actual worker's enumerations with every displayed joint probability.
const physics = execFileSync(
  "docker",
  [
    "compose",
    "exec",
    "-T",
    "engine",
    "sh",
    "-ec",
    'export LEAN_PATH="$(cat .leanpath)"; lean -j2 -M3072 -DwarningAsError=true --stdin',
  ],
  {
    input: `import LeanMath.Limits
import LeanMath.Recovery
import LeanMath.Bell
import LeanMath.Gas
import LeanMath.Trials
open LeanMath
def counts (hits : Bool → Bool → Bool → Bool → ℕ) : List ℕ := do
  let i ← [false,true]
  let j ← [false,true]
  let a ← [false,true]
  let b ← [false,true]
  return hits i j a b
#eval counts Bell.hits
#eval counts Bell.localHits
example (p : Trials.Plan) : 1000000 * Trials.count p 245 [] 49 < 39078 * 4^245 := Trials.hensen p
example : Trials.count Trials.same 245 [] 49 = Trials.bound 245 49 := Trials.attainable _ _ _
example (n : ℕ) (s : Gas.State) (h : ℝ) :
    (Gas.step (-h))^[n] ((Gas.step h)^[n] s) = s := Gas.replay h s n
example : Bell.score (Bell.corr Bell.born) > 2 := by rw [Bell.quantum_score]; norm_num
example (T : TwoSided.Evolution ℝ) (h : TwoSided.Returns T) (x : ℝ) :
    ∃! u : ℤ → ℝ, u 0 = x ∧ TwoSided.History (T.atTime 1) u :=
  TwoSided.unique_history T h x
example (F : ℕ → ℕ) (b : ℕ → Bool) (r : ℝ → ℕ) :
    ¬ Histories.Realizes Histories.laplace F b r := Histories.no_countable_realization F b r
`,
    encoding: "utf8",
    timeout: 150000,
  },
);
const tables = physics
  .trim()
  .split(/\r?\n/)
  .map((line) => JSON.parse(line));
for (const [index, ticks, seeds] of [
  [0, 70, 20],
  [1, 50, 28],
]) {
  assert.deepEqual(
    tables[index].map((n) => n * (1400 / seeds)),
    bellTable(ticks).flatMap((row) => row.counts),
  );
}
console.log(
  "Both 16-cell tables agree with Lean. Dynamics and gas examples checked.",
);
