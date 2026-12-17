import { hue, TAU, mass } from "./model";
type C = CanvasRenderingContext2D;
export function oval(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string | CanvasGradient,
  angle = 0,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, TAU);
  c.fill();
}
export function line(
  c: C,
  x: number,
  y: number,
  X: number,
  Y: number,
  color: string,
  lw: number,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.stroke();
}
// Tiny specimens share quantized sprite artwork at overview scale.
const atlas = new Map<number, HTMLCanvasElement>();
function distant(
  c: C,
  h: number,
  x: number,
  y: number,
  angle: number,
  s: number,
) {
  const key = Math.round(h / 5) * 5;
  let sprite = atlas.get(key);
  if (!sprite) {
    sprite = document.createElement("canvas");
    sprite.width = 48;
    sprite.height = 32;
    const p = sprite.getContext("2d")!;
    oval(p, 25, 18, 18, 11, "#02161ab0");
    for (const d of [-1, 1])
      oval(p, 7, 16 + d * 3, 6, 3, "hsl(" + key + ",82%,70%)", d * -0.49);
    oval(p, 25, 15, 16, 10, "hsl(" + key + ",85%,58%)");
    oval(p, 25, 12, 10, 3, "hsl(" + key + ",90%,77%)");
    for (const d of [-1, 1]) oval(p, 35, 15 + d * 5, 2.7, 2.7, "#102233");
    atlas.set(key, sprite);
  }
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.drawImage(sprite, -1.7 * s, -1.13 * s, 3.4 * s, 2.26 * s);
  c.restore();
}
const poses = new Map<number, HTMLCanvasElement>();
// At high visible counts, cache a short gait cycle for each lineage.
export function school(
  c: C,
  sid: number,
  g: number[],
  x: number,
  y: number,
  angle: number,
  scale: number,
  t: number,
  v: number,
) {
  const phase = Math.floor(((t * (4 + v * 5) + g[23] * 40) * 8) / TAU) % 8;
  const id = sid * 8 + phase;
  let sprite = poses.get(id);
  if (!sprite) {
    sprite = document.createElement("canvas");
    sprite.width = 140;
    sprite.height = 100;
    creature(
      sprite.getContext("2d")!,
      g,
      78,
      50,
      0,
      22,
      ((phase * TAU) / 8 - g[23] * 40) / 4,
      0,
      "",
      1,
    );
    if (poses.size >= 640) poses.delete(poses.keys().next().value!);
    poses.set(id, sprite);
  }
  const k = scale / 22;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.drawImage(sprite, -78 * k, -50 * k, 140 * k, 100 * k);
  c.restore();
}
export function clearSchool() {
  poses.clear();
}
export function creature(
  c: C,
  g: number[],
  x: number,
  y: number,
  angle: number,
  scale: number,
  t: number,
  v = 0,
  action = "",
  quality = 2,
) {
  const h = hue(g),
    s = scale * (0.48 + 0.38 * mass(g)),
    rest = action === "Resting";
  const tone = (l: number, a = 1, d = 0) => `hsla(${h + d},87%,${l}%,${a})`;
  const beat = t * (rest ? 2 : 4 + v * 5) + g[23] * 40,
    wave = Math.sin(beat);
  if (s < 8 || (quality === 0 && s < 21)) {
    distant(c, h, x, y, angle, s);
    return;
  }
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(s * (0.86 + 0.25 * g[18]), s * (0.87 + 0.22 * g[4]));
  const width =
    (0.42 + g[4] * 0.23 + g[5] * 0.15) * (1 + 0.036 * Math.cos(t * 3));
  const detail = s > 14 && quality > 0,
    full = s > 28 && quality > 1;
  c.lineCap = "round";
  oval(c, -0.12, 0.15, 1.27, width + 0.08, "#00131c70");
  if (detail || action === "Reproducing") {
    const halo = c.createRadialGradient(0, 0, 0.2, 0, 0, 1.65);
    halo.addColorStop(0, tone(56, 0.17 + 0.18 * g[22]));
    halo.addColorStop(1, tone(45, 0));
    oval(c, 0, 0, 1.65, 1.65, halo);
  }
  if (action === "Reproducing") oval(c, 0, 0, 1.26, 0.98, "#8effc15c");
  const tail = 1 + Math.floor(g[18] * 5);
  for (let i = tail; i >= 1; i--) {
    const f = i / tail,
      tx = -0.58 - f * (0.64 + 0.65 * g[18]),
      ty = Math.sin(beat - f * 2.7) * f * 0.35;
    if (i === tail) {
      for (const side of [-1, 1])
        oval(
          c,
          tx - 0.18,
          ty + side * 0.11,
          0.43,
          0.09 + g[19] * 0.08,
          tone(65, 0.77, 24),
          -side * 0.45 + wave * 0.18,
        );
    }
    oval(c, tx, ty, 0.49 - f * 0.19, width * (1 - f * 0.74), tone(36 + f * 20));
    oval(
      c,
      tx,
      ty - 0.04,
      0.36 - f * 0.23,
      width * 0.51 * (1 - f * 0.67),
      tone(76, 0.9),
    );
  }
  for (const side of [-1, 1]) {
    const fins = g[19],
      legs = 1 + Math.round(g[20] * 3);
    for (let i = 0; i < legs; i++) {
      const px = 0.38 - i * 0.31,
        py = side * width * 0.69,
        dy = side * (width + 0.17 + g[20] * 0.34);
      const kick = 0.2 * Math.sin(beat + i * 1.8) * side;
      if (g[20] > 0.45) {
        line(c, px, py, px - 0.16 + kick, dy, tone(54), 0.082);
        line(
          c,
          px - 0.16 + kick,
          dy,
          px - 0.4 + kick,
          dy + side * 0.08,
          tone(75),
          0.057,
        );
        oval(c, px - 0.4 + kick, dy + side * 0.08, 0.083, 0.05, tone(85));
      }
      if (i < 2 && fins > 0.16) {
        c.save();
        c.translate(px, py);
        c.rotate(side * (0.33 + 0.21 * wave));
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(
          0.36,
          side * 0.26,
          -0.1,
          side * (0.35 + fins),
          -0.84 - fins * 0.47,
          side * (0.43 + fins * 0.46),
        );
        c.quadraticCurveTo(-0.52, side * 0.36, -0.38, 0);
        c.fillStyle = tone(60, 0.62, 28);
        c.fill();
        c.strokeStyle = tone(78, 0.82);
        c.lineWidth = 0.025;
        c.stroke();
        if (full)
          for (let k = 0; k < 4; k++)
            line(
              c,
              -0.1,
              0,
              -0.39 - 0.13 * k,
              side * (0.36 + fins * 0.37),
              tone(89, 0.42),
              0.012,
            );
        c.restore();
      }
    }
    if (detail) {
      const len = 0.34 + 0.78 * g[10];
      c.beginPath();
      c.moveTo(0.57, side * 0.2);
      c.quadraticCurveTo(
        0.91,
        side * 0.69,
        1 + len * 0.6,
        side * (len * 0.58 + wave * 0.09),
      );
      c.strokeStyle = tone(76, 0.84);
      c.lineWidth = 0.028;
      c.stroke();
      oval(
        c,
        1 + len * 0.6,
        side * (len * 0.58 + wave * 0.09),
        0.052,
        0.052,
        tone(86),
      );
      if (g[21] > 0.44)
        for (let k = 0; k < 3; k++) {
          const sx = 0.15 - 0.32 * k;
          c.fillStyle = tone(79);
          c.beginPath();
          c.moveTo(sx + 0.15, side * width * 0.68);
          c.lineTo(sx - 0.29, side * width * (1 + g[21] * 0.55));
          c.lineTo(sx - 0.15, side * width * 0.68);
          c.fill();
        }
    }
  }
  const shell = c.createLinearGradient(0, -width, 0, width);
  shell.addColorStop(0, tone(82));
  shell.addColorStop(0.26, tone(62));
  shell.addColorStop(0.66, tone(42));
  shell.addColorStop(1, tone(22));
  oval(c, -0.12, 0, 1.13, width, shell);
  for (let k = 0; k < (detail ? 5 : 3); k++) {
    const px = 0.36 - k * 0.285,
      l = width * (1 - 0.09 * k);
    if (g[4] > 0.52) oval(c, px, 0, 0.28, l, shell);
    for (const side of [-1, 1])
      oval(
        c,
        px,
        side * l * 0.55,
        0.054 + 0.093 * g[23],
        0.078,
        tone(80, 0.94, 55 * g[23]),
      );
    oval(c, px, 0, 0.125, 0.043 + 0.065 * g[22], tone(88, 0.93));
  }
  const strike = action === "Attacking",
    mouth = action === "Feeding" ? 0.08 * Math.sin(t * 18) : strike ? 0.24 : 0;
  oval(c, 0.66 + mouth, 0, 0.56, width * 0.84, shell);
  oval(c, 1.13 + mouth, 0, 0.111, 0.15, strike ? "#ff8b67" : tone(77));
  for (const side of [-1, 1]) {
    const ex = 0.89 + mouth,
      ey = side * width * 0.51;
    oval(c, ex, ey, 0.2, 0.16, tone(86));
    oval(c, ex, ey, 0.153, rest ? 0.032 : 0.144, "#021526");
    if (!rest) oval(c, ex + 0.042, ey - 0.047, 0.055, 0.05, "white");
    if (g[21] > 0.72 || strike)
      line(
        c,
        1.01 + mouth,
        side * 0.17,
        1.46 + mouth,
        side * 0.08,
        "#fff1c8",
        0.07,
      );
  }
  c.restore();
}
