import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

// Build-time audit of the fixed library. No browser or project text reaches Lean.
const modules = [
  "Engine",
  "Blueprints",
  "References",
  "Histories",
  "Recovery",
  "TwoSided",
  "Limits",
  "Bell",
  "Gas",
  "Trials",
  "Vortex",
  "Sampling",
  "Pilot",
  "Foundations",
  "Kinetic",
  "Virial",
  "Readout",
  "Channels",
  "Instability",
  "Certainty",
  "Stopping",
  "Isolation",
  "SideInfo",
  "Horizon",
];
const declarations = [];
const hashes = {};
for (const mod of modules) {
  const file = "LeanMath/" + mod + ".lean";
  const source = readFileSync(file, "utf8");
  hashes[file] = createHash("sha256").update(source).digest("hex");
  let ns = "";
  for (const line of source.split(/\r?\n/)) {
    if (line === "namespace Event") ns = "Event.";
    if (line === "end Event") ns = "";
    const name = line.match(/^theorem (\w+)\b/)?.[1];
    if (name) declarations.push("LeanMath." + mod + "." + ns + name);
  }
}
const program =
  modules.map((mod) => "import LeanMath." + mod + "\n").join("") +
  declarations.map((n) => "#print axioms " + n).join("\n");
const run = spawnSync("lean", ["-j2", "-M6144", "--stdin"], {
  env: { ...process.env, LEAN_PATH: readFileSync(".leanpath", "utf8").trim() },
  encoding: "utf8",
  input: program,
  timeout: 180000,
});
if (run.error) throw run.error;
assert.equal(run.status, 0, run.stdout + run.stderr);
const reports = {};
for (const [, name, raw] of run.stdout.matchAll(
  /'([\w.]+)'\s+(?:depends on axioms:\s*\[([^\]]*)\]|does not depend on any axioms)/g,
)) {
  const list = raw ? raw.split(",").map((s) => s.trim()) : [];
  assert.ok(
    list.every((a) =>
      ["propext", "Classical.choice", "Quot.sound"].includes(a),
    ),
    name + " " + list,
  );
  reports[name] = list;
}
for (const name of declarations) assert.ok(Object.hasOwn(reports, name), name);
assert.ok(declarations.includes("LeanMath.References.determinism"));
assert.ok(declarations.includes("LeanMath.References.succession"));
for (const result of [
  "Histories.laplace_ambiguity",
  "Histories.no_countable_realization",
  "TwoSided.branching",
  "Recovery.laplace_recovery",
  "TwoSided.equivalence",
  "TwoSided.return_iff",
  "TwoSided.unique_history",
  "Limits.no_revisits",
  "Limits.reversible_laplace",
  "Bell.no_local_model",
  "Bell.projection_check",
  "Bell.boundary",
  "Bell.exact_table",
  "Gas.replay",
  "Gas.half_life_equivalence",
  "Trials.hensen",
  "Trials.attainable",
  "Vortex.schrodinger",
  "Vortex.nonlocality",
  "Pilot.unique",
  "Pilot.identifiability",
  "Foundations.reverse_verdict",
  "Kinetic.peak_iff",
  "Kinetic.recover",
  "Kinetic.demo_split",
  "Virial.physical_window",
  "Readout.certify",
  "Readout.readout_iff",
  "Readout.lower_bound",
  "Instability.arbitrarily_small",
  "Channels.scalar_cap_iff",
  "Channels.mode_free",
  "Channels.ring_counterexample",
  "Channels.sharp",
  "Channels.spread",
  "Certainty.diffuse_iff",
  "Certainty.curvature",
  "Certainty.pair_phase",
  "Stopping.odds_bound",
  "Stopping.secretary_finite",
  "Isolation.no_isolate",
  "SideInfo.fixed_width",
  "SideInfo.optimal_noise",
  "Horizon.deterministic_iff",
  "Horizon.fixed_shape",
  "Horizon.hundred",
  "Horizon.pair_iff",
  "Horizon.still_open",
]) {
  assert.ok(declarations.includes("LeanMath." + result));
}
console.log(
  "Lean library audit passed for " + declarations.length + " declarations",
);
writeFileSync(
  "references.json",
  JSON.stringify({
    hashes,
    reports,
    toolchain: readFileSync("lean-toolchain", "utf8").trim(),
  }),
);
