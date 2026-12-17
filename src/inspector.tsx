import { useState } from "react";
import {
  X,
  Star,
  Focus,
  ScanEye,
  Infinity as Eternal,
  Copy,
  Dna,
  Network,
  Pencil,
  GitFork,
  Save,
  ChevronRight,
} from "lucide-react";
import {
  inputs,
  outputs,
  traits,
  type Life,
  type Genome,
  health,
  capacity,
  diet,
  lifespan,
  maturity,
  preference,
  units,
} from "./model";
import type { Command, Scene } from "./protocol";
import { Button, Preview, Modal } from "./ui";
export type InspectProps = {
  s: Scene;
  send: (m: Command) => void;
  choose: (id: number) => void;
  open: (p: string) => void;
  follow: boolean;
  senses: boolean;
  toggle: (key: "follow" | "senses") => void;
  save: (g: Genome) => void;
};
export function Genes({ g }: { g: number[] }) {
  return (
    <div className="genegrid">
      {g.map((v, i) => (
        <div key={i}>
          <small>
            {traits[i]} · {Math.round(v * 100)}%
          </small>
          <meter min={0} max={1} value={v} />
        </div>
      ))}
    </div>
  );
}
export function Inspector({
  s,
  choose,
  send,
  open,
  follow,
  senses,
  toggle,
  save,
}: InspectProps) {
  const c = s.selected,
    sp = s.species.find((v) => v.id === c?.sid);
  if (!c || !sp) return null;
  const edit = (op: string, name?: string) =>
    send({ type: "edit", id: c.id, op, name });
  return (
    <section className="inspector glass">
      <header>
        <h2>{c.name}</h2>
        <Button
          label="Rename creature"
          icon={Pencil}
          onClick={() => {
            const name = prompt("Name this creature", c.name)?.trim();
            if (name) edit("rename", name);
          }}
        />
        <Button
          icon={Star}
          label="Favourite"
          active={c.star}
          onClick={() => edit("star")}
        />
        <Button icon={X} label="Close inspector" onClick={() => choose(0)} />
      </header>
      <div className="details">
        <div className="identity">
          <em>{sp.name}</em>
          <small>
            #{c.id} · Gen {c.gen}
          </small>
        </div>
        <Preview g={c.g} v={c.v} action={c.action} />
        <div className="identity">
          <strong>{c.action}</strong>
          <span>
            {diet(c.g)} {c.modified ? "· Modified" : ""}
          </span>
        </div>
        <div className="toolbar row">
          <Button
            icon={Focus}
            label="Follow"
            active={follow}
            onClick={() => toggle("follow")}
          >
            Follow
          </Button>
          <Button
            icon={ScanEye}
            label="Senses"
            active={senses}
            onClick={() => toggle("senses")}
          >
            Senses
          </Button>
          <Button
            icon={Eternal}
            label="Immortal"
            active={c.immortal}
            onClick={() => edit("immortal")}
          />
          <Button icon={Copy} label="Clone" onClick={() => edit("clone")} />
        </div>
        {[
          ["Health", c.hp / health(c.g)],
          ["Energy", c.e / capacity(c.g)],
          ["Hunger", 1 - c.e / capacity(c.g)],
        ].map(([label, v]) => (
          <div key={label} className="bar">
            {label}
            <progress max="1" value={v} />
            {Math.round(+v * 100)}%
          </div>
        ))}
        <button className="full active" onClick={() => open("Neural Network")}>
          <Network />
          Neural Network
          <ChevronRight />
        </button>
        <div className="pair">
          <button onClick={() => open("Genome")}>
            <Dna />
            Genome
          </button>
          <button onClick={() => open("Family")}>
            <GitFork />
            Family
          </button>
        </div>
        {Object.entries({
          Age: c.age.toFixed(1) + " s",
          Speed: c.v.toFixed(2) + " u/s",
          Distance: c.dist.toFixed(1) + " u",
          "Food eaten": c.eaten.toFixed(2),
          Kills: c.kills,
          Offspring: c.offspring,
          "Living children": s.people.filter((a) => c.children.includes(a.id))
            .length,
          Parents: c.parents.join(", ") || "Founder",
          "Preferred heat": preference(c.g).toFixed(1) + " °C",
          "Water affinity": Math.round(c.g[15] * 100) + "%",
          Maturity: maturity(c.g).toFixed(1) + " s",
          Lifespan: lifespan(c.g).toFixed(1) + " s",
        }).map(([k, v]) => (
          <div className="stat" key={k}>
            {k}
            <b>{v}</b>
          </div>
        ))}
        <h3>Inherited mutations</h3>
        <p>{c.changes.join(" · ") || "None recorded"}</p>
        <Genes g={c.g} />
        <button className="full" onClick={() => save({ g: c.g, w: c.w })}>
          <Save />
          Save genome
        </button>
      </div>
    </section>
  );
}
export function Family({
  s,
  choose,
  close,
}: {
  s: Scene;
  choose: (id: number) => void;
  close: () => void;
}) {
  const c = s.selected!;
  return (
    <Modal title={"Family · " + c.name} close={close}>
      {["Ancestors", "Descendants"].map((title, i) => {
        const direct = i ? c.children : c.parents;
        const ids = [
          ...direct,
          ...s.family
            .filter((a) => (i ? a.gen > c.gen : a.gen < c.gen))
            .map((a) => a.id)
            .filter((k) => !direct.includes(k)),
        ];
        return (
          <div key={title}>
            <h3>{title}</h3>
            {!ids.length && <p>{i ? "No offspring" : "Founding individual"}</p>}
            {ids.map((id) => {
              const b = s.family.find((v) => v.id === id),
                alive = s.people.some((a) => a.id === id);
              return (
                <button
                  className="full"
                  key={id}
                  disabled={!alive}
                  onClick={() => {
                    close();
                    choose(id);
                  }}
                >
                  {b ? b.name + " · Gen " + b.gen : "#" + id}
                  {direct.includes(id) ? (i ? " · Child" : " · Parent") : ""}
                  {!alive ? " · " + (b ? "Deceased" : "Archived") : ""}
                </button>
              );
            })}
          </div>
        );
      })}
      <p>
        Choose a living relative to trace its family. Shows up to 600 relatives
        in each direction, retaining the most recent 128 direct children per
        parent.
      </p>
    </Modal>
  );
}
export function GenomeEditor({
  dna,
  apply,
  close,
  save,
}: {
  dna: Genome;
  apply: (v: Genome) => void;
  close: () => void;
  save: (v: Genome) => void;
}) {
  const [g, set] = useState(dna.g),
    [w, weights] = useState(dna.w),
    [i, select] = useState(0);
  return (
    <Modal title="Genome editor" close={close} wide>
      <div className="fields">
        {g.map((v, k) => (
          <label key={k}>
            {traits[k]} · {Math.round(v * 100)}%
            <input
              type="range"
              min="0"
              max="1"
              step=".01"
              value={v}
              onChange={(e) =>
                set(g.map((a, j) => (j === k ? +e.target.value : a)))
              }
            />
          </label>
        ))}
      </div>
      <h3>Neural weights</h3>
      <div className="pair">
        <label>
          Synapse index · 0 to {w.length - 1}
          <input
            type="number"
            value={i}
            min={0}
            max={w.length - 1}
            onChange={(e) =>
              select(
                Math.max(
                  0,
                  Math.min(w.length - 1, Math.floor(+e.target.value)),
                ),
              )
            }
          />
        </label>
        <label>
          Weight · {w[i].toFixed(3)}
          <input
            type="range"
            min="-3"
            max="3"
            step=".01"
            value={w[i]}
            onChange={(e) =>
              weights(w.map((v, k) => (k === i ? +e.target.value : v)))
            }
          />
        </label>
      </div>
      <div className="actions">
        <button onClick={() => save({ g, w })}>
          <Save />
          Save genome
        </button>
        <button className="primary" onClick={() => apply({ g, w })}>
          Apply genome
        </button>
      </div>
    </Modal>
  );
}
export function Brain({ c, close }: { c: Life; close: () => void }) {
  const [hover, set] = useState(""),
    n = c.hidden.length;
  const labels = [inputs, c.hidden.map((_, i) => "H" + (i + 1)), outputs],
    values = [c.input, c.hidden, c.out];
  const pos = (k: number, i: number) => [
    164 + 230 * k,
    38 + ((i + 0.5) * 423) / values[k].length,
  ];
  const edges = [];
  let info = "Hover a neuron or synapse for live values";
  for (let j = 0; j < n; j++) {
    const [x, y] = pos(1, j);
    for (let i = 0; i < inputs.length; i++)
      edges.push({
        from: pos(0, i),
        to: [x, y],
        id: j * (inputs.length + 1) + i,
        name: inputs[i] + " → H" + (j + 1),
        value: c.input[i],
      });
    for (let i = 0; i < outputs.length; i++)
      edges.push({
        from: [x, y],
        to: pos(2, i),
        id: n * (inputs.length + 1 + i) + j,
        name: "H" + (j + 1) + " → " + outputs[i],
        value: c.hidden[j],
      });
    edges.push({
      from: [x, y],
      to: [x, y],
      id: j * (inputs.length + 1) + inputs.length,
      name: "H" + (j + 1) + " recurrent",
      value: c.previous[j],
    });
  }
  const links = edges.map(({ from, to, id, name, value }) => {
    const k =
      id < n * (inputs.length + 1)
        ? Math.floor(id / (inputs.length + 1))
        : id % n;
    const disabled = k >= units(c.g, n);
    const w = c.w[id],
      focus = hover === "w" + id,
      loop = from[0] === to[0];
    if (focus)
      info = `#${id}  ${name}   ·   weight ${w.toFixed(4)}   ·   source ${value.toFixed(4)}${disabled ? " · inactive" : ""}`;
    const path = loop
      ? `M${from.join(" ")}c40 -34 40 34 0 0`
      : `M${from.join(" ")}L${to.join(" ")}`;
    return (
      <path
        key={id}
        d={path}
        fill="none"
        stroke={w > 0 ? "#4ef5df" : "#ff8589"}
        strokeOpacity={
          focus
            ? 1
            : disabled
              ? 0.025
              : Math.min(0.83, 0.065 + Math.abs(value * w) * 0.58)
        }
        strokeWidth={focus ? 4 : 1 + Math.abs(w) * 0.65}
        onMouseEnter={() => set("w" + id)}
      />
    );
  });
  const nodes = labels.map((layer, k) =>
    layer.map((label, j) => {
      const [x, y] = pos(k, j),
        a = values[k][j],
        id = k + "-" + j,
        focus = hover === id,
        inactive = k === 1 && j >= units(c.g, n);
      if (focus)
        info =
          label +
          " · " +
          (k === 0
            ? "Sensory input"
            : k === 1
              ? "Recurrent hidden state"
              : "Action output") +
          " · " +
          a.toFixed(5) +
          (inactive ? " · inactive" : "");
      return (
        <g key={id} onMouseEnter={() => set(id)}>
          <circle
            cx={x}
            cy={y}
            r={focus ? 11 : 8}
            fill={a >= 0 ? "#40ebd4" : "#ff797d"}
            fillOpacity={0.15 + Math.abs(a) * 0.85}
            stroke={inactive ? "#38535a" : "#d7faff"}
          />
          {k !== 1 && (
            <text
              x={x + (k === 0 ? -16 : 16)}
              y={y + 4}
              textAnchor={k === 0 ? "end" : "start"}
            >
              {label} {a.toFixed(2)}
            </text>
          )}
        </g>
      );
    }),
  );
  return (
    <Modal title={"Neural Network · " + c.name} close={close} wide>
      <div className="legend">
        Positive <span>Negative</span> · Loops retain state · Memory feeds the
        next step
      </div>
      <svg className="network" viewBox="0 0 800 475">
        <g fill="#8aadb5">
          {["INPUT", "RECURRENT", "OUTPUT"].map((s, k) => (
            <text key={k} x={164 + 230 * k} y={22} textAnchor="middle">
              {s}
            </text>
          ))}
        </g>
        {links}
        {nodes}
      </svg>
      <div className="readout">{info}</div>
    </Modal>
  );
}
