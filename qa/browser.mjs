import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const base = "http://127.0.0.1:3211";
const output = process.env.LEANMATH_TEST_OUTPUT || "../local/qa/results";
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 980 },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(15000);
const btn = (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
const shot = (name) =>
  page.screenshot({ path: join(output, name + ".png"), fullPage: true });
const verified = async () =>
  page
    .locator(".proofState")
    .getByText("Lean verified", { exact: true })
    .waitFor({ timeout: 145000 });
const verify = async () => {
  await btn("Verify in Lean");
  await verified();
};
const badge = (name, state) =>
  page.getByRole("button", { name: state + " · Inspect " + name, exact: true });
const project = "Signal reliability";
try {
  const summary = await page.request.get(base + "/api/engine");
  assert.equal(
    (await summary.json()).rev,
    "initial",
    "Only use an empty, isolated workspace",
  );
  await page.goto(base, { waitUntil: "networkidle" });
  await badge("Binomial distribution", "Numerical").waitFor();
  await page.emulateMedia({ colorScheme: "light" });
  const background = () =>
    page.locator("body").evaluate((el) => getComputedStyle(el).backgroundColor);
  const navText = () =>
    page
      .locator(".nav")
      .first()
      .evaluate((el) => getComputedStyle(el).color);
  const light = await background();
  const lightText = await navText();
  const otherTab = await context.newPage();
  await otherTab.goto(base, { waitUntil: "networkidle" });
  await btn("Switch to dark theme");
  const dark = await background();
  assert.notEqual(dark, light);
  assert.notEqual(await navText(), lightText);
  await otherTab
    .getByRole("button", { name: "Switch to light theme" })
    .waitFor();
  await otherTab.close();
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await background(), dark);
  await btn("Workspace settings");
  await btn("System");
  assert.equal(await background(), light);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.getByRole("button", { name: "Switch to light theme" }).waitFor();
  assert.equal(await background(), dark);
  await btn("Light");
  assert.equal(await background(), light);
  await btn("Dark");
  await btn("Projects");
  await shot("dashboard-dark");
  console.log("PASS light, dark, reload and live system theme changes");
  await btn("LeanMathEngine");
  await page.getByText("Worker ready", { exact: true }).waitFor();
  await verify();
  await btn("New event pipeline");
  await page.getByPlaceholder("Name your research project").fill(project);
  await btn("Create project");
  await page.getByText("7/16", { exact: true }).waitFor();
  await page
    .getByRole("combobox", { name: "Operation", exact: true })
    .selectOption("blend");
  await btn("Add step");
  await btn("Move up 3");
  await btn("Move down 2");
  await btn("Remove step 3");
  await btn("Open verifier");
  await verify();
  await btn("Open engine");
  await verified();
  const dl = page.waitForEvent("download");
  await btn("Export Lean");
  await (await dl).saveAs(join(output, "Certificate.lean"));
  await btn("Projects");
  await badge(project, "Lean verified").waitFor();
  await shot("dashboard");
  await btn("Filter");
  await btn("Lean verified");
  await btn("Grid view");
  assert.equal(await page.locator("article").count(), 2);
  await badge(project, "Lean verified").click();
  await verified();
  await btn("Open engine");
  await btn("Edit algorithm");
  await page.getByLabel("Initial probability p", { exact: true }).fill("0.25");
  await btn("Save and optimize");
  await page.getByText(/Inputs or engine changed/).waitFor();
  assert.equal(
    await page.locator(".proofState").getByText("Lean verified").count(),
    0,
  );
  const snapshot = await (await page.request.get(base + "/api/engine")).json();
  assert.equal(snapshot.verified.length, 1, "Stale certificate was counted");
  console.log(
    "PASS dashboard, filtering, grid, stale proof invalidation and export",
  );
  await btn("Verify in Lean");
  await btn("Cancel run");
  await page
    .locator(".proofState")
    .getByText("Cancelled", { exact: true })
    .waitFor({ timeout: 30000 });
  await page.setViewportSize({ width: 390, height: 844 });
  await verify();
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await page.reload({ waitUntil: "networkidle" });
  await badge(project, "Lean verified").waitFor();
  await shot("mobile");
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await badge(project, "Lean verified").click();
  await verified();
  await btn("Menu");
  await btn("Blueprints");
  await btn("Menu");
  await btn("References");
  await btn("Menu");
  await btn("View all");
  await page
    .getByPlaceholder("Add an open problem")
    .fill("Check a boundary condition");
  await btn("Add problem");
  await btn("Resolve Check a boundary condition");
  await page
    .getByRole("button", { name: "Reopen Check a boundary condition" })
    .waitFor();
  await page.setViewportSize({ width: 1420, height: 910 });
  await btn("Build graph");
  const creator = page.locator(".creator");
  const result = creator.locator(".exactRead");
  await result.waitFor();
  assert.equal(await result.innerText(), "4/7");
  await btn("Verify in Lean");
  await creator
    .locator(".proofLabel")
    .filter({ hasText: "Lean verified" })
    .waitFor({ timeout: 145000 });
  // A proof update and a tab switch must preserve the measured nodes and ports.
  await btn("Trace");
  await btn("Inspector");
  assert.equal(await creator.locator(".mathBlock:visible").count(), 5);
  assert.equal(await creator.locator(".react-flow__edge:visible").count(), 4);
  await shot("creator");
  await page.locator('[data-id="prior"] .blockTitle').click();
  await creator.locator("input[type=number]").fill("0.5");
  assert.equal(await result.innerText(), "4/5");
  assert.equal(await creator.locator(".proofLabel").innerText(), "Preview");
  await btn("Undo");
  assert.equal(
    await creator.locator("input[type=number]").inputValue(),
    "0.25",
  );
  assert.equal(await result.innerText(), "4/7");
  await creator.locator(".mathBlock.result").click();
  await creator.locator(".cpanel select").selectOption("");
  assert.equal(await creator.locator(".proofLabel").innerText(), "Incomplete");
  assert.ok(
    await page.getByRole("button", { name: "Verify in Lean" }).isDisabled(),
  );
  await creator
    .locator(".mathBlock.posterior .react-flow__handle-right")
    .dragTo(creator.locator(".mathBlock.result .react-flow__handle-left"), {
      steps: 18,
    });
  await result.waitFor();
  assert.equal(await result.innerText(), "4/7");
  await btn("Add node");
  await btn("Complement");
  assert.equal(await creator.locator(".mathBlock").count(), 6);
  await btn("Optimize");
  await btn("Merge & trim graph");
  assert.equal(await creator.locator(".mathBlock").count(), 5);
  await btn("Save");
  await page.getByRole("button", { name: "Saved", exact: true }).waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await creator
    .locator(".proofLabel")
    .filter({ hasText: "Lean verified" })
    .waitFor();
  await btn("Verifier");
  await verified();
  const explorer = page.locator(".verifier");
  await explorer.getByText("5 of 5 obligations verified").waitFor();
  assert.equal(await explorer.locator(".proofNode.vVerified").count(), 5);
  await btn("Developer");
  const consoleView = page.getByRole("dialog", { name: "Developer console" });
  await consoleView.getByText("Audited declarations").waitFor();
  await consoleView
    .getByText(/-M3072/)
    .first()
    .waitFor();
  await consoleView.getByLabel("Source file").selectOption("worker.mjs");
  await consoleView.getByLabel("Filter source lines").fill("spawn(");
  await consoleView
    .locator(".devlines")
    .getByText(/spawn\(/)
    .first()
    .waitFor();
  await consoleView.getByLabel("Source file").selectOption("brain.ts");
  await consoleView
    .locator(".devlines")
    .getByText(/gpt-6.3-astra/)
    .first()
    .waitFor();
  await btn("Close developer console");
  await btn("Inspect Bayes update · Verified");
  await explorer.getByText("7/20", { exact: true }).waitFor();
  await btn("Inspect proof");
  await explorer
    .locator("pre:visible")
    .first()
    .getByText(/theorem check_g3/)
    .or(explorer.locator("pre:visible").filter({ hasText: "theorem check_g3" }))
    .first()
    .waitFor();
  await btn("Diagnostics");
  await explorer.getByText("No errors in the verified run.").waitFor();
  await btn("Proof trace");
  await page.getByLabel("Filter obligations").fill("check_g3");
  assert.equal(await explorer.locator(".vlist button").count(), 1);
  await btn("Dependency graph");
  await btn("Proof");
  await shot("verifier");
  await btn("Astra");
  await explorer.getByText(/3 of 3 local requests/).waitFor();
  assert.ok(
    await explorer.getByRole("button", { name: "Ask Astra" }).isDisabled(),
  );
  await explorer
    .getByLabel("OpenAI API key")
    .fill("sk-" + "localtest".repeat(4));
  await btn("Load key locally");
  await explorer.getByText("Key loaded").waitFor();
  await btn("Disconnect");
  await explorer.getByText("BYOK").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await page.setViewportSize({ width: 1420, height: 910 });
  await btn("Edit node");
  await creator.locator('[data-id="update"] .chosen').waitFor();
  await creator.locator('.nodeVerdict[title="Verified"]').first().waitFor();
  await btn("Astra");
  await creator.getByText(/3 of 3 local requests/).waitFor();
  assert.ok(
    await creator.getByRole("button", { name: "Propose graph" }).isDisabled(),
  );
  // Exercise applying and undoing a proposed graph without sending an API request.
  const mockAdvice = async (route) => {
    const payload = route.request().postDataJSON();
    await route.fulfill({
      json: {
        remaining: 2,
        allowance: 3,
        expires: Date.now() + 60000,
        next: null,
        ...(payload?.action === "ask"
          ? {
              advice: {
                answer: "A test suggestion",
                exact: "1/2",
                graph: [
                  {
                    op: "atom",
                    label: "Mock probability",
                    id: "n0",
                    x: 0,
                    y: 0,
                    value: 0.5,
                    inputs: [],
                  },
                  {
                    op: "result",
                    label: "Mock result",
                    id: "n1",
                    x: 300,
                    y: 0,
                    value: 0,
                    inputs: ["n0"],
                  },
                ],
              },
            }
          : {}),
      },
    });
  };
  await page.route("**/api/brain", mockAdvice);
  await btn("Inspector");
  await btn("Astra");
  await creator.getByText("Key loaded").waitFor();
  await creator
    .getByRole("textbox", { name: "Describe a probability algorithm" })
    .fill("Use one half");
  await btn("Propose graph");
  await btn("Apply as draft");
  assert.equal(await result.innerText(), "1/2");
  assert.equal(await creator.locator(".proofLabel").innerText(), "Preview");
  await btn("Undo");
  assert.equal(await result.innerText(), "4/7");
  await page.unroute("**/api/brain", mockAdvice);
  console.log(
    "PASS verifier trace, source, navigation, mobile, local BYOK session without provider calls",
  );
  await btn("Trace");
  assert.equal(await creator.locator(".traceNode").count(), 5);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await btn("Bound the posterior probability");
  await btn("Resolve Bound the posterior probability");
  await btn("Open graph");
  await result.waitFor();
  await page.setViewportSize({ width: 1440, height: 920 });
  await btn("New graph");
  await page
    .getByPlaceholder("Name your research project")
    .fill("Custom complement");
  await page.getByLabel("Graph template").selectOption("blank");
  await btn("Create project");
  await creator
    .locator(".proofLabel")
    .filter({ hasText: "Incomplete" })
    .waitFor();
  await btn("Add node");
  await btn("Probability");
  await creator.locator("input[type=number]").fill("0.2");
  await btn("Add node");
  await btn("Complement");
  await creator
    .locator(".cpanel select")
    .selectOption({ label: "#2 Probability 1 · 1/5" });
  await creator.locator(".mathBlock.result").click();
  await creator
    .locator(".cpanel select")
    .selectOption({ label: "#3 Complement 1 · 4/5" });
  assert.equal(await result.innerText(), "4/5");
  await btn("Verify in Lean");
  await creator
    .locator(".proofLabel")
    .filter({ hasText: "Lean verified" })
    .waitFor({ timeout: 145000 });
  console.log(
    "PASS Bayesian graph, rewiring, undo, optimization, persistence, mobile, task link and blank graph certification",
  );
  await page.locator('.nav[title="Blueprints"]').click();
  await page.getByLabel("Search blueprints").fill("posterior");
  await btn("Bayesian update");
  await btn("Foundations");
  await page
    .getByText("General theorem · LeanMath.Blueprints.posterior")
    .waitFor();
  await btn("Parameters");
  await page.getByLabel("Prior · p", { exact: true }).fill("0.5");
  assert.equal(
    await page.locator(".bpOutput strong").first().innerText(),
    "4/5",
  );
  await btn("Lean code");
  assert.match(
    await page.locator(".bpSource pre").innerText(),
    /theorem certificate/,
  );
  await page.locator(".bpRename summary").click();
  await page
    .getByLabel("New project name", { exact: true })
    .fill("Reusable posterior");
  await btn("Open in Creator");
  await result.waitFor();
  assert.equal(await result.innerText(), "4/5");
  await btn("Insert blueprint");
  await page.getByLabel("Choose graph blueprint").selectOption("complement");
  await page.getByLabel("Feed the current result into").selectOption("a");
  await page.getByLabel("Result connection").selectOption("replace");
  await btn("Insert branch");
  assert.equal(await result.innerText(), "1/5");
  await btn("Undo");
  assert.equal(await result.innerText(), "4/5");
  await page.locator('.nav[title="Projects"]').click();
  await btn("Actions for Reusable posterior");
  await btn("Save as blueprint");
  await page.locator(".bpDelete").waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await page.locator(".bpDelete").waitFor();
  assert.equal(
    await page.locator(".bpOutput strong").first().innerText(),
    "4/5",
  );
  await btn("Verifier");
  await verify();
  await btn("Blueprints");
  await btn("Two out of three");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".bpDiagram").waitFor();
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await shot("blueprint-mobile");
  await page.setViewportSize({ width: 1440, height: 980 });
  await btn("Engine");
  await page.getByText("Worker ready", { exact: true }).waitFor();
  await btn("Blueprints");
  await page.once("dialog", (d) => d.accept());
  await btn("Remove saved blueprint");
  await page.getByText("Saved blueprint removed").waitFor();
  console.log(
    "PASS blueprint search, editable inputs, library proofs, insertion, undo, snapshot persistence, verifier and engine",
  );
  await btn("References");
  await btn("Laplace’s rule of succession");
  assert.equal(
    await page.locator(".rfMetrics strong").first().innerText(),
    "99/100",
  );
  await page.getByLabel("Failures f", { exact: true }).fill("98");
  assert.equal(
    await page.locator(".rfMetrics strong").first().innerText(),
    "1/2",
  );
  await btn("Reset");
  await btn("Cite in project");
  await page
    .getByRole("button", { name: "Remove citation", exact: true })
    .waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await page
    .getByRole("button", { name: "Remove citation", exact: true })
    .waitFor();
  await btn("Proofs");
  await page
    .locator(".rfProofs pre")
    .filter({ hasText: /theorem succession/ })
    .first()
    .waitFor();
  await page.getByLabel("Search references").fill("Laplacean determinism");
  await btn("Laplacean determinism");
  await btn("Proofs");
  await page
    .locator(".rfProofs pre")
    .filter({ hasText: /theorem determinism/ })
    .first()
    .waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await btn("All references");
  await page.getByLabel("Search references").fill("Laplace’s rule");
  await btn("Laplace’s rule of succession");
  await page.setViewportSize({ width: 1440, height: 980 });
  await btn("Blueprint");
  await page
    .getByText("Laplace · 98 successes, 0 failures", { exact: true })
    .first()
    .waitFor();
  await btn("Read reference");
  await btn("Verifier");
  await verify();
  await btn("Project references");
  await page
    .getByRole("button", { name: "Remove citation", exact: true })
    .waitFor();
  console.log(
    "PASS reference citations, proof library, Laplace graph and live certificate",
  );

  await page.goto(base + "/?reference=bell", { waitUntil: "networkidle" });
  await page.getByText("CHSH 2.80", { exact: true }).waitFor();
  await btn("Local limit");
  await page.getByText("CHSH 2.00", { exact: true }).waitFor();
  await btn("Proofs");
  await page
    .locator(".rfProofs pre")
    .filter({ hasText: "theorem no_local_model" })
    .first()
    .waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [id, label] of [
    ["argon", "Argon simulation"],
    ["radon", "Decay simulation"],
    ["bell", "Bell simulation"],
  ]) {
    await page.goto(base + "/?reference=" + id, { waitUntil: "networkidle" });
    await page.getByLabel(label, { exact: true }).waitFor();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
  }
  for (const [id, theorem] of [
    ["laplace-horizon", "contrast"],
    ["posterior-threshold", "deterministic_iff"],
    ["reversible-threshold", "still_open"],
    ["e-threshold", "window_limit"],
    ["three-to-one", "pair_phase"],
    ["optimal-sample", "optimal_noise"],
    ["free-ring", "ring_counterexample"],
    ["curvature", "readout_iff"],
    ["channel-gap", "spread"],
  ]) {
    await page.goto(base + "/?reference=" + id, { waitUntil: "networkidle" });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await btn("Proofs");
    const proof = page.locator(".rfProofs details").filter({
      has: page.locator("summary").filter({ hasText: "." + theorem }),
    }).first();
    await proof.locator("summary").waitFor();
    if ((await proof.getAttribute("open")) === null) {
      await proof.locator("summary").click();
    }
    await proof.locator("pre").filter({ hasText: "theorem " + theorem }).waitFor();
  }
  await page.goto(base + "/?reference=laplace-horizon", { waitUntil: "networkidle" });
  await page.getByText("49.749%", { exact: true }).waitFor();
  await page.getByText("36.603%", { exact: true }).waitFor();
  await btn("1 failure");
  await page.getByText("44.444%", { exact: true }).waitFor();
  await page.goto(base + "/?reference=three-to-one", { waitUntil: "networkidle" });
  await btn("3 to 1");
  await page.getByText("No interior inflection", { exact: true }).waitFor();
  await page.goto(base + "/?reference=e-threshold", { waitUntil: "networkidle" });
  await btn("n = 1024");
  await page.getByText("0.367700", { exact: true }).waitFor();
  await page.goto(base + "/?reference=pilot", { waitUntil: "networkidle" });
  await page.getByText("Two paths allowed", { exact: true }).waitFor();
  await btn("Peak ring");
  await page.getByText("Unique on the peak ring", { exact: true }).waitFor();
  await btn("Outer");
  await page.getByText("Two paths allowed", { exact: true }).waitFor();
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await btn("Proofs");
  await page
    .locator(".rfProofs pre")
    .filter({ hasText: "theorem peak_iff" })
    .first()
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS cancellation, retry, mobile layout, persistence, task tracking",
  );
} catch (e) {
  await shot("failure").catch(() => {});
  console.error(errors);
  throw e;
} finally {
  await browser.close();
}
