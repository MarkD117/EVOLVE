export const settings = {
  mute: true,
  quality: 2,
  monitor: false,
  autosave: true,
  milestones: true,
  nature: 32,
  water: 25,
  wind: 28,
  rain: 36,
  creatures: 23,
  disasters: 48,
  interface: 24,
  music: 27,
};
export type Settings = typeof settings;
export type Channel =
  | "nature"
  | "water"
  | "wind"
  | "rain"
  | "creatures"
  | "disasters"
  | "interface"
  | "music";
export const channels: Channel[] = [
  "nature",
  "water",
  "wind",
  "rain",
  "creatures",
  "disasters",
  "interface",
  "music",
];
export class AudioGarden {
  private ctx?: AudioContext;
  private buses = new Map<Channel, GainNode>();
  private step = 0;
  initialize() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const c = (this.ctx = new AudioContext());
    for (const name of channels) {
      const gain = c.createGain();
      gain.gain.value = 0;
      gain.connect(c.destination);
      this.buses.set(name, gain);
    }
    const noise = c.createBuffer(1, c.sampleRate * 5, c.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    for (const [name, freq, vol] of [
      ["wind", 235, 0.25],
      ["water", 880, 0.06],
      ["rain", 4200, 0.09],
    ] as const) {
      const src = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        amp = c.createGain();
      src.buffer = noise;
      src.loop = true;
      filter.type = "lowpass";
      filter.frequency.value = freq;
      amp.gain.value = vol;
      src.connect(filter).connect(amp).connect(this.buses.get(name)!);
      src.start();
    }
    setInterval(() => {
      if (c.state !== "running") return;
      const j = this.step++;
      this.note(
        "music",
        [146.83, 220, 293.66, 329.63, 246.94, 196][j % 6],
        7,
        0.085,
      );
      if (j % 3 === 0)
        this.note("nature", 1340 + Math.random() * 520, 0.42, 0.032);
      this.note("water", 510 + Math.random() * 160, 0.23, 0.036);
    }, 3200);
  }
  update(settings: Settings, weather: string) {
    const c = this.ctx;
    if (!c) return;
    this.buses.forEach((g, k) =>
      g.gain.setTargetAtTime(
        settings.mute || (k === "rain" && weather !== "Rain")
          ? 0
          : settings[k] / 100,
        c.currentTime,
        0.12,
      ),
    );
    if (settings.mute) void c.suspend();
    else void c.resume();
  }
  note(channel: Channel, freq = 640, duration = 0.13, volume = 0.07) {
    const c = this.ctx;
    if (!c || c.state !== "running") return;
    const osc = c.createOscillator(),
      gain = c.createGain(),
      t = c.currentTime;
    osc.frequency.value = freq;
    osc.frequency.exponentialRampToValueAtTime(
      freq *
        (channel === "music" ? 1.002 : channel === "disasters" ? 0.24 : 1.35),
      t + duration,
    );
    gain.gain.value = 0.00001;
    gain.gain.exponentialRampToValueAtTime(volume, t + duration * 0.24);
    gain.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    osc.connect(gain).connect(this.buses.get(channel)!);
    osc.start();
    osc.stop(t + duration + 0.01);
  }
}
export const sound = new AudioGarden();
