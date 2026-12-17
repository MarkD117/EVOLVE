import { type ReactNode, useEffect, useRef } from "react";
import {
  X,
  type LucideIcon,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
} from "lucide-react";
import { creature } from "./organism";
export function Logo() {
  return (
    <div className="logo" role="img" aria-label="EVOLVE">
      <img src="./helix.svg" alt="" />
      <svg
        viewBox="0 0 363 51"
        fill="none"
        stroke="currentColor"
        strokeWidth="7.5"
        strokeLinejoin="round"
      >
        <path d="M1 5H45 M1 25.5H41 M1 46H45 M60 3L84 47L108 3 M149 4C132 4 124 10 124 25.5S132 47 149 47S174 41 174 25.5S166 4 149 4Z M197 2V46H235 M251 3L275 47L299 3 M317 5H362 M317 25.5H357 M317 46H362" />
      </svg>
    </div>
  );
}
export function Button({
  icon: Icon,
  label,
  active = false,
  onClick,
  children,
  disabled = false,
  className = "",
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick: () => void;
  children?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={
        className + (active ? " active" : "") + (!children ? " icon" : "")
      }
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon />
      {children}
    </button>
  );
}
export function AudioButton({
  muted,
  toggle,
}: {
  muted: boolean;
  toggle: () => void;
}) {
  return (
    <Button
      label={muted ? "Enable sound (M)" : "Mute sound (M)"}
      icon={muted ? VolumeX : Volume2}
      onClick={toggle}
    />
  );
}
export function ScreenButton() {
  return (
    <Button
      label="Toggle fullscreen (F)"
      icon={document.fullscreenElement ? Minimize : Maximize}
      onClick={fullscreen}
    />
  );
}
export function fullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen().catch(() => {});
}
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section
        className={"modal glass " + (wide ? "wide" : "")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header>
          <h2>{title}</h2>
          <Button label="Close" icon={X} onClick={close} />
        </header>
        <div className="body">{children}</div>
      </section>
    </div>
  );
}
export function Preview({
  g,
  v = 1,
  action = "",
}: {
  g: number[];
  v?: number;
  action?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let frame = 0;
    function loop(t: number) {
      const c = ref.current?.getContext("2d");
      if (c) {
        c.clearRect(0, 0, 500, 232);
        creature(c, g, 285, 116, -0.1, 79, t / 1000, v, action);
      }
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [g, v, action]);
  return <canvas className="portrait" width="500" height="232" ref={ref} />;
}
export function Download(name: string, text: string) {
  const url = URL.createObjectURL(
    new Blob([text], {
      type: name.endsWith("csv") ? "text/csv" : "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
