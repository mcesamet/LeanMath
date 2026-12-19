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
