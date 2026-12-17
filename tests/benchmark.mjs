import { chromium } from "playwright";
import { cpus, totalmem } from "node:os";
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const url = process.env.URL || "http://127.0.0.1:4173/";
const btn = (name) => page.getByRole("button", { name, exact: true });
const click = (name) => btn(name).click();
const sample = async (mode, n) => {
  await page.waitForTimeout(1400);
  const stats = await page.evaluate(async () => {
    const delta = [];
    let last = performance.now(),
      start = last;
    await new Promise((resolve) => {
      const next = (now) => {
        if (now > last) delta.push(now - last);
        last = now;
        if (now - start < 5000) requestAnimationFrame(next);
        else resolve();
      };
      requestAnimationFrame(next);
    });
    return {
      avgFps: +((1000 * delta.length) / (last - start)).toFixed(1),
      p95ms: +delta
        .sort((a, b) => a - b)
        [Math.floor(0.95 * delta.length)].toFixed(1),
      monitor: document.querySelector(".monitor")?.innerText,
    };
  });
  console.log(JSON.stringify({ n, mode, ...stats }));
};
try {
  await page.goto(url);
  console.log(
    browser.version(),
    cpus()[0].model,
    Math.round(totalmem() / 2 ** 30) + " GB",
    await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl");
      return gl?.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
    }),
  );
  await click("Settings");
  await page.getByLabel("Performance monitor").check();
  await click("Close");
  for (const n of [1000, 3000]) {
    await click("New Simulation");
    await page.getByLabel("Initial population").fill("" + n);
    await page.getByLabel("Population limit").fill("" + n);
    await click("Start Simulation");
    await page.locator(".census").waitFor();
    await sample("initial", n);
    await click("Fit world");
    await sample("overview", n);
    await click("Max");
    await sample("uncapped overview", n);
    await page.reload();
  }
} finally {
  await browser.close();
}
