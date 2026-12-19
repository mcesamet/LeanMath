import { compile, defaultStep, auditReports } from "./algorithm.ts";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { bayesGraph, preset } from "./circuit.ts";
const cases = [
  [0.48, 0, 0],
  [12, 6, 0.5],
  [4, 3],
  [0.25, 0.8, 0.2],
  [0, 1, 0],
  [0.3, 3],
  [0.25],
  [0.1],
];
const steps = ["flip", "both", "either", "every", "anyOf", "blend"].map(
  defaultStep,
);
let failed = false;
function check(input) {
  const p = spawnSync("lean", ["-j2", "-M3072", "--stdin"], {
    input,
    encoding: "utf8",
    timeout: 120000,
    env: {
      ...process.env,
      LEAN_PATH: readFileSync(".leanpath", "utf8").trim(),
    },
  });
  return p;
}
for (const [i, args] of cases.entries()) {
  const input = compile({
    model: Math.min(6, i),
    args,
    steps: i === 7 ? [defaultStep("anyOf")] : steps,
  });
  const p = check(input);
  console.log(i, p.status, p.stdout.trim().slice(-1100), p.stderr.slice(-200));
  if (
    p.status !== 0 ||
    !auditReports(input, p.stdout).ok ||
    /sorry/.test(p.stdout)
  ) {
    failed = true;
    console.log(input);
  }
}
for (const circuit of [
  bayesGraph(),
  preset("mixture"),
  preset("reliability"),
]) {
  const input = compile({ model: 7, args: [], circuit });
  const p = check(input);
  console.log("Graph:", p.status, p.stdout.trim().slice(-700));
  if (
    p.status !== 0 ||
    !auditReports(input, p.stdout).ok ||
    /sorry/.test(p.stdout)
  ) {
    failed = true;
    console.log(input);
  }
}
const invalid = compile({ model: 6, args: [0.5], steps: [] }).replace(
  "output.fast = (1/2",
  "output.fast = (1/3",
);
assert.ok(invalid.includes("output.fast = (1/3"));
const rejected = check(invalid);
assert.equal(rejected.status, 1, "Expected Lean to reject the false theorem");
assert.match(rejected.stdout, /decide|false/i);
// A false intermediate result must fail even with a correct final answer.
const broken = compile({ model: 7, args: [], circuit: bayesGraph() }).replace(
  "g3.fast = (4/7",
  "g3.fast = (5/7",
);
assert.ok(
  broken.includes("g3.fast = (5/7") && broken.includes("output.fast = (4/7"),
);
const intermediate = check(broken);
assert.equal(intermediate.status, 1);
assert.match(intermediate.stdout, /decide|false/i);
if (failed) process.exit(1);
console.log(
  "Verified all eight models and rejected false intermediate and final equalities.",
);
