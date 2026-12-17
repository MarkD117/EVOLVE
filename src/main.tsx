import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/space-grotesk/index.css";
import "./style.css";
import { Menu } from "./menu";
import {
  Logo,
  Button,
  AudioButton,
  ScreenButton,
  Modal,
  Download,
  fullscreen,
} from "./ui";
import { Configure, Preferences, Presets, Saves, Help } from "./config";
import { Inspector, Brain, GenomeEditor, Family } from "./inspector";
import { Analytics, Tree } from "./research";
import { list, load, store, validate, type Entry } from "./storage";
import { View } from "./view";
import {
  type Command,
  type Response,
  type Scene,
  speeds,
  clock,
} from "./protocol";
import { type Settings, settings, sound } from "./sound";
import {
  type Brush,
  type Genome,
  type Log,
  type Config,
  biomes,
  layers,
  tools,
  HZ,
  traits,
  weightCount,
  seasons,
  defaults,
} from "./model";
import {
  Play,
  Pause,
  StepForward,
  Save,
  Settings2,
  Menu as Bars,
  WandSparkles,
  Layers,
  ChartNoAxesCombined,
  GitFork,
  ScrollText,
  Eye,
  EyeOff,
  Star,
  Minus,
  Plus,
  Scan,
  ChevronRight,
  ChevronDown,
  X,
  UsersRound,
  Dna,
  Sun,
  CloudRain,
  Cloud,
  Download as Export,
  RotateCcw,
  BookOpen,
  Home,
  FolderOpen,
  Activity,
  Map as MapIcon,
} from "lucide-react";

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key)!) ?? fallback;
  } catch {
    return fallback;
  }
}
const worker = new Worker(new URL("./worker.ts", import.meta.url), {
  type: "module",
});
const send = (command: Command) => worker.postMessage(command);
const speed = (speed: number) => send({ type: "speed", speed });
const step = () => send({ type: "step" });
function App() {
  const canvas = useRef<HTMLCanvasElement>(null),
    view = useRef<View | undefined>(undefined);
  const [s, frame] = useState<Scene>(),
    [menu, setMenu] = useState(true),
    [panel, open] = useState(""),
    [side, tool] = useState(""),
    [preset, setPreset] = useState(defaults.scenario);
  const [id, select] = useState(0),
    [branch, tree] = useState(0),
    [observe, hide] = useState(false),
    [feed, show] = useState(true),
    [map, showMap] = useState(true);
  const [prefs, settingsState] = useState<Settings>(() => ({
      ...settings,
      ...read("preferences", {}),
    })),
    [entries, update] = useState<Entry[]>([]),
    [message, notify] = useState("");
  const [brush, paint] = useState<Brush>({
      tool: "Food",
      r: 3,
      power: 1,
      terrain: 0,
    }),
    [library, saveLibrary] = useState<Record<string, Genome>>(() =>
      read("genomes", {}),
    ),
    [layer, setLayer] = useState("Natural");
  const [, redraw] = useState(0),
    timeout = useRef(0),
    previousSpeed = useRef(1),
    inMenu = useRef(true);
  const v = view.current;
  function toast(text: string) {
    notify(text);
    clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => notify(""), 3400);
  }
  function refresh() {
    void list()
      .then(update)
      .catch(() => toast("Local saves unavailable. Use Export instead."));
  }
  function change(p: Settings) {
    if (!p.mute) sound.initialize();
    settingsState(p);
    sound.update(p, s?.weather || "Clear");
    try {
      localStorage.setItem("preferences", JSON.stringify(p));
    } catch {
      toast("Storage unavailable");
    }
    if (view.current && view.current.quality !== p.quality) {
      view.current.quality = p.quality;
      view.current.refresh();
    }
  }
  const mute = () => change({ ...prefs, mute: !prefs.mute });
  const close = () => open("");
  function choose(n: number, focus = true) {
    const scene = view.current?.scene,
      a = scene?.people.find((a) => a.id === n);
    if (view.current) {
      view.current.id = n;
      view.current.follow = false;
      if (a && focus) view.current.focus(a.x, a.y);
    }
    select(n);
    if (n) {
      tool("");
      close();
    }
  }
  function toggle(key: "follow" | "senses") {
    if (v) {
      v[key] = !v[key];
      redraw((n) => n + 1);
    }
  }
  function saveGenome(dna: Genome) {
    const name = prompt(
      "Save genome as",
      "Genome " + (Object.keys(library).length + 1),
    )?.trim();
    if (!name) return;
    const next = { ...library, [name]: dna };
    try {
      localStorage.setItem("genomes", JSON.stringify(next));
      saveLibrary(next);
      toast("Genome saved in God Mode");
    } catch {
      toast("Could not save genome");
    }
  }
  function world() {
    close();
    tool("");
    hide(false);
    select(0);
    paint({ tool: "Food", r: 3, power: 1, terrain: 0 });
    setLayer("Natural");
    inMenu.current = false;
    setMenu(false);
    tree(0);
  }
  function start(config: Config) {
    if (
      s &&
      !confirm("Replace the current world? Unsaved changes will be lost.")
    )
      return;
    world();
    frame(undefined);
    send({ type: "start", config });
  }
  function restore(data: Parameters<typeof validate>[0]) {
    const state = validate(data);
    if (s && !confirm("Load this world and discard unsaved changes?")) return;
    world();
    frame(undefined);
    send({ type: "load", state });
    toast("World loaded · Paused");
  }
  async function loadSlot(slot: string) {
    try {
      restore(await load(slot));
    } catch {
      toast("This save could not be loaded");
    }
  }
  function resume() {
    if (s) {
      setMenu(false);
      inMenu.current = false;
      speed(previousSpeed.current);
      close();
    } else if (entries[0]) void loadSlot(entries[0].slot);
  }
  function mainMenu() {
    if (s) {
      previousSpeed.current = s.speed;
      speed(0);
    }
    inMenu.current = true;
    setMenu(true);
    close();
  }
  function configure(n: string) {
    setPreset(n);
    open("New Simulation");
  }
  function togglePlay() {
    if (s) {
      if (s.speed) {
        previousSpeed.current = s.speed;
        speed(0);
      } else speed(previousSpeed.current || 1);
    }
  }
  function sidebar(name: string) {
    tool((a) => (a === name ? "" : name));
  }
  function locate(e: Log) {
    if (e.id && s?.people.some((a) => a.id === e.id)) {
      choose(e.id);
      return;
    }
    if (e.sid) {
      tree(e.sid);
      open("Tree");
      return;
    }
    if (e.x !== undefined && e.y !== undefined) {
      v?.focus(e.x, e.y);
      close();
      return;
    }
    open("History");
  }
  useEffect(() => {
    const scene = new View(canvas.current!, send, (id) => choose(id, false));
    view.current = scene;
    scene.quality = prefs.quality;
    refresh();
    let stamp = 0,
      lastBirth = 0,
      lastEffect = -1;
    worker.onmessage = async ({ data: m }: MessageEvent<Response>) => {
      if (m.type === "error") {
        toast(m.message);
        return;
      }
      if (m.type === "save") {
        if (m.slot === ":export") {
          Download(
            "evolve-" + m.state.tick + ".json",
            JSON.stringify({ state: m.state, version: 1 }),
          );
          return;
        }
        try {
          await store(m.slot, m.state);
          refresh();
          if (m.slot !== "Autosave") toast("Saved · " + m.slot);
        } catch {
          toast("Save failed. Check browser storage or export a copy.");
        }
        return;
      }
      const next = { ...scene.scene, ...m.frame } as Scene;
      const force =
        m.reset ||
        !scene.scene ||
        next.speed !== scene.scene.speed ||
        next.selected?.id !== scene.scene.selected?.id ||
        !!m.frame.tile;
      scene.update(next, m.reset);
      if (force || !next.speed || performance.now() - stamp > 170) {
        frame(next);
        stamp = performance.now();
      }
      if (next.births > lastBirth)
        sound.note("creatures", 750 + (next.births % 8) * 31, 0.31, 0.06);
      lastBirth = next.births;
      const fx = next.effects.find((e) => e.r >= 2 && e.start > lastEffect);
      if (fx) {
        lastEffect = fx.start;
        sound.note("disasters", 140, 2, 0.22);
      }
      if (m.reset) lastEffect = -1;
    };
    worker.onerror = (e) => toast("Simulation error · " + e.message);
    const visibility = () =>
      send({ type: "visibility", hidden: document.hidden });
    const clear = () => scene.keys.clear(),
      redrawScreen = () => redraw((n) => n + 1);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", clear);
    document.addEventListener("fullscreenchange", redrawScreen);
    return () => {
      scene.stop();
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("fullscreenchange", redrawScreen);
    };
  }, []);
  useEffect(() => {
    if (!prefs.autosave) return;
    const i = setInterval(() => {
      if (!inMenu.current && view.current?.scene && !view.current.scene.extinct)
        send({ type: "save", slot: "Autosave" });
    }, 60000);
    return () => clearInterval(i);
  }, [prefs.autosave]);
  useEffect(() => {
    sound.update(prefs, s?.weather || "Clear");
  }, [s?.weather, prefs]);
  useEffect(() => {
    send({ type: "watch", id, panel });
  }, [id, panel, menu]);
  useEffect(() => {
    if (s && id && !s.people.some((a) => a.id === id)) {
      choose(0);
      if (["Neural Network", "Genome", "Family"].includes(panel)) close();
      toast("Selected organism died");
    }
  }, [s, id]);
  useEffect(() => {
    if (v) v.quiet = observe;
    if (v)
      v.brush =
        !observe && !menu && side === "God Mode" && !panel ? brush : undefined;
  }, [side, observe, brush, panel, menu, v]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "escape") {
        if (panel) close();
        else if (observe) hide(false);
        else if (side) tool("");
        else if (id) choose(0);
        else if (!menu) open("Simulation Menu");
        return;
      }
      if (k === "m" && !e.repeat) mute();
      if (k === "f" && !e.repeat) fullscreen();
      if (menu || panel || !s || !v) return;
      if (["w", "a", "s", "d"].includes(k)) v.keys.add(k);
      if (e.repeat) return;
      if (k === " ") {
        e.preventDefault();
        togglePlay();
      }
      if (k === ".") step();
      if (k === "h") hide(!observe);
      if (k === "g") {
        hide(false);
        sidebar("God Mode");
      }
      if (k === "l") {
        hide(false);
        sidebar("Overlays");
      }
      if (k === "t") open("Tree");
      if (k === "+" || k === "=") v.zoom(1.3);
      if (k === "-") v.zoom(0.77);
      if (k >= "1" && k <= "7" && k.length === 1) speed(speeds[+k - 1]);
    };
    const up = (e: KeyboardEvent) => v?.keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  });
  const log =
    s?.log
      .filter((e) => prefs.milestones || !e.award)
      .slice()
      .reverse() || [];
  const events = (limit: number) =>
    log.slice(0, limit).map((e, i) => (
      <button
        key={i}
        className={"event" + (e.award ? " award" : "")}
        onClick={() => locate(e)}
      >
        <time>{clock(e.time)}</time>
        {e.text}
      </button>
    ));
  const extinct = s?.extinct && !panel && !menu;
  const iconProps = { muted: prefs.mute, toggle: mute };
  const draft: Genome =
    brush.genome && s && brush.genome.w.length === weightCount(s.config.brain)
      ? brush.genome
      : {
          g: traits.map(() => 0.5),
          w: Array.from(
            { length: weightCount(s?.config.brain || 7) },
            () => Math.random() * 1.6 - 0.8,
          ),
        };
  return (
    <div
      onClickCapture={(e) => {
        if ((e.target as Element).closest("button")) sound.note("interface");
      }}
    >
      <canvas
        className={"world " + (side === "God Mode" ? "brush" : "")}
        ref={canvas}
        hidden={menu}
        aria-label="Living world"
      />
      {menu ? (
        <Menu
          open={(p) =>
            p === "New Simulation" ? configure(defaults.scenario) : open(p)
          }
          canResume={!!s || !!entries.length}
          resume={resume}
          {...iconProps}
        />
      ) : !s ? (
        <div className="loading">Growing world…</div>
      ) : observe ? (
        <div className="corner">
          <Button
            label="Show controls (H)"
            icon={Eye}
            onClick={() => hide(false)}
          />
        </div>
      ) : (
        <>
          <div className="top">
            <div className="glass worldName">
              <button
                className="brand"
                title="Simulation menu"
                onClick={() => open("Simulation Menu")}
              >
                <Logo />
              </button>
              <div>
                <b>{s.config.seed}</b>
                <small>
                  {clock(s.tick / HZ)} · Day {1 + Math.floor(s.tick / HZ / 90)}
                </small>
              </div>
            </div>
            <div className="glass playback row">
              <Button
                icon={s.speed ? Pause : Play}
                active={true}
                label={s.speed ? "Pause (Space)" : "Resume (Space)"}
                onClick={togglePlay}
              />
              <Button
                icon={StepForward}
                label="Single step (.)"
                onClick={step}
              />
              {speeds.map((n, i) => (
                <button
                  className={s.speed === n ? "active" : ""}
                  key={i}
                  title={"Set speed (" + (i + 1) + ")"}
                  onClick={() => speed(n)}
                >
                  {n === Infinity ? "Max" : n + "×"}
                </button>
              ))}
              <span title="Achieved speed">
                {s.speed ? s.actual.toFixed(1) + "×" : "Paused"}
              </span>
            </div>
            <div className="glass row utility">
              <Button
                icon={Save}
                label="Save simulation"
                onClick={() => open("Save Simulation")}
              />
              <AudioButton {...iconProps} />
              <Button
                icon={Settings2}
                label="Settings"
                onClick={() => open("Settings")}
              />
              <Button
                icon={Bars}
                label="Menu"
                onClick={() => open("Simulation Menu")}
              />
            </div>
          </div>
          <div className="glass row census">
            <span title="Population">
              <UsersRound />
              {s.people.length}
            </span>
            <span title="Living species">
              <Dna />
              {s.species.filter((a) => a.n).length}
            </span>
            <span>
              {s.weather === "Rain" ? (
                <CloudRain />
              ) : s.weather === "Clear" ? (
                <Sun />
              ) : (
                <Cloud />
              )}
              {seasons[Math.floor(s.tick / HZ / s.config.season) % 4]} ·{" "}
              {s.weather}
            </span>
            <span>{s.summary.temperature.toFixed(1)} °C</span>
          </div>
          <div className="rail glass">
            <Button
              icon={WandSparkles}
              label="God Mode (G)"
              active={side === "God Mode"}
              onClick={() => sidebar("God Mode")}
            />
            <Button
              icon={Layers}
              label="Overlays (L)"
              active={side === "Overlays"}
              onClick={() => sidebar("Overlays")}
            />
            <Button
              icon={ChartNoAxesCombined}
              label="Analytics"
              onClick={() => open("Analytics")}
            />
            <Button
              icon={GitFork}
              label="Tree of Life (T)"
              onClick={() => {
                tree(0);
                open("Tree");
              }}
            />
            <Button
              icon={ScrollText}
              label="History"
              onClick={() => open("History")}
            />
            <Button
              icon={Star}
              label="Favourites"
              active={side === "Favourites"}
              onClick={() => sidebar("Favourites")}
            />
            <Button
              icon={EyeOff}
              label="Observation mode (H)"
              onClick={() => hide(true)}
            />
          </div>
          {side && (
            <section className="drawer glass">
              <header>
                <h2>{side}</h2>
                <Button label="Close tools" icon={X} onClick={() => tool("")} />
              </header>
              {side === "God Mode" && (
                <>
                  <div className="brushControls">
                    <label>
                      Radius · {brush.r}
                      <input
                        type="range"
                        min="1"
                        max="22"
                        value={brush.r}
                        onChange={(e) =>
                          paint({ ...brush, r: +e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Strength · {Math.round(brush.power * 100)}%
                      <input
                        type="range"
                        min=".05"
                        max="1"
                        step=".05"
                        value={brush.power}
                        onChange={(e) =>
                          paint({ ...brush, power: +e.target.value })
                        }
                      />
                    </label>
                    {brush.tool === "Terrain" && (
                      <select
                        aria-label="Terrain"
                        value={brush.terrain}
                        onChange={(e) =>
                          paint({ ...brush, terrain: +e.target.value })
                        }
                      >
                        {biomes.map((b, i) => (
                          <option key={i} value={i}>
                            {b}
                          </option>
                        ))}
                      </select>
                    )}
                    {brush.tool === "Designed" && (
                      <>
                        <button className="full" onClick={() => open("Design")}>
                          Edit design
                        </button>
                        <select
                          aria-label="Saved genomes"
                          value=""
                          onChange={(e) => {
                            if (e.target.value)
                              paint({
                                ...brush,
                                genome: library[e.target.value],
                              });
                          }}
                        >
                          <option value="">Saved genomes</option>
                          {Object.entries(library)
                            .filter(
                              ([, a]) =>
                                a.w.length === weightCount(s.config.brain),
                            )
                            .map(([k]) => (
                              <option key={k}>{k}</option>
                            ))}
                        </select>
                      </>
                    )}
                    <small>Click world to apply · Right-drag to pan</small>
                  </div>
                  {Object.entries(tools).map(([title, names]) => (
                    <div key={title}>
                      <h3>{title}</h3>
                      <div className="pair toolgrid">
                        {names.map((name) => (
                          <button
                            key={name}
                            className={name === brush.tool ? "active" : ""}
                            onClick={() => {
                              paint({
                                ...brush,
                                tool: name,
                                genome:
                                  name === "Designed" ? draft : brush.genome,
                              });
                              if (name === "Designed") open("Design");
                            }}
                          >
                            {name}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </>
              )}
              {side === "Overlays" && (
                <>
                  {layers.map((l) => (
                    <button
                      key={l}
                      className={"full " + (layer === l ? "active" : "")}
                      onClick={() => {
                        setLayer(l);
                        v?.setLayer(l);
                      }}
                    >
                      {l}
                    </button>
                  ))}
                  <p>
                    Brighter regions show higher values. Temperature runs from
                    blue to red. Species use their founding colours.
                  </p>
                </>
              )}
              {side === "Favourites" && (
                <>
                  {!s.people.some((a) => a.star) && (
                    <p>Star a creature in its inspector to find it here.</p>
                  )}
                  {s.people
                    .filter((a) => a.star)
                    .map((a) => (
                      <button
                        key={a.id}
                        className="full"
                        onClick={() => choose(a.id)}
                      >
                        #{a.id} · {s.species.find((t) => t.id === a.sid)?.name}
                      </button>
                    ))}
                </>
              )}
            </section>
          )}
          {s.selected && id ? (
            <Inspector
              s={s}
              choose={choose}
              send={send}
              open={open}
              senses={!!v?.senses}
              follow={!!v?.follow}
              toggle={toggle}
              save={saveGenome}
            />
          ) : (
            <>
              <section className="glass feed">
                <button className="feedHead" onClick={() => show(!feed)}>
                  <Activity />
                  Events{feed ? <ChevronDown /> : <ChevronRight />}
                </button>
                {feed && events(3)}
              </section>
              <div className="minimap glass">
                <button className="feedHead" onClick={() => showMap(!map)}>
                  <MapIcon />
                  World map{map ? <ChevronDown /> : <ChevronRight />}
                </button>
                {map && (
                  <canvas
                    width="250"
                    height="250"
                    aria-label="Minimap"
                    ref={(el) => {
                      if (v) v.mini = el || undefined;
                    }}
                    onClick={(e) => {
                      const b = e.currentTarget.getBoundingClientRect();
                      v?.focus(
                        ((e.clientX - b.left) / b.width) * s.config.size,
                        ((e.clientY - b.top) / b.height) * s.config.size,
                      );
                    }}
                  />
                )}
              </div>
            </>
          )}
          <div className="bottom glass row">
            <Button
              icon={Minus}
              label="Zoom out"
              onClick={() => v?.zoom(0.73)}
            />
            <Button icon={Scan} label="Fit world" onClick={() => v?.home()} />
            <Button icon={Plus} label="Zoom in" onClick={() => v?.zoom(1.38)} />
            <ScreenButton />
          </div>
          {prefs.monitor && (
            <div className="monitor glass">
              {v?.fps} FPS · {s.actual.toFixed(2)}× · Step {s.tick} ·{" "}
              {s.people.length} active
            </div>
          )}
        </>
      )}
      {extinct && (
        <Modal title="Total extinction" close={() => open("Simulation Menu")}>
          <p>
            The last living organism has died. Time is paused. Your history is
            preserved.
          </p>
          <button
            className="full primary"
            onClick={() => {
              speed(1);
              send({
                type: "brush",
                brush: { tool: "New species", r: 1, power: 1, terrain: 0 },
                x: s.config.size / 2,
                y: s.config.size / 2,
              });
              v?.focus(s.config.size / 2, s.config.size / 2);
            }}
          >
            Introduce a new organism
          </button>
          <button className="full" onClick={() => start(s.config)}>
            Restart simulation
          </button>
          <button className="full" onClick={() => open("Load Simulation")}>
            Restore a save
          </button>
          <button className="full" onClick={() => open("History")}>
            View history
          </button>
        </Modal>
      )}
      {panel === "New Simulation" && (
        <Configure
          key={preset}
          preset={preset}
          close={close}
          start={start}
          choose={configure}
        />
      )}
      {panel === "Scenario Presets" && (
        <Presets close={close} choose={configure} />
      )}
      {panel === "How It Works" && <Help close={close} />}
      {panel === "Settings" && (
        <Preferences close={close} settings={prefs} set={change} />
      )}
      {panel === "Simulation Menu" && s && (
        <Modal title="Simulation Menu" close={close}>
          {[
            ["Save Simulation", Save],
            ["Load Simulation", FolderOpen],
            ["Settings", Settings2],
            ["How It Works", BookOpen],
          ].map(([label, Icon]) => (
            <button
              key={String(label)}
              className="full"
              onClick={() => open(String(label))}
            >
              <Icon />
              {String(label)}
            </button>
          ))}
          <button
            className="full"
            onClick={() => {
              send({ type: "save", slot: ":export" });
              close();
            }}
          >
            <Export />
            Export simulation
          </button>
          <button className="full" onClick={() => start(s.config)}>
            <RotateCcw />
            Restart simulation
          </button>
          <button className="full" onClick={mainMenu}>
            <Home />
            Main menu
          </button>
        </Modal>
      )}
      {["Load Simulation", "Save Simulation"].includes(panel) && (
        <Saves
          close={close}
          entries={entries}
          select={loadSlot}
          remove={async (slot) => {
            if (confirm("Delete " + slot + "?")) {
              await store(slot);
              refresh();
            }
          }}
          upload={async (f) => {
            try {
              if (f.size > 150000000) throw Error();
              restore(JSON.parse(await f.text()));
            } catch {
              toast("Invalid or incompatible EVOLVE file");
            }
          }}
          save={
            panel === "Save Simulation"
              ? (slot) => {
                  if (slot === ":export") {
                    toast("Choose another name");
                    return;
                  }
                  if (
                    !entries.some((a) => a.slot === slot) ||
                    confirm("Overwrite " + slot + "?")
                  ) {
                    send({ type: "save", slot });
                    close();
                  }
                }
              : undefined
          }
        />
      )}
      {s && panel === "Analytics" && (
        <Analytics s={s} choose={choose} close={close} />
      )}
      {s && panel === "Tree" && (
        <Tree s={s} initial={branch} choose={choose} close={close} />
      )}
      {s && panel === "History" && (
        <Modal title="World History" close={close}>
          <p>
            {s.births} births · {s.deathsTotal} deaths · {s.awards.length}{" "}
            milestones
          </p>
          {events(1200)}
        </Modal>
      )}
      {s?.selected && panel === "Neural Network" && (
        <Brain c={s.selected} close={close} />
      )}
      {s?.selected && panel === "Family" && (
        <Family s={s} choose={choose} close={close} />
      )}
      {s && ((panel === "Genome" && s.selected) || panel === "Design") && (
        <GenomeEditor
          dna={panel === "Genome" ? s.selected! : draft}
          close={close}
          save={saveGenome}
          apply={(dna) => {
            if (panel === "Genome")
              send({ type: "edit", id, op: "genes", dna });
            else paint({ ...brush, genome: dna });
            close();
          }}
        />
      )}
      {message && (
        <div role="status" className="toast glass">
          {message}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
