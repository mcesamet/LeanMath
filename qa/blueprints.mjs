import { blueprints, preview, laws } from "../studio/lib/blueprints.ts";
import { auditReports } from "../studio/lib/algorithm.ts";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
const jobs = blueprints.map((b, i) => ({
  b,
  ns: "LeanMath.Example" + i,
  source: preview(b.input).source,
}));
const lemmas = Object.values(laws);
const reports = lemmas
  .map((n) => "#print axioms LeanMath.Blueprints." + n)
  .join("\n");
const batch =
  "import LeanMath.Blueprints\n" +
  reports +
  "\n" +
  jobs
    .map(({ ns, source }) =>
      source
        .replace("import LeanMath.Engine", "")
        .replaceAll("LeanMath.Generated", ns),
    )
    .join("\n");
const r = spawnSync(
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
  { input: batch, encoding: "utf8", timeout: 240000 },
);
if (r.error) throw r.error;
if (r.status !== 0)
  throw Error(
    r.stderr +
      "\n" +
      r.stdout
        .split("\n")
        .filter((l) => !/depends on axioms/.test(l))
        .join("\n"),
  );
for (const n of lemmas) {
  const check = auditReports(
    "#print axioms certificate",
    r.stdout.replaceAll(
      "'LeanMath.Blueprints." + n + "'",
      "'LeanMath.Generated.certificate'",
    ),
  );
  assert.ok(check.ok, n + JSON.stringify(check));
}
console.log("Checked " + lemmas.length + " reusable lemmas.");
let total = 0;
for (const { ns, source, b } of jobs) {
  const audit = auditReports(
    source,
    r.stdout.replaceAll(ns + ".", "LeanMath.Generated."),
  );
  assert.ok(audit.ok, b.id + JSON.stringify(audit));
  total += Object.keys(audit.reports).length;
}
console.log(
  "Lean accepted " +
    total +
    " declarations across " +
    jobs.length +
    " blueprints with allowed axioms.",
);
