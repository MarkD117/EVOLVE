import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
await mkdir("artifacts", { recursive: true });
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.setDefaultTimeout(5000);
const click = (name) => page.getByRole("button", { name, exact: true }).click();
try {
  await page.goto(pathToFileURL(resolve("EVOLVE.html")).href);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "artifacts/portable.png" });
  await click("New Simulation");
  await click("Random seed");
  await page.getByLabel("Initial population").fill("100");
  await click("Start Simulation");
  await page.locator(".census").waitFor();
  await page.waitForTimeout(1300);
  await page.screenshot({ path: "artifacts/portable-world.png" });
  const seed = await page.locator(".worldName b").textContent();
  for (const k of ["1", "2", "3", "4", "5", "6", "7", "2"]) {
    await page.keyboard.press(k);
    await page.waitForTimeout(180);
  }
  await page.locator(".minimap canvas").click({ position: { x: 50, y: 45 } });
  await page.keyboard.down("d");
  await page.waitForTimeout(240);
  await page.keyboard.up("d");
  await page.mouse.move(525, 390);
  await page.mouse.wheel(0, -150);
  await page.mouse.down();
  await page.mouse.move(632, 457);
  await page.mouse.up();
  await click("Events");
  await click("World map");
  await click("Toggle fullscreen (F)");
  await page.waitForTimeout(400);
  await click("Toggle fullscreen (F)");
  await click("Save simulation");
  await click("Save");
  await page.getByText("Saved · World 1").waitFor();
  console.log("Offline launch, worker and manual save passed");
  await page.waitForTimeout(62000);
  await page.reload();
  await click("Load Simulation");
  await page.getByText("Autosave", { exact: false }).first().waitFor();
  await click("Close");
  await click("Continue Simulation");
  await page.locator(".census").waitFor();
  assert.equal(await page.locator(".worldName b").textContent(), seed);
  assert.deepEqual(errors, []);
  console.log("Offline autosave and continuation after reload passed");
} catch (e) {
  console.log((await page.locator("body").innerText()).slice(0, 1000));
  throw e;
} finally {
  console.log(errors);
  await browser.close();
}
