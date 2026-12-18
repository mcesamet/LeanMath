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
const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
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
