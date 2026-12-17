import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
await mkdir("artifacts", { recursive: true });
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  headless: true,
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  acceptDownloads: true,
});
const errors = [];
page.on("pageerror", (err) => {
  errors.push(err.message);
  console.error(err.message);
});
page.on("console", (m) => {
  if (m.type() === "error") {
    errors.push(m.text());
    console.error(m.text());
  }
});
page.on("dialog", (d) =>
  d.type() === "prompt"
    ? d.accept(d.message().startsWith("Name") ? "Nova" : "Trial genome")
    : d.accept(),
);
page.setDefaultTimeout(5000);
const btn = (name) => page.getByRole("button", { name, exact: true });
const click = async (name) => btn(name).click();
const snap = async (name) => {
  await page.waitForTimeout(360);
  await page.screenshot({ path: "artifacts/" + name + ".png" });
};
const key = (k) => page.keyboard.press(k);
try {
  await page.goto(process.env.URL || "http://127.0.0.1:4173/", {
    waitUntil: "networkidle",
  });
  await snap("menu");
  await click("New Simulation");
  await snap("configuration");
  await click("Start Simulation");
  await page.locator(".census").waitFor();
  await page.waitForTimeout(1700);
  await snap("world");
  await click("Pause (Space)");
  await click("Fit world");
  await page.waitForTimeout(600);
  await snap("overview");
  console.log("First render passed");
  const download = async (label) => {
    const p = page.waitForEvent("download");
    await click(label);
    const f = await p;
    return readFile(await f.path(), "utf8");
  };
  const snapshot = async () => {
    await click("Menu");
    return JSON.parse(await download("Export simulation"));
  };
  const pause = async () => {
    await click("Pause (Space)");
    await btn("Resume (Space)").waitFor();
  };
  const initial = await snapshot();
  const state = initial.state;
  assert.equal(state.people.length, 320);
  await click("Single step (.)");
  await page.waitForTimeout(300);
  const after = await snapshot();
  assert.equal(after.state.tick, state.tick + 1);
  const target = after.state.people.find(
    (a) => a.x > 34 && a.x < 80 && a.y > 27 && a.y < 85,
  );
  const scale = (0.92 * 900) / 112;
  await page.mouse.click(
    720 + scale * (target.x - 56),
    450 + scale * (target.y - 56),
  );
  await page.locator(".inspector").waitFor();
  await click("Follow");
  await click("Senses");
  await click("Zoom in");
  await click("Zoom in");
  await click("Zoom in");
  await click("Zoom in");
  await click("Zoom in");
  await page.locator(".details").evaluate((el) => (el.scrollTop = 0));
  await snap("inspector");
  const num = Number(
    (await page.locator(".identity small").first().textContent()).match(
      /#(\d+)/,
    )[1],
  );
  const agent = after.state.people.find((a) => a.id === num);
  await click("Neural Network");
  await snap("brain");
  const brain = await page.locator(".network").textContent();
  assert.ok(brain.includes("Energy " + agent.input[1].toFixed(2)));
  assert.ok(brain.includes("Thrust " + agent.out[0].toFixed(2)));
  assert.equal(await page.locator(".network path").count(), agent.w.length);
  await page.locator(".network path").first().dispatchEvent("mouseenter");
  await page.locator(".network path").first().dispatchEvent("mouseover");
  await page.waitForTimeout(100);
  assert.ok(
    (await page.locator(".readout").textContent()).includes(
      agent.w[0].toFixed(4),
    ),
  );
  await click("Close");
  await click("Rename creature");
  await page.locator(".inspector h2").getByText("Nova").waitFor();
  await click("Favourite");
  await click("Immortal");
  await click("Clone");
  await click("Family");
  await click("Close");
  await click("Genome");
  await page.locator(".modal input").first().fill("0.94");
  await click("Apply genome");
  await click("Save genome");
  await click("Close inspector");
  await click("Favourites");
  await page.locator(".drawer .full").first().click();
  await click("Close inspector");
  const edited = await snapshot();
  const a = edited.state.people.find((a) => a.id === num);
  assert.equal(a.g[0], 0.94);
  assert.ok(a.immortal && a.star && a.modified);
  assert.equal(edited.state.people.length, 321);
  await click("Save simulation");
  await page.getByLabel("Save name").fill("Reef");
  await click("Save");
  await page.getByText("Saved · Reef").waitFor();
  await click("Resume (Space)");
  await click("10×");
  await page.waitForTimeout(1850);
  await pause();
  await click("Analytics");
  await snap("analytics");
  await page.getByLabel("Metric").selectOption("diversity");
  const csv = await download("CSV");
  assert.ok(
    csv.includes("population,births,deaths") && csv.split("\n").length > 4,
  );
  await click("Close");
  const census = await snapshot();
  const first = csv.split("\n")[1].split(",");
  assert.equal(+first[1], census.state.history[0].population);
  await click("Tree of Life (T)");
  await snap("tree");
  await click("Zoom in tree");
  await click("Zoom out tree");
  await page.locator(".tree g g").nth(1).click();
  await click("Center branch");
  await click("Close");
  await click("History");
  await click("Close");
  await click("Overlays (L)");
  for (const n of [
    "Population",
    "Food",
    "Temperature",
    "Species",
    "Deaths",
    "Movement",
    "Diversity",
    "Natural",
  ])
    await page
      .locator(".drawer")
      .getByRole("button", { name: n, exact: true })
      .click();
  await click("Close tools");
  await click("God Mode (G)");
  await snap("godmode");
  await click("Designed");
  await click("Apply genome");
  await page.mouse.click(710, 422);
  await click("Terrain");
  await page.getByLabel("Terrain", { exact: true }).selectOption("5");
  await page.mouse.click(668, 532);
  await click("Meteor");
  await page.mouse.click(720, 460);
  await snap("impact");
  await click("Close tools");
  await click("Observation mode (H)");
  await click("Show controls (H)");
  await click("Menu");
  await click("Load Simulation");
  await page.locator(".saves button").first().click();
  await page.getByText("World loaded · Paused").waitFor();
  const loaded = await snapshot();
  assert.deepEqual(loaded.state, edited.state);
  await click("Menu");
  await click("Load Simulation");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "world.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(initial)),
    });
  await page.waitForTimeout(700);
  const imported = await snapshot();
  assert.deepEqual(imported.state, initial.state);
  await click("God Mode (G)");
  await click("Mass extinction");
  await page.mouse.click(724, 472);
  await page.getByText("Total extinction", { exact: true }).first().waitFor();
  await snap("extinction");
  await click("Introduce a new organism");
  await page.waitForTimeout(600);
  assert.equal((await snapshot()).state.people.length, 1);
  await click("Menu");
  await click("Main menu");
  await click("Continue Simulation");
  await click("Menu");
  await click("Main menu");
  await click("Scenario Presets");
  await snap("presets");
  await page.getByRole("button", { name: /Alien World/ }).click();
  await click("Start Simulation");
  await page.locator(".census").waitFor();
  await snap("alien");
  await click("Settings");
  await page.getByLabel("Performance monitor").check();
  await page.getByLabel("Graphics quality").selectOption("1");
  await snap("settings");
  await click("Close");
  await click("Enable sound (M)");
  await click("Mute sound (M)");
  await click("Menu");
  await click("How It Works");
  await click("Close");
  await pause();
  await click("God Mode (G)");
  const brushes = [
    "Spawn",
    "Clone",
    "Heal",
    "Mutate",
    "Remove species",
    "New species",
    "Kill",
    "Food",
    "Lake",
    "River",
    "Forest",
    "Clear",
    "Warm",
    "Cool",
    "Barrier",
    "Island",
    "Fertilise",
    "Deplete",
    "Wildfire",
    "Flood",
    "Drought",
    "Ice age",
    "Heatwave",
    "Eruption",
    "Violet fever",
  ];
  for (const name of brushes) {
    const tool = page
      .locator(".drawer")
      .getByRole("button", { name, exact: true });
    await tool.click();
    await page.mouse.click(711, 466);
    await page.waitForTimeout(180);
  }
  await click("Close tools");
  const tools = await snapshot();
  assert.equal(tools.state.weather, "Heatwave");
  assert.ok(tools.state.log.some((e) => e.text.includes("Eruption")));
  await click("Menu");
  await click("Restart simulation");
  await btn("Pause (Space)").waitFor();
  await click("Menu");
  await click("Load Simulation");
  await click("Delete Reef");
  await page.getByText("No local saves yet.").waitFor();
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "invalid.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
  await page.getByText("Invalid or incompatible EVOLVE file").waitFor();
  await click("Close");
  await click("Menu");
  await click("Main menu");
  for (const name of [
    "Paradise",
    "Survival of the Fittest",
    "The Archipelago",
    "Ice Age",
    "The Great Extinction",
    "Custom World",
  ]) {
    await click("Scenario Presets");
    await page.getByRole("button", { name: new RegExp("^" + name) }).click();
    await click("Reset parameters");
    await click("Start Simulation");
    await page.locator(".census").waitFor();
    await click("Menu");
    await click("Main menu");
  }
  console.log(
    "Verified neural values, interventions, CSV, exact saves, import, extinction, scenarios and controls",
  );
  assert.deepEqual(errors, []);
} catch (e) {
  await snap("error");
  console.log(await page.locator("body").innerText());
  throw e;
} finally {
  await browser.close();
}
