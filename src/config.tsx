import { useState } from "react";
import {
  Dices,
  ArrowRight,
  ChevronRight,
  Trash2,
  Upload,
  Orbit,
  Sun,
  Skull,
  Waves,
  Snowflake,
  Flame,
  Atom,
  SlidersHorizontal,
} from "lucide-react";
import { type Config, defaults, fields, presets, HZ } from "./model";
import { Modal, Button } from "./ui";
import { channels, type Settings } from "./sound";
import { clock } from "./protocol";
import type { Entry } from "./storage";
const icons = [
  Orbit,
  Sun,
  Skull,
  Waves,
  Snowflake,
  Flame,
  Atom,
  SlidersHorizontal,
];
export function Configure({
  preset,
  start,
  close,
  choose,
}: {
  preset: string;
  start: (c: Config) => void;
  close: () => void;
  choose: (name: string) => void;
}) {
  const [cfg, set] = useState({
    ...defaults,
    ...presets[preset][1],
    scenario: preset,
  });
  const invalid =
    cfg.start > cfg.limit ||
    !cfg.seed.trim() ||
    Object.entries(fields).some(([k, [, min, max, step]]) => {
      const v = cfg[k as keyof typeof fields];
      return v < min || v > max || (step >= 1 && !Number.isInteger(v));
    });
  return (
    <Modal title="New Simulation" close={close} wide>
      <div className="pair">
        <label>
          Scenario
          <select value={cfg.scenario} onChange={(e) => choose(e.target.value)}>
            {Object.keys(presets).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          World seed
          <div className="row">
            <input
              aria-label="World seed"
              value={cfg.seed}
              maxLength={70}
              onChange={(e) => set({ ...cfg, seed: e.target.value })}
            />
            <Button
              label="Random seed"
              icon={Dices}
              onClick={() =>
                set({
                  ...cfg,
                  seed: crypto
                    .getRandomValues(new Uint32Array(1))[0]
                    .toString(36)
                    .toUpperCase(),
                })
              }
            />
          </div>
        </label>
      </div>
      <p>{presets[preset][0]}</p>
      <div className="fields">
        {Object.entries(fields).map(([k, [label, min, max, step]]) => (
          <label key={k}>
            {label}
            <input
              type="number"
              step={step}
              min={min}
              max={max}
              value={cfg[k as keyof typeof fields]}
              onChange={(e) => set({ ...cfg, [k]: +e.target.value })}
            />
          </label>
        ))}
      </div>
      {invalid && (
        <p className="warn">
          Check the highlighted values, seed and population limit.
        </p>
      )}
      <div className="actions">
        <button
          onClick={() =>
            set({ ...defaults, ...presets[preset][1], scenario: preset })
          }
        >
          Reset parameters
        </button>
        <button
          className="primary"
          disabled={invalid}
          onClick={() => start(cfg)}
        >
          Start Simulation <ArrowRight />
        </button>
      </div>
    </Modal>
  );
}
export function Presets({
  close,
  choose,
}: {
  close: () => void;
  choose: (name: string) => void;
}) {
  return (
    <Modal title="Scenario Presets" close={close} wide>
      <div className="pair presets">
        {Object.entries(presets).map(([n, [desc]], i) => {
          const Icon = icons[i];
          return (
            <button key={n} onClick={() => choose(n)}>
              <Icon />
              <div>
                {n}
                <small>{desc}</small>
              </div>
              <ChevronRight />
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
export function Preferences({
  close,
  settings,
  set,
}: {
  close: () => void;
  settings: Settings;
  set: (s: Settings) => void;
}) {
  return (
    <Modal title="Settings" close={close}>
      <label>
        Graphics quality
        <select
          value={settings.quality}
          onChange={(e) => set({ ...settings, quality: +e.target.value })}
        >
          {["Low", "Balanced", "High"].map((v, i) => (
            <option value={i} key={i}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {(["monitor", "autosave", "milestones", "mute"] as const).map((k, i) => (
        <label className="switch" key={k}>
          {
            [
              "Performance monitor",
              "Autosave every 60 seconds",
              "Show milestones",
              "Mute all audio",
            ][i]
          }
          <input
            type="checkbox"
            checked={settings[k]}
            onChange={() => set({ ...settings, [k]: !settings[k] })}
          />
        </label>
      ))}
      <h3>Sound mix</h3>
      <div className="pair">
        {channels.map((k) => (
          <label key={k} className="channel">
            {k} · {settings[k]}%
            <input
              type="range"
              min="0"
              max="100"
              value={settings[k]}
              onChange={(e) => set({ ...settings, [k]: +e.target.value })}
            />
          </label>
        ))}
      </div>
      <p>
        Background tabs may run slowly or be suspended. Keep EVOLVE visible for
        the most consistent results.
      </p>
    </Modal>
  );
}
export function Saves({
  close,
  entries,
  select,
  remove,
  upload,
  save,
}: {
  close: () => void;
  entries: Entry[];
  select: (s: string) => void;
  remove: (s: string) => void;
  upload: (f: File) => void;
  save?: (s: string) => void;
}) {
  const [name, set] = useState("World " + (entries.length + 1));
  return (
    <Modal title={save ? "Save Simulation" : "Load Simulation"} close={close}>
      {save && (
        <div className="row">
          <input
            aria-label="Save name"
            value={name}
            onChange={(e) => set(e.target.value)}
            maxLength={60}
          />
          <button
            className="primary"
            disabled={!name.trim() || name.trim() === "Autosave"}
            onClick={() => save(name.trim())}
          >
            Save
          </button>
        </div>
      )}
      <h3>On this browser</h3>
      {!entries.length && <p>No local saves yet.</p>}
      {entries.map((e) => (
        <div key={e.slot} className="row saves">
          <button
            disabled={!!save && e.slot === "Autosave"}
            onClick={() => (save ? set(e.slot) : select(e.slot))}
          >
            <div>
              {e.slot}
              <small>
                {e.seed} · {clock(e.tick / HZ)} · {e.population} living ·{" "}
                {new Date(e.stamp).toLocaleString()}
              </small>
            </div>
            <ChevronRight />
          </button>
          <Button
            label={"Delete " + e.slot}
            icon={Trash2}
            onClick={() => remove(e.slot)}
          />
        </div>
      ))}
      {!save && (
        <label className="upload">
          <Upload />
          Import simulation
          <input
            hidden
            type="file"
            accept=".json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
              e.target.value = "";
            }}
          />
        </label>
      )}
    </Modal>
  );
}
export function Help({ close }: { close: () => void }) {
  return (
    <Modal title="How It Works" close={close}>
      <h3>Watch natural selection</h3>
      <p>
        Choose a scenario and seed. Each animal inherits physical traits and a
        recurrent neural network. Local signals activate neurons. Their outputs
        drive movement, feeding, attacks, rest, signalling and reproduction. No
        animal gets directions to food.
      </p>
      <p>
        Green flecks represent food. Activity and large bodies cost energy.
        Individuals that feed and reproduce pass on variants of their traits and
        neural weights. Nearby compatible parents can combine genes. A
        sufficiently different child starts a new branch. Entire populations can
        die out.
      </p>
      <h3>Explore your ecosystem</h3>
      <p>
        Click a creature to inspect it. Use the sensory overlay to see its
        vision cone, smell radius, food (lime), neighbour (coral), signal
        (violet) and terrain probe (white). Drag the world or click the minimap
        to travel. Use God Mode to paint with the left button and pan with the
        right.
      </p>
      {[
        "WASD / Drag|Move camera",
        "Scroll / + / −|Zoom",
        "Space / .|Pause or resume / single step",
        "1 – 7|Speed from 0.5× to maximum",
        "G / L / T|God Mode / Overlays / Tree",
        "H / F / M|Observation / Fullscreen / Mute",
        "Esc|Close panel or open menu",
      ].map((s) => (
        <div className="stat" key={s}>
          <b>{s.split("|")[0]}</b>
          {s.split("|")[1]}
        </div>
      ))}
      <p>
        Data and saves stay in this browser. Export a simulation for a portable
        copy. A background tab may be throttled or suspended by the browser.
      </p>
    </Modal>
  );
}
