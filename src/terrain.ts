import { random, hash, clamp } from "./model";
import type { Scene } from "./protocol";
import { oval, line } from "./organism";
const colours = [
  "#357457",
  "#164b40",
  "#be9053",
  "#536465",
  "#0b5164",
  "#187f8a",
  "#376457",
  "#aacad1",
  "#c4b376",
  "#673f43",
  "#192330",
];
export function backdrop(scene: Scene, quality: number) {
  const n = scene.config.size,
    k = quality === 0 ? 8 : quality === 1 ? 13 : 19;
  const canvas = document.createElement("canvas"),
    s = (canvas.width = canvas.height = n * k);
  const c = canvas.getContext("2d")!,
    rng = { rng: hash(scene.config.seed) },
    r = () => random(rng);
  const tex = document.createElement("canvas");
  tex.width = tex.height = n;
  const tc = tex.getContext("2d")!;
  for (let i = 0; i < n * n; i++) {
    tc.fillStyle = colours[scene.tile[i]];
    tc.fillRect(i % n, Math.floor(i / n), 1, 1);
  }
  c.drawImage(tex, 0, 0, s, s);
  // Warp interpolated biome borders and apply multiscale relief and grain.
  const seed = rng.rng;
  const pic = c.getImageData(0, 0, s, s),
    data = pic.data,
    copy = data.slice(),
    a = new Float32Array(s),
    b = a.slice();
  for (let x = 0; x < s; x++) {
    a[x] = Math.sin((x * 0.31) / k) + 0.48 * Math.sin((x * 2.3) / k);
    b[x] = Math.sin((x * 4.8) / k);
  }
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const i = (y * s + x) * 4,
        u = clamp(x + Math.round(k * (a[y] * 0.23 + b[x] * 0.08)), 0, s - 1),
        v = clamp(y + Math.round(k * (a[x] * 0.22 + b[y] * 0.07)), 0, s - 1),
        j = (v * s + u) * 4;
      const shade =
        0.96 + (r() - 0.5) * 0.13 + 0.065 * (a[y] + a[x]) + 0.04 * b[x] * b[y];
      for (let chan = 0; chan < 3; chan++)
        data[i + chan] = copy[j + chan] * shade;
    }
  c.putImageData(pic, 0, 0);
  c.scale(k, k);
  for (let i = 0; i < n * n; i++) {
    rng.rng = (Math.imul(i + 1, 1580030173) ^ seed) >>> 0;
    const x = (i % n) + r(),
      y = Math.floor(i / n) + r(),
      t = scene.tile[i],
      water = t === 4 || t === 5;
    if (water) {
      const edge = [1, -1, n, -n].some(
        (d) => scene.tile[i + d] !== 4 && scene.tile[i + d] !== 5,
      );
      if (edge) {
        const glow = c.createRadialGradient(x, y, 0.03, x, y, 1.3);
        glow.addColorStop(0, "#52e6bf36");
        glow.addColorStop(1, "#52e6bf00");
        oval(c, x, y, 1.3, 1.3, glow);
        for (let j = 0; j < 4; j++)
          oval(
            c,
            x + r() - 0.5,
            y + r() - 0.5,
            0.05 + r() * 0.11,
            0.013,
            "#c7ffff50",
          );
      }
      if (r() < 0.4) oval(c, x, y, 0.14 + r() * 0.49, 0.025, "#82fff53a");
      continue;
    }
    if (
      (t === 7 && r() < 0.86) ||
      (t === 3 && r() < 0.48) ||
      (t === 9 && r() < 0.46)
    ) {
      oval(c, x, y, 0.15 + r() * 0.35, 0.05 + r() * 0.2, "#192b382b", -0.3);
      continue;
    }
    if (t === 3 || t === 7 || t === 9 || t === 10 || r() < 0.032) {
      const z = t === 3 || t === 10 ? 0.37 + r() * 1.23 : 0.12 + r() * 0.57;
      oval(c, x + 0.11, y + 0.16, z * 1.2, z * 0.78, "#061b2059");
      c.fillStyle =
        t === 7
          ? "#d7e9ed"
          : t === 9
            ? "#422e39"
            : r() < 0.5
              ? "#304652"
              : "#435461";
      c.beginPath();
      c.moveTo(x - z, y);
      c.lineTo(x - z * 0.25, y - z);
      c.lineTo(x + z, y + 0.1);
      c.lineTo(x, y + z * 0.44);
      c.fill();
      c.fillStyle = t === 7 ? "#abd0da" : t === 9 ? "#ce5742" : "#819899";
      c.beginPath();
      c.moveTo(x - z, y);
      c.lineTo(x - z * 0.25, y - z);
      c.lineTo(x + 0.05, y - z * 0.52);
      c.lineTo(x - 0.36 * z, y - 0.1);
      c.fill();
      if (t === 3 && z > 1.12) {
        c.fillStyle = "#b1ccce";
        c.beginPath();
        c.moveTo(x - z * 0.59, y - z * 0.54);
        c.lineTo(x - z * 0.25, y - z);
        c.lineTo(x + 0.31 * z, y - 0.48 * z);
        c.lineTo(x - z * 0.13, y - 0.61 * z);
        c.lineTo(x - z * 0.22, y - 0.52 * z);
        c.fill();
      }
      if (t === 9) line(c, x, y, x - 0.19, y + 0.22, "#ffa24f", 0.053);
    } else if (t === 1 || ((t === 0 || t === 6) && r() < 0.14)) {
      const z = (t === 1 ? 0.36 : 0.18) + r() * 0.46;
      oval(c, x + 0.12, y + 0.23, z * 1.14, z, "#041d23a3");
      for (let j = 0; j < 6; j++) {
        const u = x + (r() - 0.5) * z,
          v = y + (r() - 0.5) * z;
        oval(c, u, v, z * 0.62, z * 0.54, t === 1 ? "#103c32" : "#20583f");
        oval(
          c,
          u - 0.04,
          v - 0.1,
          z * 0.51,
          z * 0.42,
          j % 2 ? "#256443" : "#347850",
        );
        oval(c, u - 0.13, v - 0.22, z * 0.29, z * 0.18, "#70a853a6");
      }
    } else {
      for (let j = 0; j < 4; j++)
        oval(
          c,
          x + r() - 0.5,
          y + r() - 0.5,
          0.015 + r() * 0.049,
          0.023 + r() * 0.12,
          j % 2 ? "#041f323d" : "#ebf39845",
          0.5,
        );
    }
  }
  if (scene.config.scenario === "Alien World") {
    c.filter = "hue-rotate(134deg)";
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(canvas, 0, 0);
  }
  return canvas;
}
