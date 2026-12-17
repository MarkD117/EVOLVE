import { create, step, edit, intervene } from "./engine";
import { type World, HZ, relative, weightCount } from "./model";
import type { Command, Response, Scene } from "./protocol";
import { sample } from "./stats";
import { at } from "./environment";
let s: World | undefined,
  speed = 1,
  actual = 0,
  selected = 0,
  panel = "",
  hidden = false;
let last = performance.now(),
  since = last,
  measured = 0,
  budget = 0,
  sent = 0,
  detail = 0,
  revision = -1;
function send(m: Response) {
  postMessage(m);
}
function publish(force = false, reset = false) {
  if (!s) return;
  const now = performance.now();
  if (!force && now - sent < (hidden ? 1400 : speed > 10 ? 145 : 58)) return;
  sent = now;
  const {
    tick,
    people,
    config,
    extinct,
    weather,
    offset,
    effects,
    log,
    awards,
    births,
    deathsTotal,
    champion,
    leader,
  } = s;
  const actor = people.find((c) => c.id === selected);
  const frame: Partial<Scene> = {
    tick,
    config,
    speed,
    actual,
    extinct,
    weather,
    offset,
    effects,
    selected: actor,
    people: people.map(
      ({ id, sid, x, y, angle, v, action, g, star, modified, gen }) => ({
        id,
        sid,
        x,
        y,
        angle,
        v,
        action,
        g,
        star,
        modified,
        gen,
      }),
    ),
  };
  if (force || now - detail > 480) {
    detail = now;
    const { stock, carrion, heat, fertility, deaths, traffic, flame } = s;
    const family = [];
    if (actor) {
      const links = new Set([...actor.parents, ...actor.children]);
      if (panel === "Family") {
        const genealogy = new Map(
          [...s.archive, ...people].map((a) => [a.id, a]),
        );
        // Traverse both directions separately to avoid expanding to collateral relatives.
        for (const dir of ["parents", "children"] as const) {
          const todo = actor[dir].slice(),
            seen = new Set<number>();
          for (let j = 0; j < todo.length && seen.size < 600; j++) {
            const id = todo[j];
            if (seen.has(id)) continue;
            links.add(id);
            seen.add(id);
            const person = genealogy.get(id);
            if (person) todo.push(...person[dir]);
          }
        }
      }
      for (const c of people) if (links.has(c.id)) family.push(relative(c));
      for (const c of s.archive) if (links.has(c.id)) family.push(c);
    }
    Object.assign(frame, {
      stock,
      carrion,
      heat,
      fertility,
      deaths,
      traffic,
      flame,
      births,
      deathsTotal,
      champion,
      leader,
      awards,
      family,
      log: panel === "History" ? log : log.slice(-20),
      summary: sample(s),
      species:
        panel === "Tree" || panel === "Analytics"
          ? s.species
          : s.species.filter((a) => a.n > 0),
      history: panel === "Tree" || panel === "Analytics" ? s.history : [],
    });
  }
  if (s.revision !== revision || force) {
    revision = s.revision;
    frame.revision = revision;
    frame.tile = s.tile;
  }
  send({ type: "frame", frame, reset });
}
function start(state: World, resume: boolean) {
  s = state;
  speed = resume ? 0 : 1;
  selected = 0;
  panel = "";
  actual = 0;
  last = since = performance.now();
  measured = s.tick;
  budget = 0;
  publish(true, true);
}
self.onmessage = (event: MessageEvent<Command>) => {
  const m = event.data;
  if (m.type === "start") return start(create(m.config), false);
  if (m.type === "load") return start(m.state, true);
  if (m.type === "visibility") {
    hidden = m.hidden;
    return;
  }
  if (!s) return;
  if (m.type === "save") return send({ type: "save", slot: m.slot, state: s });
  if (m.type === "watch") {
    selected = m.id;
    panel = m.panel;
  }
  if (m.type === "speed") {
    speed = m.speed;
    last = since = performance.now();
    measured = s.tick;
    actual = budget = 0;
  }
  if (m.type === "step") {
    speed = actual = 0;
    step(s);
  }
  if (m.type === "brush") {
    const { x, y, brush } = m;
    if (
      brush.tool === "Designed" &&
      brush.genome?.w.length !== weightCount(s.config.brain)
    )
      return send({
        type: "error",
        message: "Genome needs matching brain complexity",
      });
    if (
      ["Clone", "Spawn", "New species", "Designed"].includes(brush.tool) &&
      s.people.length >= s.config.limit
    )
      return send({ type: "error", message: "Population limit reached" });
    intervene(s, brush, x, y);
  }
  if (m.type === "edit") {
    const c = s.people.find((a) => a.id === m.id);
    if (!c) return;
    if (m.op === "rename" && m.name) c.name = m.name.slice(0, 32);
    if (m.op === "star") c.star = !c.star;
    if (m.op === "immortal") {
      c.immortal = !c.immortal;
      c.modified = true;
    }
    if (m.op === "genes" && m.dna) edit(c, m.dna);
    if (m.op === "clone") {
      const n = s.people.length;
      intervene(s, { tool: "Clone", r: 0.1, power: 1, terrain: 0 }, c.x, c.y);
      if (n !== s.people.length) {
        const clone = s.people[n];
        if (s.tile[at(s, c.x + 0.55, c.y)] !== 10)
          clone.x = Math.min(c.x + 0.55, s.config.size - 0.001);
      } else send({ type: "error", message: "Population limit reached" });
    }
  }
  publish(true);
};
function loop() {
  const now = performance.now();
  if (s && speed && !s.extinct) {
    budget =
      speed === Infinity
        ? 1000
        : Math.min(
            budget + (Math.min(250, now - last) * HZ * speed) / 1000,
            HZ * speed,
          );
    let changed = false;
    while (budget >= 1 && !s.extinct && performance.now() - now < 14) {
      step(s);
      budget--;
      changed = true;
    }
    if (now - since >= 1000) {
      actual = ((s.tick - measured) * 1000) / HZ / (now - since);
      since = now;
      measured = s.tick;
    }
    if (changed) publish(s.extinct);
  }
  last = now;
  setTimeout(loop, speed >= 10 ? 1 : 12);
}
loop();
