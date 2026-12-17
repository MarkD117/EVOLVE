import {
  type Life,
  type World,
  inputs,
  outputs,
  units,
  habitat,
  clamp,
  daylight,
  temp,
  capacity,
  health,
  maturity,
  lifespan,
} from "./model";
import { at } from "./environment";
const IN = inputs.length;
export function think(c: Life) {
  const { input, hidden, out, w } = c,
    n = hidden.length,
    h = units(c.g, n);
  input[16] = out[8];
  input[17] = 1;
  for (let j = 0; j < n; j++) {
    const start = j * (IN + 1);
    c.previous[j] = hidden[j];
    let sum = c.previous[j] * w[start + IN];
    for (let i = 0; i < IN; i++) sum += input[i] * w[start + i];
    hidden[j] = j < h ? Math.tanh(sum) : 0;
  }
  for (let k = 0; k < outputs.length; k++) {
    let sum = 0;
    for (let j = 0; j < h; j++) sum += hidden[j] * w[n * (IN + 1 + k) + j];
    out[k] = Math.tanh(sum);
  }
}
// One linked list per spatial bin. All sensory reads precede integration.
const bin = 6;
export class Perception {
  head = new Int32Array(0);
  next = new Int32Array(0);
  width = 0;
  build(s: World) {
    this.width = Math.ceil(s.config.size / bin);
    if (this.head.length !== this.width ** 2)
      this.head = new Int32Array(this.width ** 2);
    if (this.next.length < s.people.length)
      this.next = new Int32Array(s.config.limit);
    this.head.fill(-1);
    for (let i = 0; i < s.people.length; i++) {
      const c = s.people[i],
        b = Math.floor(c.x / bin) + Math.floor(c.y / bin) * this.width;
      this.next[i] = this.head[b];
      this.head[b] = i;
    }
  }
  sense(s: World, c: Life) {
    const { x, y, g, angle: a, sense: o, input: u } = c;
    const i = at(s, x, y),
      n = s.config.size;
    const range =
      (2.6 + 6.6 * g[8]) *
      habitat[s.tile[i]][4] *
      (0.65 + 0.35 * daylight(s.tick)) *
      (s.weather === "Mist" ? 0.6 : 1);
    const smell = 0.9 + g[10] * 2.9,
      angle = (0.13 + 0.84 * g[9]) * Math.PI,
      reach = Math.max(smell, range);
    o.x = x;
    o.y = y;
    o.a = a;
    o.angle = angle;
    o.range = range;
    o.smell = smell;
    o.other = o.food = o.signal = o.probe = undefined;
    const ax = Math.cos(a),
      ay = Math.sin(a),
      cos = Math.cos(angle);
    let closest = Infinity,
      loud = 0;
    u[7] = u[8] = u[9] = u[15] = 0;
    for (
      let by = Math.max(0, Math.floor((y - reach) / bin));
      by <= Math.min(this.width - 1, Math.floor((y + reach) / bin));
      by++
    )
      for (
        let bx = Math.max(0, Math.floor((x - reach) / bin));
        bx <= Math.min(this.width - 1, Math.floor((x + reach) / bin));
        bx++
      )
        for (
          let j = this.head[by * this.width + bx];
          j !== -1;
          j = this.next[j]
        ) {
          const b = s.people[j];
          if (b === c) continue;
          const dx = b.x - x,
            dy = b.y - y,
            dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > reach) continue;
          if (dist <= smell && Math.abs(b.out[7]) * (1 - dist / smell) > loud) {
            loud = Math.abs(b.out[7]) * (1 - dist / smell);
            u[15] = Math.sign(b.out[7]) * loud;
            o.signal = { x: b.x, y: b.y, id: b.id };
          }
          if (dist >= closest || dist > range || dx * ax + dy * ay < cos * dist)
            continue;
          closest = dist;
          u[7] = 1 - dist / range;
          u[8] = (ax * dy - ay * dx) / (dist || 1);
          u[9] = b.g[0] - g[0];
          o.other = { x: b.x, y: b.y, id: b.id };
        }
    // Sample edible stock in a local olfactory disc, including carrion.
    u[5] = u[6] = 0;
    for (
      let yy = Math.max(0, Math.floor(y - smell));
      yy <= Math.min(n - 1, y + smell);
      yy++
    )
      for (
        let xx = Math.max(0, Math.floor(x - smell));
        xx <= Math.min(n - 1, x + smell);
        xx++
      ) {
        const dx = xx + 0.5 - x,
          dy = yy + 0.5 - y,
          d2 = dx * dx + dy * dy;
        if (d2 >= smell * smell) continue;
        const k = yy * n + xx,
          score = (s.stock[k] * (1 - g[16]) + s.carrion[k] * g[16]) / (1 + d2);
        if (score > u[5]) {
          u[5] = score;
          u[6] = (ax * dy - ay * dx) / (Math.sqrt(d2) || 1);
          o.food = { x: xx + 0.5, y: yy + 0.5 };
        }
      }
    const front = at(s, x + ax * 0.85, y + ay * 0.85);
    o.probe = { x: clamp(x + ax * 0.85, 0, n), y: clamp(y + ay * 0.85, 0, n) };
    u[0] = 1 - c.e / capacity(g);
    u[1] = 1 - u[0];
    u[2] = c.hp / health(g);
    u[3] = c.age / lifespan(g);
    u[4] = temp(s, i) / 45;
    u[10] = 1 - habitat[s.tile[front]][2];
    u[11] = habitat[s.tile[front]][3];
    u[12] = c.pain;
    u[13] = clamp(c.age / maturity(g)) * u[1];
    u[14] = c.v / 4;
  }
}
