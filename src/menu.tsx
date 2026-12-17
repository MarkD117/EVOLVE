import { useEffect, useRef } from "react";
import {
  Plus,
  Play,
  FolderOpen,
  Layers3,
  Settings2,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import { Logo, AudioButton, ScreenButton } from "./ui";
import { create, step } from "./engine";
import { creature, oval } from "./organism";
function Plankton() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const s = create({ size: 64, start: 38, limit: 60, seed: "Pelagos" });
    let raf = 0,
      last = 0;
    const loop = (now: number) => {
      const t = now / 1000,
        c = ref.current!.getContext("2d")!,
        w = innerWidth,
        h = innerHeight;
      if (c.canvas.width !== w || c.canvas.height !== h) {
        c.canvas.width = w;
        c.canvas.height = h;
      }
      if (now - last > 140) {
        step(s);
        last = now;
      }
      c.clearRect(0, 0, w, h);
      for (let i = 0; i < 165; i++) {
        const x = (i * 757 + Math.sin(t * 0.21 + i) * 18) % w,
          y = h - ((i * 459 + t * (3 + (i % 9))) % h);
        c.globalAlpha =
          (0.42 + 0.35 * Math.sin(i + t)) * Math.min(1, (x / w) * 1.6);
        const r = 0.45 + (i % 5) * 0.29;
        oval(c, x, y, r, r, i % 4 ? "#71fff9" : "#ffce74");
      }
      for (const a of s.people) {
        const x = w * (0.28 + (0.72 * a.x) / 64),
          y = (h * a.y) / 64;
        c.globalAlpha =
          0.35 *
          Math.max(0, Math.min(1, (x / w - 0.32) * 9)) *
          Math.min(1, Math.abs(y / h - 0.42) * 3);
        creature(c, a.g, x, y, a.angle, 6 + (a.id % 5), t, a.v, a.action, 1);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas className="plankton" ref={ref} />;
}
export function Menu({
  open,
  canResume,
  resume,
  muted,
  toggle,
}: {
  open: (p: string) => void;
  canResume: boolean;
  resume: () => void;
  muted: boolean;
  toggle: () => void;
}) {
  return (
    <main className="menu">
      <div className="art" />
      <Plankton />
      <div className="vignette" />
      <div className="corner row">
        <AudioButton muted={muted} toggle={toggle} />
        <ScreenButton />
      </div>
      <div className="intro">
        <Logo />
        <div className="tagline">Artificial Life Simulator</div>
        <nav>
          <button className="primary" onClick={() => open("New Simulation")}>
            <Plus />
            New Simulation <ArrowRight />
          </button>
          <button
            disabled={!canResume}
            title={
              !canResume
                ? "Available after starting a world"
                : "Resume the current world or newest save"
            }
            onClick={resume}
          >
            <Play />
            Continue Simulation
          </button>
          <button onClick={() => open("Load Simulation")}>
            <FolderOpen />
            Load Simulation
          </button>
          <button onClick={() => open("Scenario Presets")}>
            <Layers3 />
            Scenario Presets
          </button>
          <div className="divider" />
          <button onClick={() => open("Settings")}>
            <Settings2 />
            Settings
          </button>
          <button onClick={() => open("How It Works")}>
            <BookOpen />
            How It Works
          </button>
        </nav>
      </div>
      <footer>
        <span className="version">
          EVOLVE <i /> v1.0.0
        </span>
        <span className="caption">
          <i /> FIG. 01 <span /> <em>Aurelia lucida</em>
        </span>
      </footer>
    </main>
  );
}
