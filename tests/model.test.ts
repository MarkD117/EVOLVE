import { test } from "node:test";
import assert from "node:assert/strict";
import { create, step, intervene } from "../src/engine";
import { think, Perception } from "../src/brain";
import { inherit, spawn } from "../src/genetics";
import { sample } from "../src/stats";
import { inputs, capacity, HZ } from "../src/model";
const run = (s: ReturnType<typeof create>, n: number) => {
  for (let i = 0; i < n; i++) step(s);
};
const small = { seed: "Tide", size: 64, start: 30, limit: 120 };
test("fixed steps replay identically across batch sizes and JSON save boundaries", () => {
  const s = create(small),
    t = create(small);
  run(s, 630);
  run(t, 350);
  const u = JSON.parse(JSON.stringify(t));
  for (let i = 0; i < 28; i++) run(u, 10);
  assert.deepEqual(
    JSON.parse(JSON.stringify(s)),
    JSON.parse(JSON.stringify(u)),
  );
});
test("actual synapses control decisions, including recurrent state", () => {
  const s = create(small),
    a = s.people[0],
    n = s.config.brain;
  a.w.fill(0);
  a.w[0] = 1;
  a.w[inputs.length] = 0.5;
  a.input[0] = 1;
  a.w[(inputs.length + 1) * n] = 1;
  think(a);
  assert.equal(a.out[0], Math.tanh(Math.tanh(1)));
  a.input[0] = 0;
  think(a);
  assert.ok(a.out[0] > 0);
  a.w[(inputs.length + 1) * n] = -1;
  think(a);
  assert.ok(a.out[0] < 0);
});
test("motion responds to learned weights, distant signals and neighbours are invisible", () => {
  const s = create({ ...small, start: 2 }),
    [a, b] = s.people,
    p = new Perception();
  a.x = a.y = 10;
  a.angle = 0;
  b.x = b.y = 28;
  b.out[7] = 1;
  p.build(s);
  p.sense(s, a);
  assert.equal(a.sense.other, undefined);
  assert.equal(a.input[15], 0);
  b.x = 10.4;
  b.y = 10;
  p.build(s);
  p.sense(s, a);
  assert.equal((a.sense.other as { id?: number } | undefined)?.id, b.id);
  assert.ok(a.input[15] > 0);
  a.w.fill(0);
  a.w[17] = 2;
  a.w[(inputs.length + 1) * s.config.brain] = 2;
  const t = structuredClone(s);
  t.people[0].w[(inputs.length + 1) * s.config.brain] = -2;
  step(s);
  step(t);
  assert.ok(a.v > t.people[0].v);
});
test("inheritance without mutation is exact, mutation and crossover are heritable", () => {
  const s = create(small),
    [a, b] = s.people;
  assert.deepEqual(inherit(s, a, undefined, 0).w, a.w);
  const mix = inherit(s, a, b, 0);
  assert.ok(mix.g.every((v, i) => v === a.g[i] || v === b.g[i]));
  assert.notDeepEqual(mix.w, a.w);
  assert.notDeepEqual(inherit(s, a, undefined, 1).g, a.g);
});
test("birth consumes energy, food depletes, regrows and species branch and die", () => {
  const s = create({ ...small, start: 1, mutation: 0 }),
    a = s.people[0],
    k = 20 * 64 + 20;
  a.x = a.y = 20.5;
  a.age = 40;
  a.e = capacity(a.g) * 0.94;
  a.g[16] = 0;
  s.tile[k] = 0;
  s.stock[k] = 1;
  a.w.fill(0);
  a.w[17] = 1;
  a.w[(inputs.length + 6) * s.config.brain] = 2;
  const e = a.e;
  step(s);
  assert.equal(s.births, 1);
  assert.ok(a.e + s.people[1].e < e);
  assert.ok(s.stock[k] < 1);
  assert.deepEqual(s.people[1].parents, [a.id]);
  s.people.forEach((b) => (b.x = 1));
  s.stock[k] = 0.1;
  run(s, HZ);
  assert.ok(s.stock[k] > 0.1);
  const b = spawn(
    s,
    15,
    15,
    { g: a.g.map((v) => 1 - v), w: a.w },
    s.species[0],
    [a],
  )!;
  assert.notEqual(b.sid, a.sid);
  intervene(s, { tool: "Mass extinction", r: 1, power: 1, terrain: 0 }, 0, 0);
  run(s, 100);
  assert.ok(s.extinct);
  assert.equal(sample(s).population, 0);
  assert.equal(sample(s).extinctions, s.species.length);
  intervene(s, { tool: "New species", r: 1, power: 1, terrain: 0 }, 1, 1);
  step(s);
  assert.equal(s.people.length, 1);
});
test("selection changes the feeding phenotype without mutation", () => {
  const s = create({ ...small, start: 80, mutation: 0, limit: 300 });
  for (const [i, c] of s.people.entries()) {
    c.g[16] = i % 2;
    c.w.fill(0);
    c.w[17] = 1;
    c.w[(inputs.length + 6) * s.config.brain] = 2;
  }
  run(s, 180 * HZ);
  assert.ok(s.births > 0);
  assert.ok(sample(s).herbivores > sample(s).predators);
  assert.equal(s.mutations, 0);
});
