import { create, step } from "../src/engine";
import { sample } from "../src/stats";
import { HZ } from "../src/model";
import assert from "node:assert/strict";
for (const seed of ["Aurelia", "Pelagic", "Cobalt"]) {
  const s = create({ size: 64, seed, start: 120, limit: 280 });
  const before = sample(s),
    start = performance.now();
  let low = Infinity,
    high = 0;
  const seconds = Number(process.argv[2] || 1800);
  for (let i = 0; i < seconds * HZ && !s.extinct; i++) {
    step(s);
    low = Math.min(low, s.people.length);
    high = Math.max(high, s.people.length);
    if (i % 600 === 0) {
      assert.equal(
        s.people.length,
        s.species.reduce((n, a) => n + a.n, 0),
      );
      assert.ok(
        s.people.every((a) => Number.isFinite(a.e + a.hp + a.x + a.y + a.v)),
      );
      assert.ok(s.history.length <= 768);
    }
  }
  const end = sample(s);
  console.log(
    JSON.stringify({
      seed,
      seconds: s.tick / HZ,
      elapsed: Math.round((performance.now() - start) / 100) / 10,
      low,
      high,
      final: end.population,
      births: s.births,
      generation: end.generation,
      species: s.species.length,
      lost: end.extinctions,
      efficiency: [before.efficiency, end.efficiency],
      herbivores: [
        before.herbivores / before.population,
        end.herbivores / (end.population || 1),
      ],
    }),
  );
}
