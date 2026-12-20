import {
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  mkdtempSync,
  rmdirSync,
  readdirSync,
  unlinkSync,
  existsSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { compile, normalize, version, auditReports } from "./algorithm.ts";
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
const workerHash = digest(readFileSync("worker.mjs"));
const runtime = {
  workerHash,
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
// Fixed source files from this image, never runtime data or environment variables.
put("implementation.json", {
  audit: JSON.parse(readFileSync("references.json", "utf8")),
  blueprints: digest(readFileSync("LeanMath/Blueprints.lean")),
  compiler,
  library,
  workerHash,
  files: Object.fromEntries(
    [
      "worker.mjs",
      "algorithm.ts",
      "circuit.ts",
      "LeanMath/Engine.lean",
      "LeanMath/Blueprints.lean",
      "LeanMath/References.lean",
      "LeanMath/Histories.lean",
      "LeanMath/Recovery.lean",
      "LeanMath/TwoSided.lean",
      "LeanMath/Limits.lean",
      "LeanMath/Bell.lean",
      "LeanMath/Gas.lean",
      "LeanMath/Trials.lean",
      "LeanMath/Vortex.lean",
      "LeanMath/Sampling.lean",
      "LeanMath/Pilot.lean",
      "LeanMath/Foundations.lean",
      "LeanMath/Kinetic.lean",
      "LeanMath/Virial.lean",
      "LeanMath/Readout.lean",
      "LeanMath/Channels.lean",
      "LeanMath/Instability.lean",
      "LeanMath/Certainty.lean",
      "LeanMath/Stopping.lean",
      "LeanMath/Isolation.lean",
      "LeanMath/SideInfo.lean",
      "LeanMath/Horizon.lean",
    ].map((f) => [f, readFileSync(f, "utf8")]),
  ),
});
pulse();
setInterval(pulse, 5000);
async function verify(source, id, result) {
  const scratch = mkdtempSync("/tmp/leanmath-");
  const file = scratch + "/Proof.lean";
  writeFileSync(file, source);
  try {
    return await new Promise((resolve, reject) => {
      const command = ["/opt/lean/bin/lean", "-j2", "-M3072", file];
      result.command = command;
      const ps = spawn(command[0], command.slice(1), {
        env: { ...process.env, LEAN_PATH: leanPath },
        stdio: ["ignore", "pipe", "pipe"],
      });
      let log = "",
        reason = "";
      ps.once("spawn", () => {
        result.events.push({
          at: Date.now(),
          step: "Started Lean",
          detail: "PID " + ps.pid,
        });
        put(id + ".json", result);
      });
      let published = 0;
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
          if (Date.now() - published >= 300) {
            published = Date.now();
            result.log = log.slice(0, 10000);
            put(id + ".json", result);
          }
          if (log.length > 40000) end("Diagnostic limit exceeded.");
        });
      ps.on("error", reject);
      ps.on("close", (code, signal) => {
        result.exitCode = code;
        result.events.push({
          at: Date.now(),
          step: "Lean exited",
          detail: signal || "Exit code " + code,
        });
        clearTimeout(timeout);
        clearInterval(cancel);
        const {
          reports,
          axioms,
          ok: complete,
          missing,
          forbidden,
        } = auditReports(source, log);
        const ok =
          code === 0 && !reason && complete && !/sorry|admit|error:/i.test(log);
        if (!reason && code === 0 && !complete)
          log +=
            "\nMissing reports " +
            missing.join(", ") +
            " / unexpected axioms " +
            forbidden.join(", ");
        result.events.push({
          at: Date.now(),
          step: "Audited declarations",
          detail:
            Object.keys(reports).length +
            " reports · " +
            missing.length +
            " missing · " +
            forbidden.length +
            " unexpected axioms",
        });
        resolve({
          status:
            reason === "Cancelled" ? "cancelled" : ok ? "verified" : "failed",
          axioms,
          reports,
          log: (reason || log || "Lean stopped with exit code " + code).slice(
            0,
            10000,
          ),
        });
      });
    });
  } finally {
    unlinkSync(file);
    rmdirSync(scratch);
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
    events: [
      { at: job.created, step: "Queued" },
      { at: start, step: "Worker accepted job" },
    ],
    ...runtime,
  };
  try {
    const input = normalize(job.input);
    result.events.push({
      at: Date.now(),
      step: "Normalized inputs",
      detail: "Model " + input.model,
    });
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
    result.events.push({
      at: Date.now(),
      step: "Generated Lean and matched fingerprints",
      detail: source.split("\n").length + " lines",
    });
    Object.assign(result, { input, hash, source, status: "running" });
    put(id + ".json", result);
    Object.assign(result, await verify(source, id, result));
  } catch (e) {
    result.status = "failed";
    result.log = e.message;
  }
  result.finish = Date.now();
  if (existsSync(dir + "/" + id + ".cancel")) {
    result.status = "cancelled";
    unlinkSync(dir + "/" + id + ".cancel");
  }
  result.events.push({
    at: result.finish,
    step: result.status,
    detail: result.finish - start + " ms",
  });
  put(id + ".json", result);
  console.log(
    JSON.stringify({
      job: id,
      status: result.status,
      elapsedMs: result.finish - start,
      waitMs: start - job.created,
      exitCode: result.exitCode,
    }),
  );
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
