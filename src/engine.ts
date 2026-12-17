import {
  type World,
  type Config,
  type Life,
  type Brush,
  type Genome,
  HZ,
  TAU,
  defaults,
  hash,
  random,
  clamp,
  capacity,
  health,
  habitat,
  maturity,
  preference,
  mass,
  lifespan,
  units,
  temp,
  relative,
} from "./model";
import { at, climate, environment, log, terrain, effect } from "./environment";
import { genome, spawn, inherit } from "./genetics";
import { think, Perception } from "./brain";
import { sample } from "./stats";

export function create(config: Partial<Config> = {}): World {
  const c = { ...defaults, ...config };
  c.start = Math.min(c.start, c.limit);
  const s: World = {
    config: c,
    rng: hash(c.seed),
    tick: 0,
    sequence: 0,
    people: [],
    species: [],
    log: [],
    effects: [],
    weather: "Clear",
    until: HZ * 50,
    offset: 0,
    record: 0,
    ageRecord: 0,
    leader: 0,
    archive: [],
    history: [],
    births: 0,
    deathsTotal: 0,
    lifeTotal: 0,
    mutations: 0,
    last: [0, 0, 0, 0],
    stride: 3 * HZ,
    awards: [],
    champion: {
      id: 0,
      name: "",
      parents: [],
      children: [],
      gen: 0,
      sid: 0,
      offspring: 0,
    },
    extinct: false,
    tile: [],
    stock: [],
    heat: [],
    fertility: [],
    carrion: [],
    deaths: [],
    traffic: [],
    flame: [],
    revision: 1,
  };
  terrain(s);
  const groups = Math.min(12, Math.ceil(Math.sqrt(c.start) / 2));
  const genomes = Array.from({ length: groups }, () => genome(s));
  for (let i = 0; i < c.start; i++) {
    let x = 0,
      y = 0;
    for (let j = 0; j < 20; j++) {
      x = random(s) * c.size;
      y = random(s) * c.size;
      if (![9, 4, 7].includes(s.tile[at(s, x, y)])) break;
    }
    const k = i % groups,
      genes = inherit(s, genomes[k], undefined, 0.08);
    // Related founder phenotypes, independently random controllers.
    const dna = { g: genes.g, w: genome(s).w };
    const a = spawn(s, x, y, dna, s.species[k])!;
    if (c.scenario === "The Great Extinction") a.age = random(s) * 60;
  }
  sample(s, true);
  return s;
}
const bins = new Perception();
function birth(s: World, c: Life, b?: Life) {
  const g = c.g,
    payment = s.config.cost * (44 + g[12] * 24 + mass(g) * 4);
  if (
    s.people.length >= s.config.limit ||
    c.age < maturity(g) ||
    c.e < payment + 14 ||
    c.out[5] <= 0.08
  )
    return;
  const partner =
    b &&
    b.sid === c.sid &&
    b.age > maturity(b.g) &&
    b.out[5] > 0 &&
    b.hp > 0 &&
    b.e > 30
      ? b
      : undefined;
  const dna = inherit(s, c, partner),
    a = random(s) * TAU,
    n = s.config.size;
  const x = clamp(c.x + 0.7 * Math.cos(a), 0, n - 0.001),
    y = clamp(c.y + 0.7 * Math.sin(a), 0, n - 0.001);
  if (s.tile[at(s, x, y)] === 10) return;
  const child = spawn(
    s,
    x,
    y,
    dna,
    s.species[c.sid - 1],
    partner ? [c, partner] : [c],
    dna.changes,
    c.modified || partner?.modified,
  )!;
  c.e -= payment;
  if (partner) partner.e -= 8;
  child.e = Math.min(
    capacity(child.g),
    payment * (0.58 + 0.28 * g[12]) + (partner ? 6 : 0),
  );
  s.births++;
  s.mutations += dna.count;
  if (dna.changes.length >= 7)
    log(
      s,
      child.name + " inherited " + (dna.changes.length - 1) + " trait changes",
      { x, y, id: child.id },
    );
  c.action = "Reproducing";
  effect(s, "Birth", x, y, 1.3, 1.4);
}
function act(s: World, c: Life, b?: Life) {
  const g = c.g,
    o = c.out,
    n = s.config.size,
    i = at(s, c.x, c.y),
    a = habitat[s.tile[i]];
  const rest = o[6] > 0.62,
    water = a[3],
    size = mass(g);
  const drag = a[2] * (water > 0.8 ? 0.65 + g[15] * 1.2 : 1.04 - 0.25 * g[15]);
  const desired =
    (0.45 + 3.4 * g[1]) *
    clamp((o[0] + 1) / 2) *
    (1 - 0.5 * g[4]) *
    drag *
    (rest ? 0.13 : 1);
  c.angle = (c.angle + (o[1] * (1.1 + g[2] * 2.1)) / HZ + TAU) % TAU;
  c.v += clamp(desired - c.v, -0.28, (0.07 + 0.32 * g[2]) * (1.1 + o[2] * 0.8));
  const x = clamp(c.x + (Math.cos(c.angle) * c.v) / HZ, 0, n - 0.001),
    y = clamp(c.y + (Math.sin(c.angle) * c.v) / HZ, 0, n - 0.001);
  if (s.tile[at(s, x, y)] !== 10) {
    const d = Math.hypot(x - c.x, y - c.y);
    s.traffic[i] += d;
    c.dist += d;
    c.x = x;
    c.y = y;
  } else c.v = 0;
  c.age += 1 / HZ;
  c.pain *= 0.86;
  c.action = rest ? "Resting" : c.v > 0.12 ? "Moving" : "Idle";
  const stress = Math.max(0, Math.abs(temp(s, i) - preference(g)) - 10);
  const upkeep =
    0.34 +
    0.29 * size +
    0.15 * g[8] +
    0.09 * (g[9] + g[10]) +
    0.028 * units(g, c.hidden.length) +
    0.14 * g[5] +
    0.08 * (g[6] + g[13] + g[3] + g[2]) +
    0.06 * Math.abs(o[7]);
  const drain =
    (upkeep * (rest ? 0.72 : 1) + 0.26 * c.v * c.v * size + 0.1 * g[1]) *
    (1.21 - 0.48 * g[7]);
  c.e -=
    (drain * s.config.metabolism + s.config.difficulty * stress * 0.034) / HZ;
  c.hp -=
    (s.config.difficulty *
      (a[5] * (water > 0.8 ? 2 - 2 * g[15] : 1) +
        Math.max(0, stress - 17) * 0.1) +
      (s.flame[i] ? 16 : 0)) /
    HZ;
  if (o[3] > -0.12 && c.e < capacity(g)) {
    const bite = ((0.17 + 0.12 * size) * (1.12 - 0.32 * g[7])) / HZ;
    const plant = Math.min(s.stock[i], bite * (1 - g[16])),
      meat = Math.min(s.carrion[i], bite * g[16]);
    s.stock[i] -= plant;
    s.carrion[i] -= meat;
    c.eaten += plant + meat;
    c.e = Math.min(
      capacity(g),
      c.e + plant * (17 - 7 * g[16]) + meat * (18 + 10 * g[16]),
    );
    if (plant + meat > 0.001) c.action = "Feeding";
  }
  if (b && o[4] > 0.18 && b.hp > 0 && !b.immortal) {
    const damage = ((4 + 17 * g[3]) * o[4] * size * (1 - 0.78 * b.g[4])) / HZ;
    b.hp -= damage;
    b.pain = 1;
    c.e -= 1.4 / HZ;
    c.action = "Attacking";
    if (b.hp <= 0) c.kills++;
  }
  if (c.e < 0) {
    c.hp -= 6 / HZ;
    c.e = 0;
  } else if (c.hp < health(g) && c.e > 35) {
    c.e -= 0.4 / HZ;
    c.hp = Math.min(health(g), c.hp + 0.55 / HZ);
  }
  if (c.age > lifespan(g)) c.hp = 0;
  if (c.immortal) c.hp = health(g);
  if (c.hp > 0) birth(s, c, b);
}
export function reap(s: World) {
  let j = 0;
  for (const c of s.people) {
    if (c.hp > 0) {
      s.people[j++] = c;
      continue;
    }
    const i = at(s, c.x, c.y);
    s.deaths[i]++;
    s.carrion[i] += mass(c.g) * 0.8;
    s.deathsTotal++;
    s.lifeTotal += c.age;
    s.archive.push(relative(c));
    effect(s, "Death", c.x, c.y, 0.9, 1.6);
    const sp = s.species[c.sid - 1];
    if (!--sp.n) {
      sp.dead = s.tick / HZ;
      log(s, sp.name + " became extinct", { sid: sp.id, x: c.x, y: c.y });
    }
  }
  s.people.length = j;
  if (s.archive.length > 12000)
    s.archive.splice(0, Math.max(1000, s.archive.length - 12000));
  if (!j && !s.extinct) {
    s.extinct = true;
    log(s, "Total extinction");
    sample(s, true);
  }
}
export function step(s: World) {
  if (s.extinct) return;
  s.tick++;
  environment(s);
  if (s.config.scenario === "The Great Extinction" && s.tick === 90 * HZ)
    intervene(
      s,
      { tool: "Mass extinction", r: 10, power: 0.88, terrain: 0 },
      s.config.size / 2,
      s.config.size / 2,
    );
  if (!s.people.length) return;
  bins.build(s);
  const count = s.people.length;
  for (const c of s.people) bins.sense(s, c);
  const lookup = new Map<number, Life>();
  for (const c of s.people) {
    think(c);
    lookup.set(c.id, c);
  }
  // Rotate resource priority to avoid a permanent advantage to low IDs.
  for (let j = 0; j < count; j++) {
    const c = s.people[(j + s.tick) % count];
    if (c.hp <= 0) continue;
    const target = c.sense.other;
    act(
      s,
      c,
      target && (target.x - c.x) ** 2 + (target.y - c.y) ** 2 < 1.6
        ? lookup.get(target.id!)
        : undefined,
    );
  }
  reap(s);
  if (!s.extinct && s.tick % s.stride === 0) sample(s, true);
}
export function edit(c: Life, dna: Genome) {
  c.g = dna.g.slice();
  c.w = dna.w.slice();
  c.modified = true;
  c.hp = Math.min(c.hp, health(c.g));
  c.e = Math.min(c.e, capacity(c.g));
}
export function intervene(s: World, brush: Brush, x: number, y: number) {
  const { tool, r, power: p, genome: dna } = brush,
    n = s.config.size;
  const near = s.people.filter((c) => (x - c.x) ** 2 + (y - c.y) ** 2 <= r * r);
  const target = near.sort(
    (a, b) => (a.x - x) ** 2 + (a.y - y) ** 2 - (b.x - x) ** 2 - (b.y - y) ** 2,
  )[0];
  if (
    tool === "Spawn" ||
    tool === "Designed" ||
    tool === "New species" ||
    tool === "Clone"
  ) {
    if (tool === "Clone" && !target) return;
    const base =
      tool === "Clone"
        ? target
        : tool === "Designed"
          ? dna
          : tool === "Spawn"
            ? s.people[Math.floor(random(s) * s.people.length)]
            : undefined;
    const genes = base
      ? tool === "Spawn"
        ? inherit(s, base)
        : base
      : genome(s);
    const sp =
      base && "sid" in base ? s.species[Number(base.sid) - 1] : undefined;
    const a = spawn(s, x, y, genes, sp, [], [], true);
    if (a) {
      s.extinct = false;
      effect(s, "Birth", x, y, 1.5);
      log(s, a.name + " added by player", { id: a.id, x, y });
    }
    return;
  }
  if (["Drought", "Ice age", "Heatwave"].includes(tool)) {
    climate(s, tool, 30 + p * 150);
    effect(s, tool, x, y, r, 4);
    return;
  }
  if (
    [
      "Meteor",
      "Wildfire",
      "Flood",
      "Eruption",
      "Mass extinction",
      "Violet fever",
    ].includes(tool)
  ) {
    log(s, tool + " · player or scenario event", { x, y });
    effect(s, tool, x, y, tool === "Mass extinction" ? n : r, 4);
  }
  for (const c of tool === "Mass extinction" || tool === "Remove species"
    ? s.people
    : near) {
    if (tool === "Heal") {
      c.hp = health(c.g);
      c.e = capacity(c.g);
      c.modified = true;
    }
    if (tool === "Mutate") {
      const m = inherit(s, c, undefined, p);
      edit(c, m);
      c.changes = m.changes;
    }
    if (!c.immortal) {
      if (
        tool === "Kill" ||
        (tool === "Mass extinction" && random(s) < p) ||
        (tool === "Remove species" && c.sid === target?.sid)
      )
        c.hp = 0;
      if (tool === "Meteor" || tool === "Eruption" || tool === "Violet fever") {
        c.hp -= p * (tool === "Violet fever" ? 160 * random(s) : 240);
        c.pain = 1;
      }
    }
  }
  const paint: Record<string, number> = {
    Terrain: brush.terrain,
    Lake: 4,
    River: 5,
    Forest: 1,
    Barrier: 10,
    Island: 0,
    Flood: 4,
    Eruption: 9,
    Meteor: 3,
    Clear: 0,
  };
  for (let b = Math.max(0, Math.floor(y - r)); b < Math.min(n, y + r); b++)
    for (let a = Math.max(0, Math.floor(x - r)); a < Math.min(n, x + r); a++) {
      const i = a + n * b,
        d = Math.hypot(x - a - 0.5, y - b - 0.5);
      if (d > r) continue;
      if (Object.hasOwn(paint, tool) && random(s) <= p) {
        s.tile[i] = tool === "Island" && d > r * 0.8 ? 8 : paint[tool];
        s.stock[i] = ["Clear", "Meteor", "Eruption", "Barrier"].includes(tool)
          ? 0
          : habitat[s.tile[i]][1] * s.config.food * 0.7;
        s.revision++;
      }
      if (tool === "Food") s.stock[i] += p * 2;
      if (tool === "Warm" || tool === "Cool")
        s.heat[i] = clamp(
          s.heat[i] + (tool === "Warm" ? 1 : -1) * 10 * p,
          -60,
          60,
        );
      if (tool === "Fertilise" || tool === "Deplete")
        s.fertility[i] = clamp(
          s.fertility[i] + (tool === "Fertilise" ? 1 : -1) * p,
          0,
          6,
        );
      if (tool === "Wildfire" && random(s) < p) s.flame[i] = 9;
    }
  reap(s);
}
