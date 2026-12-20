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
import LeanMath.Kinetic
import LeanMath.Instability
import LeanMath.Channels
import LeanMath.Certainty
import LeanMath.Stopping
import LeanMath.Isolation
import LeanMath.SideInfo
import LeanMath.Horizon
open LeanMath
example : Horizon.best (List.replicate 98 true) 100 = 99/199 := Horizon.hundred.1
example (h : List Bool) : 0 < Horizon.mass Histories.laplace (h ++ [false]) :=
  (Horizon.still_open h false).1
example : Filter.Tendsto (fun m => Horizon.block 1 m) Filter.atTop (nhds (1/2:ℝ)) := by
  have h := Horizon.fixed_shape 1 (by decide)
  norm_num at h
  exact h
example : Certainty.gumbel 0 = (Real.exp 1)⁻¹ := Certainty.center
example : 1 - 1/2 ≤ Certainty.slow (Real.exp 1 - 1) := by
  rw [Certainty.slow_inverse (by linarith [Real.one_le_exp (show (0:ℝ) ≤ 1 by norm_num)]) (by norm_num)]
  norm_num
example : Real.exp (-1) ≤ Stopping.value (Stopping.records 1 (98+1)) :=
  (Stopping.secretary_finite 98).choose_spec.2.2.1
example (φ : ℝ) : ¬ ∃ t, SideInfo.Resolves φ t (3/4) := by
  rw [SideInfo.optimal_noise]; exact lt_irrefl _
example : SideInfo.Recoverable SideInfo.observed 2 :=
  (SideInfo.motion_bits 2).1.mpr le_rfl
example : Filter.Tendsto (Isolation.scale 0) Filter.atTop (nhds (1:ℝ)) := by
  simpa using Isolation.scale_limit 0
def counts (hits : Bool → Bool → Bool → Bool → ℕ) : List ℕ := do
  let i ← [false,true]
  let j ← [false,true]
  let a ← [false,true]
  let b ← [false,true]
  return hits i j a b
example : Kinetic.offset (1/2,0) (1/2) = 3/8 := by
  norm_num [Kinetic.offset, Sampling.pulse, Sampling.ramp, Kinetic.amplitude,
    Pilot.norm2, Vortex.radius, max_def]
example : Kinetic.allowance (1/2,0) = 9/4 := by
  rw [Kinetic.allowance, Kinetic.gap _ (by norm_num [Pilot.norm2,Vortex.radius])]
  norm_num [Pilot.norm2,Vortex.radius]
example (t : ℝ) : ∃! u : Pilot.Path, Pilot.Guided u ∧ u t = (1,0) :=
  Pilot.unique _ (by norm_num [Pilot.norm2,Vortex.radius]) t
example (x : ℝ) : Virial.weight Readout.trap Readout.rational.A x = -2 :=
  Readout.calibration x
example (B : ℝ) (h : 100 ≤ B) :
    (∫ x in -B..B, Instability.penalty 100 x) ≤
      99/100^2 * (∫ x in -B..B, Instability.packet 100 x ^2) :=
  (Instability.ratio 100 B (by norm_num) h).2
example (k : ℝ) : Channels.Match (Channels.pair k) Channels.reference :=
  (Channels.sharp k).1
example (t x : ℝ) :
    Channels.K (Channels.resting Channels.ringWeight t x) () <
      ∑ i, Channels.ρ (Channels.moving Channels.ringWeight 1 t x i) *
        (Channels.v (Channels.moving Channels.ringWeight 1 t x i) ())^2 :=
  ((Channels.ring_counterexample t).2 x).2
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
