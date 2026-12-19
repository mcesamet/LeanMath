import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

// Build-time audit of the fixed library. No browser or project text reaches Lean.
const modules = ["Engine", "Blueprints", "References"];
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
  "import LeanMath.References\n" +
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
