import { chromium } from "playwright";
import { provision } from "../demo/setup.mjs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdtempSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
const root = fileURLToPath(new URL("../local/qa/", import.meta.url));
mkdirSync(root, { recursive: true });
const tmp = mkdtempSync(join(root, "demo-")),
  port = 3229,
  origin = "http://127.0.0.1:" + port;
const keys = provision(["ada", "noether"], tmp, port, origin);
const file = join(tmp, "compose.json");
const compose = (...args) =>
  execFileSync(
    "docker",
    ["compose", "-p", "leanmath-test-demo", "-f", file, ...args],
    { stdio: "inherit" },
  );
if (
  process.env.GITHUB_ACTIONS === "true" &&
  process.env.RUNNER_ENVIRONMENT === "github-hosted"
) {
  execFileSync("sudo", [
    "chown",
    "-R",
    "1000:1000",
    join(tmp, "accounts.json"),
    join(tmp, "ada"),
    join(tmp, "noether"),
  ]);
}
let browser;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
try {
  compose("up", "-d", "--no-build", "--wait", "--wait-timeout", "120");
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || undefined,
    headless: true,
  });
  const pages = await Promise.all(
    keys.map(async (cred) => {
      const p = await browser.newPage({
        viewport: { width: 1400, height: 960 },
      });
      p.setDefaultTimeout(15000);

      await p.goto(origin);
      await p.getByLabel("Account").fill(cred.name);
      await p.getByLabel("Access key").fill(cred.key);
      await p.getByRole("button", { name: /Sign in/ }).click();
      await p.getByText("Try Bayes").waitFor();
      return p;
    }),
  );
  const [ada, other] = pages;
  assert.equal((await fetch(origin + "/api/engine")).status, 401);
  assert.equal((await ada.request.get(origin + "/api/brain")).status(), 403);
  await ada.getByText("Try Bayes").click();
  await ada.locator(".mathBlock").first().waitFor();
  assert.equal(await ada.locator(".exactRead").innerText(), "4/7");
  const api = "/api/engine?project=bayes-demo";
  assert.equal((await other.request.get(origin + api)).status(), 404);
  assert.equal(
    (await other.request.get(origin + "/api/engine").then((r) => r.json())).rev,
    "initial",
  );
  const snap = () => ada.request.get(origin + api).then((r) => r.json());
  await ada.getByRole("button", { name: "Verify in Lean" }).click();
  let running = false;
  for (let i = 0; i < 150; i++) {
    const row = (await snap()).history[0];
    if (row?.status === "running") {
      running = true;
      break;
    }
    if (row?.status === "verified") break;
    await wait(100);
  }
  assert.ok(running, "Expected an active proof before restarting worker");
  compose("restart", "-t", "0", "worker-ada");
  await ada
    .locator(".proofLabel")
    .filter({ hasText: "Lean verified" })
    .waitFor({ timeout: 150000 });
  const receipt = (await snap()).history[0];
  assert.equal(receipt.status, "verified");
  assert.equal(receipt.reports.certificate.includes("sorryAx"), false);
  assert.equal((await other.request.get(origin + api)).status(), 404);
  const statuses = await Promise.all(
    Array.from({ length: 24 }, () =>
      other.request.get(origin + "/api/engine").then((r) => r.status()),
    ),
  );
  assert.ok(statuses.every((x) => x === 200));
  await ada.getByRole("button", { name: "Sign out" }).click();
  await ada.getByLabel("Account").waitFor();
  assert.equal((await ada.request.get(origin + api)).status(), 401);
  console.log(
    "PASS authenticated demo, account isolation, one-click example, interrupted proof recovery, concurrent reads and sign-out",
  );
} finally {
  await browser?.close();
  compose("down");
}
