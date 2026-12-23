import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { JobState, Mistake } from "../engine";
import { isDirty, useTool as checkTool } from "../engine";
import { parts, toolIds, tools, type PartId, type ToolId } from "../parts";
import { PartArt, closeBox } from "./art";
import { dirtColors, dirtShape, isSoft, makeSpecks } from "./dirt";
import { sounds } from "./sound";

const columns = 16;
const rows = 10;
const reach = 0.13;
const doneAt = 0.93;

const spots = new Map<string, HTMLCanvasElement>();
/** A blurred dot, painted once per colour and then stamped. */
function softSpot(color: string): HTMLCanvasElement {
  const known = spots.get(color);
  if (known) return known;
  const spot = document.createElement("canvas");
  spot.width = spot.height = 64;
  const pen = spot.getContext("2d")!;
  const fade = pen.createRadialGradient(32, 32, 4, 32, 32, 32);
  fade.addColorStop(0, color);
  fade.addColorStop(0.4, `${color}c0`);
  fade.addColorStop(1, `${color}00`);
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 64, 64);
  spots.set(color, spot);
  return spot;
}

interface Props {
  state: JobState;
  part: PartId;
  onMistake: (mistake: Mistake) => void;
  onCleaned: () => void;
  onClose: () => void;
}

export function CloseUp({ state, part, onMistake, onCleaned, onClose }: Props) {
  const [tool, setTool] = useState<ToolId>("brush");
  const [held, setHeld] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "good" | "bad"; text: string } | null>(null);
  const [percent, setPercent] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cells = useRef(new Float32Array(columns * rows).fill(1));
  const pointer = useRef({ x: 0.5, y: 0.5, down: false, blocked: false, lastSound: 0 });

  const info = parts[part];
  const box = closeBox[part];
  const kind = state.job.dirty[part];
  const dirty = isDirty(state, part);
  const swollen = part === "battery" && state.job.swollenBattery;

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const draw = () => {
    const target = canvas.current;
    const pen = target?.getContext("2d");
    if (!target || !pen) return;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(target.clientWidth * scale);
    const height = Math.round(target.clientHeight * scale);
    if (target.width !== width || target.height !== height) {
      target.width = width;
      target.height = height;
    }
    pen.clearRect(0, 0, width, height);
    if (!kind || !dirty) return;
    const shape = dirtShape[kind];
    const soft = isSoft(kind) ? dirtColors[kind].map(softSpot) : null;
    for (const speck of makeSpecks(part, shape.count)) {
      const cell = Math.min(rows - 1, Math.floor(speck.y * rows)) * columns + Math.min(columns - 1, Math.floor(speck.x * columns));
      const left = cells.current[cell]!;
      if (left <= 0.02) continue;
      const r = width * shape.size * (0.4 + speck.size * 0.7) * (soft ? 1.3 : 1);
      pen.globalAlpha = Math.min(1, shape.alpha * (soft ? 1.35 : 1)) * left;
      if (soft) {
        pen.save();
        pen.translate(speck.x * width, speck.y * height);
        pen.rotate(speck.turn);
        pen.drawImage(soft[speck.shade > 0.5 ? 0 : 1]!, -r, -r * shape.stretch, 2 * r, 2 * r * shape.stretch);
        pen.restore();
        continue;
      }
      pen.fillStyle = dirtColors[kind][speck.shade > 0.5 ? 0 : 1];
      pen.beginPath();
      pen.ellipse(speck.x * width, speck.y * height, r, r * shape.stretch, speck.turn, 0, Math.PI * 2);
      pen.fill();
    }
    pen.globalAlpha = 1;
  };
  const drawLatest = useRef(draw);
  drawLatest.current = draw;

  useEffect(() => {
    drawLatest.current();
  }, [dirty]);
  useEffect(() => {
    const watcher = new ResizeObserver(() => drawLatest.current());
    if (canvas.current) watcher.observe(canvas.current);
    return () => watcher.disconnect();
  }, []);

  /** Applies the tool at one spot. Returns false when it should stop for this stroke. */
  const scrub = (x: number, y: number, strength: number): boolean => {
    const use = checkTool(state, part, tool, held);
    if (use.result === "mistake") {
      if (use.mistake.id === "fan-spin") setSpinning(true);
      sounds.wrong();
      setMessage({ tone: "bad", text: use.mistake.text });
      onMistake(use.mistake);
      return false;
    }
    if (use.result === "nothing") {
      // Keep the "clean" message when the player carries on rubbing a finished part.
      if (kind && !dirty) return false;
      setMessage({ tone: "info", text: use.text });
      return false;
    }
    const ratio = box.h / box.w;
    let total = 0;
    for (let i = 0; i < cells.current.length; i++) {
      const dx = ((i % columns) + 0.5) / columns - x;
      const dy = ((Math.floor(i / columns) + 0.5) / rows - y) * ratio;
      const near = 1 - Math.hypot(dx, dy) / reach;
      if (near > 0) cells.current[i] = Math.max(0, cells.current[i]! - strength * use.power * (0.4 + near));
      total += cells.current[i]!;
    }
    const cleanShare = 1 - total / cells.current.length;
    setMessage(null);
    setPercent(Math.min(100, Math.round((cleanShare / doneAt) * 100)));
    if (performance.now() - pointer.current.lastSound > 90) {
      pointer.current.lastSound = performance.now();
      sounds.scrub();
    }
    if (cleanShare >= doneAt) {
      sounds.clean();
      setPercent(100);
      setMessage({ tone: "good", text: `${info.name} is clean.` });
      onCleaned();
      return false;
    }
    drawLatest.current();
    return true;
  };

  const place = (event: PointerEvent) => {
    const area = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - area.left) / area.width, y: (event.clientY - area.top) / area.height };
  };
  const down = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const at = place(event);
    pointer.current = { ...pointer.current, ...at, down: true };
    pointer.current.blocked = !scrub(at.x, at.y, 0.35);
  };
  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    const last = pointer.current;
    if (!last.down || last.blocked) return;
    const at = place(event);
    const distance = Math.hypot(at.x - last.x, at.y - last.y);
    if (distance < 0.015) return;
    // Fill in fast strokes so quick swipes clean the whole path.
    const steps = Math.min(8, Math.ceil(distance / 0.06));
    for (let i = 1; i <= steps && !last.blocked; i++) {
      last.blocked = !scrub(last.x + ((at.x - last.x) * i) / steps, last.y + ((at.y - last.y) * i) / steps, Math.min(0.35, distance * 2.2));
    }
    last.x = at.x;
    last.y = at.y;
  };
  const up = () => {
    pointer.current.down = false;
    setSpinning(false);
  };
  const keys = (event: KeyboardEvent) => {
    const steps: Record<string, [number, number]> = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12], " ": [0, 0] };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    const at = pointer.current;
    at.x = Math.min(1, Math.max(0, at.x + step[0]));
    at.y = Math.min(1, Math.max(0, at.y + step[1]));
    scrub(at.x, at.y, 0.6);
  };

  return (
    <dialog ref={dialog} className="closeup" aria-labelledby="closeup-title" onClose={onClose}>
      <header>
        <h2 id="closeup-title">{info.name}</h2>
        <button type="button" className="game-button quiet-button" onClick={() => dialog.current?.close()}>
          Done
        </button>
      </header>
      <div className="closeup-body">
        <div className="closeup-stage">
          <div className="closeup-art" style={{ aspectRatio: `${box.w} / ${box.h}`, maxWidth: `calc(min(46dvh, 26rem) * ${box.w / box.h})` }}>
            <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} aria-hidden="true">
              <PartArt part={part} close spinning={spinning} />
            </svg>
            <canvas
              ref={canvas}
              tabIndex={0}
              role="img"
              aria-label={`${info.name}, ${dirty ? "dirty" : "clean"}. Drag over it to clean, or use the arrow keys.`}
              data-tool={tool}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onKeyDown={keys}
            />
          </div>
          <div className="progress-track" role="progressbar" aria-label="Cleaned" aria-valuenow={dirty ? percent : 100} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${dirty ? percent : 100}%` }} />
          </div>
          <p className="closeup-message" data-tone={message?.tone ?? "info"} role="status">
            {message?.text ?? (swollen ? "It should be flat, and it isn't." : dirty ? "Pick a tool, then rub the dirt away." : "Nothing to clean here.")}
          </p>
        </div>
        <div>
          {part === "fan" && (
            <button type="button" className="game-button hold" aria-pressed={held} onClick={() => setHeld(!held)}>
              {held ? "Holding the fan still" : "Hold the fan still"}
            </button>
          )}
          <div className="tool-tray" role="radiogroup" aria-label="Tools">
            {toolIds.map((id) => (
              <label key={id} className="tool">
                <input type="radio" name="tool" value={id} checked={tool === id} onChange={() => setTool(id)} />
                <ToolArt tool={id} />
                <span>{tools[id].name}</span>
              </label>
            ))}
          </div>
          <p className="tool-use">{tools[tool].use}.</p>
          <dl className="part-facts">
            <dt>What it does</dt>
            <dd>{info.what}</dd>
            <dt>What to look for</dt>
            <dd>{info.dirt}</dd>
            <dt>What not to do</dt>
            <dd>{info.dont}</dd>
          </dl>
        </div>
      </div>
    </dialog>
  );
}

function ToolArt({ tool }: { tool: ToolId }) {
  const art = {
    brush: <><path d="M20 4h8l-1 18h-6z" fill="#ff6a3d" /><path d="M17 22h14v6H17z" fill="#c3ccd8" /><path d="M16 28h16l-3 16h-3l-2-5-2 5h-4z" fill="#6b4a2f" /></>,
    air: <><rect x="15" y="16" width="18" height="28" rx="3" fill="#2b62b8" /><path d="M15 25h18v9H15z" fill="#fff" /><path d="M20 10h8v6h-8z" fill="#14213d" /><path d="M20 11H5" stroke="#ff6a3d" strokeWidth="3" /></>,
    cloth: <><path d="M6 14q18-8 36 0l-3 26q-15-6-30 0z" fill="#7fb2ee" /><path d="M12 20q12-5 24 0M12 28q12-5 23 0" fill="none" stroke="#fff" strokeWidth="2" /></>,
    swab: <><path d="M12 38 34 12" stroke="#e8d9b8" strokeWidth="4" /><ellipse cx="35" cy="11" rx="5" ry="8" transform="rotate(40 35 11)" fill="#fff" stroke="#c3ccd8" strokeWidth="1.5" /></>,
    pick: <path d="m8 42 3-7L38 5l3 3-29 29z" fill="#d9a860" />,
    spray: <><path d="M17 20h15l3 24H14z" fill="#5cc4d8" /><path d="M20 8h14v5h-4v7H20z" fill="#14213d" /><path d="M36 9l6-3M36 11h7M36 13l6 3" stroke="#5cc4d8" strokeWidth="2" /></>,
    vacuum: <><rect x="20" y="22" width="24" height="18" rx="8" fill="#a8324a" /><circle cx="26" cy="41" r="4" fill="#14213d" /><circle cx="39" cy="41" r="4" fill="#14213d" /><path d="M24 24Q10 4 7 36" fill="none" stroke="#14213d" strokeWidth="4" /><path d="M2 37h11v5H2z" fill="#14213d" /></>,
  }[tool];
  return <svg viewBox="0 0 48 48" aria-hidden="true">{art}</svg>;
}
