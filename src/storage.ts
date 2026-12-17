import {
  type World,
  traits,
  fields,
  presets,
  weightCount,
  inputs,
  outputs,
  biomes,
  metrics,
} from "./model";
export type Save = { slot: string; stamp: number; version: 1; state: World };
export type Entry = {
  slot: string;
  stamp: number;
  seed: string;
  tick: number;
  population: number;
};
const database = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("evolve-local", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("worlds");
      req.result.createObjectStore("index");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
export async function list() {
  const db = await database();
  try {
    return await new Promise<Entry[]>((resolve, reject) => {
      const req = db.transaction("index").objectStore("index").getAll();
      req.onsuccess = () =>
        resolve(req.result.sort((a, b) => b.stamp - a.stamp));
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}
export async function store(slot: string, state?: World) {
  const db = await database(),
    stamp = Date.now();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["worlds", "index"], "readwrite");
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      if (state) {
        tx.objectStore("worlds").put({ slot, state, version: 1, stamp }, slot);
        tx.objectStore("index").put(
          {
            slot,
            stamp,
            seed: state.config.seed,
            tick: state.tick,
            population: state.people.length,
          },
          slot,
        );
      } else
        for (const name of ["worlds", "index"])
          tx.objectStore(name).delete(slot);
    });
  } finally {
    db.close();
  }
}
export async function load(slot: string) {
  const db = await database();
  try {
    return await new Promise<Save>((resolve, reject) => {
      const req = db.transaction("worlds").objectStore("worlds").get(slot);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}
export function validate(data: Save): World {
  const s = data.state,
    c = s.config,
    n = c.size;
  const nums = (a: number[], len: number) =>
    Array.isArray(a) && a.length === len && a.every(Number.isFinite);
  const valid = (v: unknown) => {
    if (!v) throw Error("Invalid simulation data");
  };
  valid(
    data.version === 1 &&
      typeof c.seed === "string" &&
      Object.hasOwn(presets, c.scenario),
  );
  for (const [k, [, min, max, step]] of Object.entries(fields)) {
    const v = c[k as keyof typeof fields];
    valid(
      Number.isFinite(v) &&
        v >= min &&
        v <= max &&
        (step < 1 || Number.isInteger(v)),
    );
  }
  valid(
    Number.isInteger(s.tick) &&
      s.tick >= 0 &&
      Number.isInteger(s.rng) &&
      s.stride > 0,
  );
  for (const name of [
    "tile",
    "heat",
    "fertility",
    "stock",
    "carrion",
    "deaths",
    "traffic",
    "flame",
  ] as const)
    valid(nums(s[name], n * n));
  valid(
    s.tile.every((v) => Number.isInteger(v) && v >= 0 && v < biomes.length),
  );
  for (const a of [
    s.people,
    s.species,
    s.archive,
    s.history,
    s.effects,
    s.log,
    s.awards,
  ])
    valid(Array.isArray(a));
  valid(
    s.people.length <= c.limit && s.history.length <= 768 && nums(s.last, 4),
  );
  valid(s.people.length === 0 ? s.extinct === true : s.extinct === false);
  valid(
    s.log.length <= 1200 &&
      s.effects.length <= 400 &&
      s.archive.length <= 12000,
  );
  valid(
    [
      s.sequence,
      s.revision,
      s.until,
      s.offset,
      s.record,
      s.ageRecord,
      s.births,
      s.deathsTotal,
      s.lifeTotal,
      s.mutations,
      s.champion.offspring,
    ].every(Number.isFinite),
  );
  valid(
    typeof s.champion.name === "string" &&
      typeof s.weather === "string" &&
      s.awards.every((v) => typeof v === "string"),
  );
  for (const e of s.effects)
    valid(
      typeof e.kind === "string" &&
        [e.r, e.x, e.y, e.start, e.duration].every(Number.isFinite) &&
        e.r > 0 &&
        e.duration > 0,
    );
  for (const e of s.log)
    valid(Number.isFinite(e.time) && typeof e.text === "string");
  for (const row of s.history)
    valid(
      Number.isFinite(row.time) &&
        row.counts &&
        Object.keys(metrics).every((k) =>
          Number.isFinite(row[k as keyof typeof metrics]),
        ),
    );
  const seen = new Set<number>(),
    tally = new Map<number, number>();
  for (const a of [...s.archive, ...s.people]) {
    valid(
      Number.isSafeInteger(a.id) &&
        a.id > 0 &&
        a.id <= s.sequence &&
        !seen.has(a.id),
    );
    seen.add(a.id);
    valid(
      typeof a.name === "string" &&
        Array.isArray(a.children) &&
        a.children.every(Number.isSafeInteger) &&
        Array.isArray(a.parents) &&
        a.parents.every(Number.isSafeInteger),
    );
  }
  for (const a of s.people) tally.set(a.sid, (tally.get(a.sid) || 0) + 1);
  const genome = (a: number[]) =>
    nums(a, traits.length) && a.every((v) => v >= 0 && v <= 1);
  for (const [i, t] of s.species.entries())
    valid(
      t.id === i + 1 &&
        Number.isInteger(t.parent) &&
        t.parent >= 0 &&
        t.parent < t.id &&
        genome(t.g) &&
        nums(t.mean, traits.length) &&
        t.mean.every((v) => v >= 0 && v <= 1.000001) &&
        t.n === (tally.get(t.id) || 0) &&
        Number.isFinite(t.origin) &&
        typeof t.name === "string" &&
        typeof t.change === "string",
    );
  for (const a of s.people) {
    valid(
      [
        a.sense.x,
        a.sense.y,
        a.sense.range,
        a.sense.smell,
        a.sense.a,
        a.sense.angle,
        a.dist,
        a.eaten,
        a.kills,
        a.offspring,
        a.pain,
        a.gen,
      ].every(Number.isFinite) &&
        a.sense.range >= 0 &&
        a.sense.smell >= 0 &&
        typeof a.action === "string",
    );
    valid(
      Number.isInteger(a.sid) &&
        s.species[a.sid - 1] &&
        genome(a.g) &&
        nums(a.w, weightCount(c.brain)) &&
        nums(a.input, inputs.length) &&
        nums(a.out, outputs.length) &&
        nums(a.previous, c.brain) &&
        nums(a.hidden, c.brain),
    );
    valid(
      [a.x, a.y, a.angle, a.hp, a.e, a.age, a.id, a.v].every(Number.isFinite) &&
        a.x >= 0 &&
        a.x < n &&
        a.y >= 0 &&
        a.y < n &&
        a.sense &&
        typeof a.name === "string" &&
        Array.isArray(a.children) &&
        Array.isArray(a.parents) &&
        Array.isArray(a.changes),
    );
  }
  return s;
}
