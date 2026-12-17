import assert from "node:assert/strict";
import { test } from "node:test";
import { create, step, intervene } from "../src/engine";
import { genome } from "../src/genetics";
import { validate } from "../src/storage";
import { presets, HZ, health, capacity } from "../src/model";
import { sample } from "../src/stats";
import { environment } from "../src/environment";
const base = { size: 64, start: 32, limit: 160, seed: "Fjord" };
test("all eight scenarios progress and survive a save boundary", () => {
  for (const [scenario, [, parameters]] of Object.entries(presets)) {
    const s = create({ ...parameters, ...base, scenario });
    for (let i = 0; i < 36; i++) step(s);
    assert.equal(s.tick, 36);
    const t = validate(JSON.parse(JSON.stringify({ version: 1, state: s })));
    step(t);
    step(s);
    assert.equal(JSON.stringify(t), JSON.stringify(s));
    if (scenario === "Ice Age") {
      s.tick = HZ * 900;
      environment(s);
      assert.ok(s.offset < -15);
    }
    if (scenario === "The Great Extinction") {
      s.tick = 90 * HZ - 1;
      step(s);
      assert.ok(s.log.some((e) => e.text.includes("Mass extinction")));
      assert.ok(s.people.length < base.start);
    }
  }
});
test("unusable snapshots are rejected before restore", () => {
  const s = create(base),
    save = { version: 1 as const, slot: "x", stamp: 0, state: s };
  assert.equal(validate(save), s);
  s.people[0].w.pop();
  assert.throws(() => validate(save));
});
test("intervention costs, removal, cloning, healing, design and mutation", () => {
  const s = create(base),
    c = s.people[0];
  const paint = (tool: string) =>
    intervene(
      s,
      { tool, r: 1, power: 1, terrain: 0, genome: genome(s) },
      c.x,
      c.y,
    );
  c.hp = c.e = 1;
  paint("Heal");
  assert.equal(c.e, capacity(c.g));
  assert.equal(c.hp, health(c.g));
  paint("Clone");
  const clone = s.people.at(-1)!;
  assert.deepEqual(c.g, clone.g);
  assert.deepEqual(c.w, clone.w);
  const g = c.g.slice();
  paint("Mutate");
  assert.notDeepEqual(g, c.g);
  assert.ok(c.modified);
  paint("Remove species");
  assert.equal(s.species[c.sid - 1].n, 0);
  const n = s.people.length;
  for (const t of ["New species", "Designed", "Spawn"]) paint(t);
  assert.equal(s.people.length, n + 3);
  paint("Kill");
  assert.ok(s.people.length <= n);
});
test("all terrain, nutrient and event brushes change their intended local state", () => {
  const s = create(base),
    k = 64 * 15 + 15;
  const paint = (tool: string) =>
    intervene(s, { tool, r: 3, power: 1, terrain: 6 }, 15.5, 15.5);
  for (const [t, i] of Object.entries({
    Terrain: 6,
    Lake: 4,
    River: 5,
    Forest: 1,
    Clear: 0,
    Barrier: 10,
    Island: 0,
    Flood: 4,
    Eruption: 9,
    Meteor: 3,
  })) {
    paint(t);
    assert.equal(s.tile[k], i);
  }
  const a = s.stock[k],
    b = s.heat[k];
  paint("Food");
  assert.ok(s.stock[k] > a);
  paint("Warm");
  assert.ok(s.heat[k] > b);
  paint("Cool");
  assert.ok(Math.abs(s.heat[k] - b) < 1e-8);
  paint("Fertilise");
  assert.equal(s.fertility[k], 2);
  paint("Deplete");
  assert.equal(s.fertility[k], 1);
  paint("Forest");
  paint("Wildfire");
  assert.ok(s.flame[k] > 0);
  for (let i = 0; i < HZ; i++) step(s);
  assert.equal(s.tile[k], 0);
  for (const t of ["Ice age", "Drought", "Heatwave"]) {
    paint(t);
    assert.equal(s.weather, t);
  }
  const c = s.people[0];
  c.x = c.y = 15.5;
  const hp = c.hp;
  paint("Violet fever");
  assert.ok(c.hp < hp);
});
test("history compaction preserves origin, recent record and real counts", () => {
  const s = create(base);
  for (let i = 1; i < 960; i++) {
    s.tick += s.stride;
    sample(s, true);
  }
  assert.ok(s.history.length <= 768);
  assert.equal(s.history[0].time, 0);
  const a = s.history.at(-1)!;
  assert.equal(a.time, s.tick / HZ);
  assert.equal(a.population, s.people.length);
  assert.equal(
    Object.values(a.counts).reduce((a, b) => a + b),
    s.people.length,
  );
});
