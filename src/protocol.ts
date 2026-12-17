import type {
  World,
  Life,
  Config,
  Brush,
  Genome,
  Relative,
  Sample,
} from "./model";
export type Actor = Pick<
  Life,
  | "id"
  | "sid"
  | "x"
  | "y"
  | "g"
  | "v"
  | "angle"
  | "action"
  | "star"
  | "modified"
  | "gen"
>;
export type Scene = Omit<World, "people" | "archive" | "rng"> & {
  people: Actor[];
  selected?: Life;
  family: Relative[];
  actual: number;
  speed: number;
  summary: Sample;
};
export type Command =
  | { type: "start"; config: Config }
  | { type: "load"; state: World }
  | { type: "speed"; speed: number }
  | { type: "step" }
  | { type: "watch"; id: number; panel: string }
  | { type: "save"; slot: string }
  | { type: "brush"; brush: Brush; x: number; y: number }
  | { type: "edit"; id: number; op: string; name?: string; dna?: Genome }
  | { type: "visibility"; hidden: boolean };
export type Response =
  | { type: "frame"; frame: Partial<Scene>; reset: boolean }
  | { type: "save"; slot: string; state: World }
  | { type: "error"; message: string };
export const speeds = [0.5, 1, 2, 5, 10, 50, Infinity];
export const clock = (secs: number) =>
  [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, Math.floor(secs) % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
