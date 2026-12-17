import {
  type World,
  type Genome,
  type Life,
  type Species,
  traits,
  random,
  clamp,
  weightCount,
  inputs,
  outputs,
  capacity,
  health,
  HZ,
  TAU,
} from "./model";
import { log } from "./environment";
const genera = [
  "Aurelia",
  "Pelagia",
  "Umbra",
  "Lunaris",
  "Cyanea",
  "Viridia",
  "Orbis",
  "Nereis",
  "Astris",
  "Tethys",
  "Asteria",
  "Calyx",
  "Velora",
  "Nyx",
  "Sorena",
  "Solara",
];
const epithets = [
  "lucida",
  "minor",
  "stellata",
  "cerulea",
  "aurea",
  "noctis",
  "volans",
  "rubra",
  "silvestris",
  "mirabilis",
  "luminosa",
  "glacialis",
  "pallida",
  "obscura",
  "florens",
  "tenuis",
  "opalis",
  "nova",
  "vividus",
];
export function genome(s: World): Genome {
  const g = traits.map(() => 0.05 + 0.9 * random(s)),
    w = Array.from(
      { length: weightCount(s.config.brain) },
      () => random(s) * 1.6 - 0.8,
    );
  if (s.config.scenario === "The Great Extinction") {
    g[16] *= 0.35;
    w[inputs.length - 1] = 2.5;
    for (const k of [3, 5]) w[(inputs.length + 1 + k) * s.config.brain] = 2.8;
  }
  return { g, w };
}
export function inherit(
  s: World,
  a: Genome,
  b?: Genome,
  rate = s.config.mutation,
) {
  const changes: string[] = [];
  const g = a.g.map((v, k) => {
    if (b && random(s) < 0.5) v = b.g[k];
    if (random(s) < rate) {
      v = clamp(v + (random(s) - 0.5) * 0.49);
      changes.push(traits[k]);
    }
    return v;
  });
  let count = 0;
  const w = a.w.map((v, k) => {
    if (b && random(s) < 0.5) v = b.w[k];
    if (random(s) < rate) {
      count++;
      v = clamp(v + (random(s) - 0.5) * 1.16, -3, 3);
    }
    return v;
  });
  if (count) changes.push(count + " synapses");
  return { g, w, changes, count: count + changes.length - Number(count > 0) };
}
export function distance(a: number[], b: number[]) {
  let total = 0;
  for (let i = 0; i < a.length; i++) total += (a[i] - b[i]) ** 2;
  return Math.sqrt(total / a.length);
}
export function species(
  s: World,
  g: number[],
  x: number,
  y: number,
  parent = 0,
) {
  const id = s.species.length + 1,
    source = s.species[parent - 1];
  const k = (id - 1) * 23;
  const name =
    genera[k % genera.length] +
    " " +
    epithets[k % epithets.length] +
    (id > 304 ? "-" + Math.ceil(id / 304) : "");
  const change = source
    ? traits
        .map((t, i) => ({ t, d: g[i] - source.g[i] }))
        .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
        .slice(0, 3)
        .map((v) => v.t + " " + (v.d > 0 ? "+" : "") + v.d.toFixed(2))
        .join(", ")
    : "Founding genome";
  const sp: Species = {
    id,
    name,
    g: g.slice(),
    origin: s.tick / HZ,
    parent,
    founder: s.sequence + 1,
    change,
    peak: 0,
    n: 0,
    births: 0,
    mean: g.slice(),
    x,
    y,
  };
  s.species.push(sp);
  log(s, name + (parent ? " diverged from " + source.name : " introduced"), {
    x,
    y,
    sid: id,
  });
  return sp;
}
export function spawn(
  s: World,
  x: number,
  y: number,
  dna: Genome,
  sp?: Species,
  parents: Life[] = [],
  changes: string[] = [],
  modified = false,
) {
  if (s.people.length >= s.config.limit) return;
  const g = dna.g.slice(),
    w = dna.w.slice(),
    n = s.config.brain;
  if (!sp || sp.dead !== undefined) sp = species(s, g, x, y);
  else if (parents.length && distance(g, sp.g) > 0.105) {
    const root = sp.id;
    sp =
      s.species.find(
        (t) =>
          t.parent === root && t.dead === undefined && distance(t.g, g) < 0.074,
      ) ?? species(s, g, x, y, root);
  }
  const id = ++s.sequence;
  const c: Life = {
    id,
    x,
    y,
    sid: sp.id,
    g,
    w,
    name: genera[(id * 7) % 16].slice(0, 3) + "-" + id,
    parents: parents.map((a) => a.id),
    children: [],
    gen: parents.length ? 1 + Math.max(...parents.map((a) => a.gen)) : 0,
    age: 0,
    angle: random(s) * TAU,
    v: 0,
    hp: health(g),
    e: capacity(g) * 0.79,
    dist: 0,
    kills: 0,
    eaten: 0,
    offspring: 0,
    changes,
    modified,
    immortal: false,
    star: false,
    input: inputs.map(() => 0),
    hidden: Array(n).fill(0),
    previous: Array(n).fill(0),
    out: outputs.map(() => 0),
    pain: 0,
    action: "Idle",
    born: s.tick / HZ,
    sense: { x, y, a: 0, range: 0, angle: 0, smell: 0 },
  };
  for (const a of parents) {
    a.offspring++;
    a.children.push(id);
    if (a.children.length > 128) a.children.shift();
  }
  sp.n++;
  sp.peak = Math.max(sp.n, sp.peak);
  sp.births++;
  s.people.push(c);
  return c;
}
