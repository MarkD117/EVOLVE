import {
  type World,
  type Sample,
  traits,
  temp,
  HZ,
  units,
  relative,
} from "./model";
import { log } from "./environment";

export function sample(s: World, record = false): Sample {
  const counts: Record<string, number> = {},
    time = s.tick / HZ,
    total = s.people.length,
    n = total || 1;
  let speed = 0,
    eff = 0,
    neurons = 0,
    pred = 0,
    herb = 0,
    mod = 0,
    gen = 0,
    elder = s.people[0],
    champ = elder;
  const sum = traits.map(() => 0),
    ss = traits.map(() => 0);
  if (record) for (const sp of s.species) if (sp.n) sp.mean.fill(0);
  for (const c of s.people) {
    const k = c.sid,
      g = c.g;
    counts[k] = (counts[k] || 0) + 1;
    const sp = s.species[k - 1];
    for (let i = 0; i < g.length; i++) {
      sum[i] += g[i];
      ss[i] += g[i] * g[i];
      if (record) sp.mean[i] += g[i] / sp.n;
    }
    speed += c.v;
    eff += g[7];
    neurons += units(g, s.config.brain);
    pred += +(g[16] > 0.66);
    herb += +(g[16] < 0.36);
    mod += +c.modified;
    if (c.age > elder.age) elder = c;
    if (c.offspring > champ.offspring) champ = c;
    gen = Math.max(gen, c.gen);
  }
  const diversity = Math.sqrt(
    Math.max(
      0,
      ss.reduce((a, v, i) => a + v / n - (sum[i] / n) ** 2, 0) / traits.length,
    ),
  );
  const [last, b, d, m] = s.last,
    dt = time - last || 1;
  let leader = 0,
    food = 0,
    temperature = 0;
  for (const k in counts)
    if (!leader || counts[k] > counts[leader]) leader = +k;
  for (let i = 0; i < s.tile.length; i++) {
    food += s.stock[i] + s.carrion[i];
    temperature += temp(s, i);
  }
  const row: Sample = {
    time,
    counts,
    leader,
    population: total,
    births: (s.births - b) / dt,
    deaths: (s.deathsTotal - d) / dt,
    extinctions: s.species.reduce((a, sp) => a + +(sp.dead !== undefined), 0),
    lifespan: s.lifeTotal / (s.deathsTotal || 1),
    neurons: neurons / n,
    size: sum[0] / n,
    speed: speed / n,
    efficiency: eff / n,
    diversity,
    mutations: (s.mutations - m) / (s.births - b || 1),
    food,
    temperature: temperature / s.tile.length,
    predators: pred,
    herbivores: herb,
    modified: mod,
    generation: gen,
    oldest: elder?.age || 0,
    elder: elder?.id || 0,
    success: champ?.offspring || 0,
    champion: champ?.id || 0,
  };
  if (record) {
    s.last = [time, s.births, s.deathsTotal, s.mutations];
    s.history.push(row);
    if (s.history.length > 768) {
      s.history = s.history.filter((_, i) => !(i % 2));
      s.stride *= 2;
    }
    if (leader && s.leader !== leader) {
      log(s, s.species[leader - 1].name + " took the lead", { sid: leader });
      s.leader = leader;
    }
    if (total >= Math.max(s.record * 1.1, s.record + 1)) {
      s.record = total;
      log(s, "Population record · " + total, { award: true });
    }
    if (elder && elder.age > s.ageRecord + 60) {
      s.ageRecord = elder.age;
      log(
        s,
        elder.name + " set an age record · " + Math.floor(elder.age) + " s",
        { id: elder.id, x: elder.x, y: elder.y, award: true },
      );
    }
    if (champ && champ.offspring > s.champion.offspring)
      s.champion = { ...relative(champ), offspring: champ.offspring };
    for (const [ok, title] of [
      [s.births > 0, "First offspring"],
      [gen >= 10, "Ten generations"],
      [s.species.some((a) => a.parent), "First divergence"],
      [time >= 3600, "One hour of life"],
    ] as const)
      if (ok && !s.awards.includes(title)) {
        s.awards.push(title);
        log(s, title, { award: true });
      }
  }
  return row;
}
