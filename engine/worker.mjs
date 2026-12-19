import {
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  readdirSync,
  unlinkSync,
  existsSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { compile, normalize, version } from "./algorithm.ts";
const dir = "/records";
const read = (f) => JSON.parse(readFileSync(dir + "/" + f, "utf8"));
function put(f, value) {
  const dest = dir + "/" + f;
  writeFileSync(dest + ".partial", JSON.stringify(value));
  renameSync(dest + ".partial", dest);
}
const digest = (s) => createHash("sha256").update(s).digest("hex");
const library = digest(readFileSync("LeanMath/Engine.lean"));
const compiler = digest(
  Buffer.concat([readFileSync("algorithm.ts"), readFileSync("circuit.ts")]),
);
const manifest = digest(readFileSync("lake-manifest.json"));
const runtime = {
  version,
  library,
  compiler,
  manifest,
  lean: readFileSync("lean-toolchain", "utf8").trim(),
};
const leanPath = readFileSync(".leanpath", "utf8").trim();
function pulse() {
  put("health.json", { ...runtime, time: Date.now() });
}
mkdirSync(dir, { recursive: true });
pulse();
setInterval(pulse, 5000);
async function verify(source, id) {
  const file = "/tmp/Proof.lean";
  writeFileSync(file, source);
  try {
    return await new Promise((resolve, reject) => {
      const ps = spawn("/opt/lean/bin/lean", ["-j2", "-M3072", file], {
        env: { ...process.env, LEAN_PATH: leanPath },
        stdio: ["ignore", "pipe", "pipe"],
      });
      let log = "",
        reason = "";
      const end = (why) => {
        reason = why;
        ps.kill("SIGKILL");
      };
      const timeout = setTimeout(
        () => end("Exceeded the 120 second time limit."),
        120000,
      );
      const cancel = setInterval(() => {
        if (existsSync(dir + "/" + id + ".cancel")) end("Cancelled");
      }, 400);
      for (const stream of [ps.stdout, ps.stderr])
        stream.on("data", (d) => {
          log += d.toString();
          if (log.length > 40000) end("Diagnostic limit exceeded.");
        });
      ps.on("error", reject);
      ps.on("close", (code) => {
        clearTimeout(timeout);
        clearInterval(cancel);
        const report = log.match(/depends on axioms:\s*\[([^\]]*)\]/);
        const axioms = report
          ? report[1]
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
        const allowed = axioms.every((s) =>
          ["propext", "Classical.choice", "Quot.sound"].includes(s),
        );
        const ok =
          code === 0 &&
          !reason &&
          allowed &&
          (report || log.includes("does not depend on any axioms")) &&
          !/sorry|admit|error:/i.test(log);
        resolve({
          status:
            reason === "Cancelled" ? "cancelled" : ok ? "verified" : "failed",
          axioms,
          log: (reason || log || "Lean stopped with exit code " + code).slice(
            0,
            10000,
          ),
        });
      });
    });
  } finally {
    unlinkSync(file);
  }
}
async function run(job, id) {
  const start = Date.now();
  const result = {
    id,
    project: job.project,
    key: job.key,
    created: job.created,
    start,
    ...runtime,
  };
  try {
    const input = normalize(job.input);
    const source = compile(input);
    const hash = digest(source);
    if (
      job.key !== digest(JSON.stringify(input)) ||
      job.hash !== hash ||
      job.library !== library ||
      job.compiler !== compiler
    )
      throw Error(
        "Job and compiler disagree. Refresh the workspace and rebuild the engine.",
      );
    Object.assign(result, { input, hash, source, status: "running" });
    put(id + ".json", result);
    Object.assign(result, await verify(source, id));
  } catch (e) {
    result.status = "failed";
    result.log = e.message;
  }
  result.finish = Date.now();
  if (existsSync(dir + "/" + id + ".cancel")) {
    result.status = "cancelled";
    unlinkSync(dir + "/" + id + ".cancel");
  }
  put(id + ".json", result);
  console.log(id, result.status, result.finish - start + "ms");
}
const finished = new Set();
async function loop() {
  const files = readdirSync(dir).filter((f) => /^[a-f0-9-]{36}\.json$/.test(f));
  const pending = [];
  for (const f of files) {
    if (finished.has(f)) continue;
    try {
      const j = read(f);
      if (j.id + ".json" !== f || !["queued", "running"].includes(j.status))
        finished.add(f);
      else pending.push(j);
    } catch (e) {
      console.error("Unreadable queue entry", f);
    }
  }
  pending.sort((a, b) => a.created - b.created);
  for (const j of pending) {
    if (existsSync(dir + "/" + j.id + ".cancel")) {
      put(j.id + ".json", { ...j, status: "cancelled", finish: Date.now() });
      unlinkSync(dir + "/" + j.id + ".cancel");
      continue;
    }
    await run(j, j.id);
  }
}
console.log("LeanMathEngine", runtime);
for (;;) {
  try {
    await loop();
  } catch (e) {
    console.error("Queue error", e.message);
  }
  await new Promise((r) => setTimeout(r, 1100));
}
