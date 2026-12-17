import {
  type World,
  type Log,
  HZ,
  TAU,
  random,
  clamp,
  habitat,
  daylight,
  index,
  temp,
} from "./model";
export function log(s: World, text: string, where: Partial<Log> = {}) {
  s.log.push({ time: s.tick / HZ, text, ...where });
  if (s.log.length > 1200) s.log.splice(0, 100);
}
export function effect(
  s: World,
  kind: string,
  x: number,
  y: number,
  r: number,
  duration = 1,
) {
  if (s.effects.length >= 400) s.effects.shift();
  s.effects.push({ x, y, r, duration, kind, start: s.tick / HZ });
}
export function terrain(s: World) {
  const n = s.config.size,
    islands = s.config.scenario === "The Archipelago";
  function noise(k: number) {
    const grid = Array.from({ length: (k + 1) ** 2 }, () => random(s));
    const smooth = (x: number) => x * x * (3 - 2 * x);
    return (x: number, y: number) => {
      const a = x * k,
        b = y * k,
        i = Math.floor(a) + Math.floor(b) * (k + 1),
        u = smooth(a % 1),
        v = smooth(b % 1);
      return (
        (grid[i] * (1 - u) + grid[i + 1] * u) * (1 - v) +
        (grid[i + k + 1] * (1 - u) + grid[i + k + 2] * u) * v
      );
    };
  }
  const h = noise(islands ? 8 : 4),
    m = noise(6),
    d = noise(13),
    f = noise(29),
    river = random(s) * TAU;
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) + 0.5) / n,
      y = (Math.floor(i / n) + 0.5) / n;
    const p = d(x, y),
      q = f(x, y),
      wet = m(x, y) * 0.75 + 0.25 * p;
    const edge = Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5));
    const z =
      0.69 * h(x, y) +
      0.21 * p +
      0.1 * q -
      (islands ? Math.max(0, edge - 0.4) * 3 : 0);
    const water = islands ? 0.52 : 0.29;
    const bend =
      Math.sin(y * 11 + river) * 0.095 +
      0.49 +
      0.07 * Math.sin(y * 6 + river) +
      0.09 * (p - 0.5);
    let t =
      z < water
        ? 4
        : z < water + 0.032
          ? 8
          : Math.abs(x - bend) < 0.012 + 0.012 * q
            ? 5
            : Math.hypot(x - 0.81, y - 0.75) + q * 0.042 < 0.102
              ? 9
              : y + 0.14 * (p - 0.5) < 0.105 || z > 0.82
                ? 7
                : z > 0.7
                  ? 3
                  : wet > 0.74
                    ? 6
                    : wet > 0.57
                      ? 1
                      : wet < 0.31
                        ? 2
                        : 0;
    s.tile.push(t);
    s.stock.push(habitat[t][1] * s.config.food * (0.2 + 0.8 * random(s)));
    s.heat.push((q - 0.5) * 3);
    s.fertility.push(1);
    s.carrion.push(0);
    s.deaths.push(0);
    s.traffic.push(0);
    s.flame.push(0);
  }
}
export function climate(s: World, weather: string, duration: number) {
  s.weather = weather;
  s.until = s.tick + Math.round(duration * HZ);
  log(s, weather + " conditions began");
}
export function environment(s: World) {
  const time = s.tick / HZ,
    scenario = s.config.scenario,
    n = s.config.size;
  if (s.tick >= s.until) {
    const r = random(s);
    climate(
      s,
      r < 0.52
        ? "Clear"
        : r < 0.79
          ? s.offset < -5
            ? "Snow"
            : "Rain"
          : r < 0.91
            ? "Mist"
            : "Drought",
      24 + random(s) * 50,
    );
  }
  const w = s.weather;
  const shift =
    (
      {
        Rain: -3,
        Drought: 10,
        Snow: -8,
        "Ice age": -23,
        Heatwave: 21,
      } as Record<string, number>
    )[w] || 0;
  s.offset =
    (daylight(s.tick) - 0.5) * 7 +
    Math.sin(((time / s.config.season) * TAU) / 4) * 10 +
    shift;
  if (scenario === "Ice Age") s.offset -= Math.min(38, time * 0.075);
  if (scenario === "Alien World") s.offset += Math.sin(time * 0.09) * 15;
  // Spread a one-second nutrient cycle across twelve steps.
  const rain =
    w === "Rain" ? 1.65 : w === "Drought" ? 0.13 : w === "Snow" ? 0.53 : 1;
  for (let i = s.tick % HZ; i < n * n; i += HZ) {
    const t = s.tile[i],
      a = habitat[t];
    s.carrion[i] *= 0.96;
    s.traffic[i] *= 0.989;
    if (s.flame[i] > 0) {
      s.flame[i]--;
      s.stock[i] = 0;
      if (t === 1) {
        s.tile[i] = 0;
        s.revision++;
      }
      const j = i + (random(s) < 0.5 ? 1 : n) * (random(s) < 0.5 ? -1 : 1);
      if (s.tile[j] === 1 && random(s) < 0.42 / rain) s.flame[j] = 6;
      continue;
    }
    const growth =
      s.config.regen *
      s.fertility[i] *
      a[6] *
      0.025 *
      rain *
      (0.55 + 0.45 * daylight(s.tick)) *
      clamp(1 - Math.abs(temp(s, i) - 20) * 0.021, 0.08);
    s.stock[i] = Math.max(
      0,
      Math.min(
        s.stock[i] + growth,
        Math.max(a[1] * s.config.food, s.stock[i] - 0.03),
      ),
    );
    if (
      t === 0 &&
      s.stock[i] > 0.7 &&
      random(s) < 0.00065 &&
      (s.tile[i - 1] === 1 || s.tile[i + n] === 1)
    ) {
      s.tile[i] = 1;
      s.revision++;
    } else if (t === 1 && s.stock[i] < 0.08 && random(s) < 0.015) {
      s.tile[i] = 0;
      s.revision++;
    }
  }
  if (s.effects.length)
    s.effects = s.effects.filter((e) => e.start + e.duration > time);
}
export const at = (s: World, x: number, y: number) =>
  index(s.config.size, x, y);
