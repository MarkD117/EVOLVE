import { useState, useRef, useMemo } from "react";
import { Download as Export, Minus, Plus, Scan, Focus } from "lucide-react";
import { type Scene, clock } from "./protocol";
import {
  metrics,
  type Metric,
  type Sample,
  type Species,
  preference,
  hue,
  biomes,
  index,
} from "./model";
import { Modal, Preview, Download, Button } from "./ui";
import { Genes } from "./inspector";
import { distance } from "./genetics";
function Graph({
  rows,
  value,
  title,
}: {
  rows: Sample[];
  value: (a: Sample) => number;
  title: string;
}) {
  const [hover, set] = useState(-1),
    values = rows.map(value),
    max = Math.max(...values, 0.01),
    min = Math.min(0, ...values),
    width = 640,
    h = 160;
  const last = rows.length - 1,
    at = hover < 0 || hover > last ? last : hover;
  const start = rows[0]?.time || 0,
    range = rows[last]?.time - start || 1;
  const x = (i: number) => ((rows[i].time - start) * width) / range,
    y = (i: number) => h - ((values[i] - min) / (max - min)) * h;
  const points = rows.map((_, i) => x(i) + "," + y(i)).join(" ");
  if (!rows.length) return <p>Collecting samples…</p>;
  return (
    <div className="graph">
      <div className="identity">
        <b>{title}</b>
        <strong>
          {values[at].toLocaleString(undefined, { maximumFractionDigits: 3 })} ·{" "}
          {clock(rows[at].time)}
        </strong>
      </div>
      <svg
        viewBox="-56 -10 704 180"
        onMouseMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - b.left) / b.width) * 704 - 56;
          set(
            rows.reduce(
              (best, _, i) =>
                Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best,
              0,
            ),
          );
        }}
        onMouseLeave={() => set(-1)}
      >
        {[0, 40, 80, 120, 160].map((v) => (
          <g key={v}>
            <path d={"M0 " + v + "h640"} stroke="#224149" />
            <text
              x={-9}
              y={v + 4}
              textAnchor="end"
              fill="#9ebac2"
              fontSize="11"
            >
              {+(max - ((max - min) * v) / h).toFixed(2)}
            </text>
          </g>
        ))}
        <polygon
          points={"0,160 " + points + " " + x(last) + ",160"}
          fill="#34ddc51c"
        />
        <polyline
          points={points}
          fill="none"
          stroke="#52eed7"
          strokeWidth="2.3"
        />
        <line x1={x(at)} x2={x(at)} y1="0" y2="160" stroke="#c1fffb88" />
        <circle cx={x(at)} cy={y(at)} r={4.5} fill="#bff" />
      </svg>
      <div className="identity">
        <small>{clock(rows[0].time)}</small>
        <small>
          {clock(rows[last].time)} · {rows.length} samples
        </small>
      </div>
    </div>
  );
}
function exportCsv(s: Scene) {
  const keys = Object.keys(metrics) as Metric[];
  const rows = [
    [
      "seconds",
      ...keys,
      "leader",
      "elder",
      "champion",
      ...s.species.map((sp) => sp.name),
    ].join(","),
  ];
  for (const a of s.history)
    rows.push(
      [
        a.time,
        ...keys.map((k) => a[k]),
        a.leader,
        a.elder,
        a.champion,
        ...s.species.map((sp) => a.counts[sp.id] || 0),
      ].join(","),
    );
  Download("evolve-census.csv", rows.join("\r\n"));
}
type Research = { s: Scene; close: () => void; choose: (id: number) => void };
export function Analytics({ s, close, choose }: Research) {
  const [metric, set] = useState<Metric>("population"),
    [species, select] = useState(0);
  const r = s.summary,
    leader = s.species.find((a) => a.id === r.leader);
  return (
    <Modal title="Analytics" close={close} wide>
      <div className="row">
        <select
          aria-label="Metric"
          value={metric}
          onChange={(e) => {
            set(e.target.value as Metric);
            select(0);
          }}
        >
          {Object.entries(metrics).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select
          aria-label="Species census"
          value={species}
          onChange={(e) => select(+e.target.value)}
        >
          <option value={0}>All species</option>
          {s.species.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <button onClick={() => exportCsv(s)}>
          <Export />
          CSV
        </button>
      </div>
      <Graph
        rows={s.history}
        title={species ? "Species population" : metrics[metric]}
        value={(a) => (species ? a.counts[species] || 0 : a[metric])}
      />
      <div className="pair">
        <button onClick={() => choose(r.elder)} disabled={!r.elder}>
          Oldest · #{r.elder}
        </button>
        <button onClick={() => choose(r.champion)} disabled={!r.champion}>
          Most offspring · #{r.champion}
        </button>
      </div>
      <p>
        Dominant species · {leader?.name || "None"} / Offspring record ·{" "}
        {s.champion.name || "None"} ({s.champion.offspring})
      </p>
      <div className="pair compact">
        {Object.entries(metrics).map(([k, v]) => (
          <div key={k} className="stat">
            {v}
            <b>
              {(s.history.at(-1)?.[k as Metric] ?? r[k as Metric]).toFixed(2)}
            </b>
          </div>
        ))}
      </div>
      <p>
        Latest census. Rates cover the interval since the preceding sample at
        collection. Diversity measures variation across normalized traits.
        Neural count measures active hidden units. Diet groups use inherited
        carnivory. Long histories retain progressively spaced samples.
      </p>
    </Modal>
  );
}
export function Tree({
  s,
  initial,
  close,
  choose,
}: Research & { initial: number }) {
  const [id, select] = useState(initial || s.species[0]?.id),
    [z, zoom] = useState(0.9),
    [pan, set] = useState([22, 22]);
  const drag = useRef<number[] | undefined>(undefined);
  const sp = s.species.find((a) => a.id === id) || s.species[0];
  const layout = useMemo(() => {
    const kids = new Map<number, Species[]>();
    for (const a of s.species) {
      const b = kids.get(a.parent) || [];
      b.push(a);
      kids.set(a.parent, b);
    }
    const nodes = new Map<number, number[]>();
    let row = 0;
    function visit(a: Species, x: number) {
      const y = row++ * 58;
      nodes.set(a.id, [x, y]);
      for (const b of kids.get(a.id) || []) visit(b, x + 194);
    }
    for (const a of kids.get(0) || []) visit(a, 0);
    return nodes;
  }, [s.species]);
  if (!sp) return null;
  const relative = s.species
    .filter((a) => a.id !== sp.id && a.n)
    .sort((a, b) => distance(a.mean, sp.mean) - distance(b.mean, sp.mean))
    .slice(0, 3);
  const member = s.people.find((a) => a.sid === id);
  const center = (i: number) => {
    const [x, y] = layout.get(i) || [0, 0];
    select(i);
    set([100 - x * z, 110 - y * z]);
  };
  const lineage = [];
  let current: Species | undefined = sp;
  while (current) {
    lineage.unshift(current);
    current = s.species[current.parent - 1];
  }
  return (
    <Modal title="Tree of Life" close={close} wide>
      <div className="row">
        <select
          aria-label="Species"
          value={id}
          onChange={(e) => center(+e.target.value)}
        >
          {s.species.map((a) => (
            <option value={a.id} key={a.id}>
              {a.name}
              {a.dead !== undefined ? " †" : ""}
            </option>
          ))}
        </select>
        <Button
          label="Zoom out tree"
          icon={Minus}
          onClick={() => zoom(Math.max(0.12, z * 0.8))}
        />
        <Button
          label="Zoom in tree"
          icon={Plus}
          onClick={() => zoom(Math.min(2, z * 1.25))}
        />
        <Button label="Center branch" icon={Scan} onClick={() => center(id)} />
      </div>
      <svg
        className="tree"
        onWheel={(e) =>
          zoom(Math.max(0.12, Math.min(2, z * Math.exp(-e.deltaY * 0.001))))
        }
        onPointerDown={(e) => {
          drag.current = [e.clientX - pan[0], e.clientY - pan[1]];
          if (e.target === e.currentTarget)
            e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current && e.buttons)
            set([e.clientX - drag.current[0], e.clientY - drag.current[1]]);
        }}
        onPointerUp={() => (drag.current = undefined)}
      >
        <g transform={`translate(${pan}) scale(${z})`}>
          {s.species.map((a) => {
            const [x, y] = layout.get(a.id)!,
              parent = layout.get(a.parent),
              dead = a.dead !== undefined;
            if (y * z + pan[1] < -52 * z || y * z + pan[1] > 300) return null;
            return (
              <g key={a.id} onClick={() => select(a.id)}>
                {parent && (
                  <path
                    d={`M${parent[0] + 156} ${parent[1] + 18}H${x - 19}V${y + 18}H${x}`}
                    stroke="#48737b"
                    fill="none"
                  />
                )}
                <rect
                  x={x}
                  y={y}
                  width={156}
                  height={36}
                  rx={8}
                  fill={id === a.id ? "#104d50" : "#10262e"}
                  stroke={id === a.id ? "#53f5dd" : "#2e5057"}
                />
                <circle
                  cx={x + 13}
                  cy={y + 18}
                  r={5}
                  fill={dead ? "#63747e" : `hsl(${hue(a.g)},84%,64%)`}
                />
                <text x={x + 23} y={y + 15} fill={dead ? "#809298" : "white"}>
                  {a.name}
                </text>
                <text x={x + 23} y={y + 28} fill="#87bab9">
                  {dead ? "Extinct" : a.n + " living"} · #{a.id}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      <div className="pair">
        <div>
          <Preview g={sp.mean} />
          {member && (
            <button className="full" onClick={() => choose(member.id)}>
              <Focus />
              Inspect living member
            </button>
          )}
        </div>
        <div>
          <h2>{sp.name}</h2>
          <p>
            Founder #{sp.founder} · {clock(sp.origin)} ·{" "}
            {biomes[s.tile[index(s.config.size, sp.x, sp.y)]]} site
            <br />
            {sp.n} living · {sp.peak} peak · {sp.births} total{" "}
            {sp.dead !== undefined ? "· Extinct " + clock(sp.dead) : ""}
          </p>
          <small>{lineage.map((a) => a.name).join(" → ")}</small>
          <p>{sp.change}</p>
          <small>
            Closest living species ·{" "}
            {relative.map((a) => a.name).join(", ") || "None"}
          </small>
        </div>
      </div>
      <Graph
        rows={s.history}
        value={(a) => a.counts[sp.id] || 0}
        title="Species population"
      />
      <h3>Mean traits · {preference(sp.mean).toFixed(1)} °C preferred</h3>
      <Genes g={sp.mean} />
    </Modal>
  );
}
