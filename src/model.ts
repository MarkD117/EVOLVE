export const HZ = 12,
  TAU = Math.PI * 2;
export const clamp = (n: number, min = 0, max = 1) =>
  Math.max(min, Math.min(max, n));
export const defaults = {
  seed: "Aurelia",
  scenario: "Primordial Soup",
  size: 112,
  start: 320,
  limit: 1600,
  mutation: 0.065,
  food: 1,
  regen: 1,
  difficulty: 1,
  season: 150,
  brain: 7,
  cost: 1,
  metabolism: 1,
};
export type Config = typeof defaults;
export const presets: Record<string, [string, Partial<Config>]> = {
  "Primordial Soup": [
    "Random founders in a temperate basin. Watch natural selection take hold.",
    {},
  ],
  Paradise: [
    "Plentiful food, mild seasons and low stress.",
    { food: 1.75, regen: 1.6, difficulty: 0.3 },
  ],
  "Survival of the Fittest": [
    "Crowded habitats and scarce, slow-growing resources.",
    { start: 650, food: 0.6, regen: 0.52, difficulty: 1.6 },
  ],
  "The Archipelago": [
    "Island habitats separated by expanses of open water.",
    { size: 144, start: 500 },
  ],
  "Ice Age": [
    "A falling temperature puts cold tolerance to the test.",
    { season: 100 },
  ],
  "The Great Extinction": [
    "A designed starting population with foraging and reproductive biases. Catastrophe at 90 seconds.",
    { start: 700, food: 1.3 },
  ],
  "Alien World": [
    "Strange colours, unstable temperatures and high variation.",
    { mutation: 0.16, difficulty: 1.8 },
  ],
  "Custom World": [
    "Set every parameter and choose a seed for repeatable experiments.",
    {},
  ],
};
export const fields: Record<
  Exclude<keyof Config, "scenario" | "seed">,
  [string, number, number, number]
> = {
  size: ["World width", 64, 192, 8],
  start: ["Initial population", 1, 5000, 1],
  limit: ["Population limit", 1, 6000, 1],
  mutation: ["Mutation probability", 0, 0.5, 0.005],
  food: ["Food abundance", 0, 3, 0.05],
  regen: ["Regrowth", 0, 3, 0.05],
  difficulty: ["Environmental stress", 0, 3, 0.05],
  season: ["Season length (s)", 20, 900, 10],
  brain: ["Hidden neurons", 3, 16, 1],
  cost: ["Reproduction cost", 0.5, 2, 0.05],
  metabolism: ["Metabolism", 0.2, 3, 0.05],
};
export const biomes = [
  "Grassland",
  "Forest",
  "Desert",
  "Mountain",
  "Lake",
  "River",
  "Swamp",
  "Snow",
  "Beach",
  "Volcanic",
  "Barrier",
];
// Local temperature in Celsius, carrying stock, drag, moisture, clarity, damage and productivity
export const habitat = [
  [20, 1, 1, 0.4, 1, 0, 1],
  [17, 1.35, 0.76, 0.65, 0.56, 0, 1.25],
  [35, 0.22, 0.93, 0.04, 1, 0.08, 0.28],
  [6, 0.23, 0.55, 0.18, 0.82, 0.16, 0.25],
  [15, 0.47, 0.54, 1, 0.78, 0.27, 0.68],
  [16, 0.73, 0.68, 1, 0.86, 0.17, 0.85],
  [24, 1.11, 0.63, 0.94, 0.52, 0.06, 0.93],
  [-7, 0.21, 0.76, 0.55, 0.9, 0.13, 0.34],
  [27, 0.52, 0.92, 0.35, 1, 0, 0.58],
  [49, 0.09, 0.75, 0.03, 0.69, 2, 0.07],
  [15, 0, 0, 0, 0, 0, 0],
];
export const traits = [
  "Size",
  "Speed",
  "Acceleration",
  "Strength",
  "Armour",
  "Health",
  "Capacity",
  "Efficiency",
  "Vision",
  "Field of view",
  "Smell",
  "Maturity",
  "Birth cost",
  "Lifespan",
  "Heat preference",
  "Water affinity",
  "Carnivory",
  "Hue",
  "Segments",
  "Fins",
  "Legs",
  "Horns",
  "Luminescence",
  "Pattern",
  "Neural density",
];
export const inputs = [
  "Hunger",
  "Energy",
  "Health",
  "Age",
  "Temperature",
  "Food strength",
  "Food bearing",
  "Neighbour proximity",
  "Neighbour bearing",
  "Relative mass",
  "Obstacle",
  "Water",
  "Recent damage",
  "Readiness",
  "Velocity",
  "Signal",
  "Memory",
  "Bias",
];
export const outputs = [
  "Thrust",
  "Turn",
  "Acceleration",
  "Eat",
  "Strike",
  "Reproduce",
  "Rest",
  "Signal",
  "Memory",
];
export type Genome = { g: number[]; w: number[] };
export type Target = { x: number; y: number; id?: number };
export type Life = Genome &
  Target & {
    id: number;
    sid: number;
    name: string;
    parents: number[];
    children: number[];
    gen: number;
    age: number;
    angle: number;
    v: number;
    hp: number;
    e: number;
    dist: number;
    kills: number;
    eaten: number;
    offspring: number;
    changes: string[];
    modified: boolean;
    immortal: boolean;
    star: boolean;
    input: number[];
    hidden: number[];
    previous: number[];
    out: number[];
    pain: number;
    action: string;
    born: number;
    sense: {
      x: number;
      y: number;
      a: number;
      range: number;
      angle: number;
      smell: number;
      food?: Target;
      other?: Target;
      probe?: Target;
      signal?: Target;
    };
  };
export type Species = {
  id: number;
  name: string;
  g: number[];
  origin: number;
  parent: number;
  founder: number;
  change: string;
  peak: number;
  n: number;
  births: number;
  dead?: number;
  mean: number[];
  x: number;
  y: number;
};
export type Log = {
  time: number;
  text: string;
  x?: number;
  y?: number;
  sid?: number;
  id?: number;
  award?: boolean;
};
export type Effect = {
  x: number;
  y: number;
  r: number;
  kind: string;
  start: number;
  duration: number;
};
export const metrics = {
  population: "Population",
  births: "Births / s",
  deaths: "Deaths / s",
  extinctions: "Species lost",
  lifespan: "Mean lifespan (s)",
  neurons: "Active hidden units",
  size: "Mean size",
  speed: "Mean speed",
  efficiency: "Efficiency",
  diversity: "Genetic diversity",
  mutations: "Mutations / birth",
  food: "Edible stock",
  temperature: "Temperature °C",
  predators: "Predators",
  herbivores: "Herbivores",
  modified: "Player modified",
  generation: "Highest generation",
  oldest: "Oldest living (s)",
  success: "Most offspring",
};
export type Metric = keyof typeof metrics;
export type Sample = Record<Metric, number> & {
  time: number;
  counts: Record<string, number>;
  leader: number;
  elder: number;
  champion: number;
};
export type Relative = {
  id: number;
  name: string;
  sid: number;
  parents: number[];
  children: number[];
  gen: number;
};
export type Land = {
  tile: number[];
  stock: number[];
  heat: number[];
  fertility: number[];
  carrion: number[];
  deaths: number[];
  traffic: number[];
  flame: number[];
  revision: number;
};
export type World = Land & {
  config: Config;
  rng: number;
  tick: number;
  sequence: number;
  people: Life[];
  species: Species[];
  log: Log[];
  effects: Effect[];
  weather: string;
  until: number;
  offset: number;
  record: number;
  ageRecord: number;
  leader: number;
  archive: Relative[];
  history: Sample[];
  births: number;
  deathsTotal: number;
  lifeTotal: number;
  mutations: number;
  last: number[];
  stride: number;
  awards: string[];
  champion: Relative & { offspring: number };
  extinct: boolean;
};
export const tools = {
  Life: [
    "Spawn",
    "Designed",
    "Clone",
    "Kill",
    "Heal",
    "Mutate",
    "New species",
    "Remove species",
    "Food",
  ],
  Habitat: [
    "Terrain",
    "Lake",
    "River",
    "Forest",
    "Clear",
    "Warm",
    "Cool",
    "Barrier",
    "Island",
    "Fertilise",
    "Deplete",
  ],
  Events: [
    "Meteor",
    "Wildfire",
    "Flood",
    "Drought",
    "Ice age",
    "Heatwave",
    "Eruption",
    "Mass extinction",
    "Violet fever",
  ],
};
export type Brush = {
  tool: string;
  r: number;
  power: number;
  terrain: number;
  genome?: Genome;
};
export const layers = [
  "Natural",
  "Population",
  "Food",
  "Temperature",
  "Species",
  "Deaths",
  "Movement",
  "Diversity",
];
export const seasons = ["Spring", "Summer", "Autumn", "Winter"];
export const seasonIndex = (s: World) =>
  Math.floor(s.tick / HZ / s.config.season) % 4;
export const daylight = (tick: number) =>
  0.5 + 0.5 * Math.cos(((tick / HZ) * TAU) / 90);
export const health = (g: number[]) => 58 + g[5] * 80;
export const capacity = (g: number[]) => 84 + g[6] * 60;
export const maturity = (g: number[]) => 12 + g[11] * 20;
export const lifespan = (g: number[]) => 92 + g[13] * 130;
export const preference = (g: number[]) => g[14] * 48 - 6;
export const mass = (g: number[]) => 0.52 + g[0] * 1.18;
export const diet = (g: number[]) =>
  g[16] < 0.36 ? "Herbivore" : g[16] > 0.66 ? "Predator" : "Omnivore";
export const units = (g: number[], n: number) =>
  Math.min(n, Math.ceil(n * (0.45 + 0.55 * g[24])));
export const weightCount = (n: number) =>
  n * (inputs.length + 1 + outputs.length);
export const hue = (g: number[]) => Math.round(g[17] * 360);
export const temp = (s: World, i: number) =>
  habitat[s.tile[i]][0] + s.heat[i] + s.offset;
export function hash(str: string) {
  let n = 2166136261;
  for (const c of str) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return n >>> 0;
}
export function random(s: { rng: number }) {
  let t = (s.rng = (s.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function index(n: number, x: number, y: number) {
  return clamp(Math.floor(x), 0, n - 1) + clamp(Math.floor(y), 0, n - 1) * n;
}
export const relative = ({
  id,
  name,
  sid,
  parents,
  children,
  gen,
}: Life): Relative => ({ id, name, sid, parents, children, gen });
