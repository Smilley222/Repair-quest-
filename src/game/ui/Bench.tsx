import type { KeyboardEvent, ReactNode } from "react";
import { isDirty, type Action, type JobState } from "../engine";
import { parts, type PartId } from "../parts";
import { BenchDirt, BottomPanel, BottomShell, PartArt, Screw, TopShell, partBox, screwSpots } from "./art";

/** A drawing that behaves as a button for touch, mouse and keyboard. */
function Hotspot({ label, onPress, children, transform }: { label: string; onPress: () => void; children: ReactNode; transform?: string }) {
  const key = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onPress();
  };
  return (
    <g className="hotspot" role="button" tabIndex={0} aria-label={label} transform={transform} onClick={onPress} onKeyDown={key}>
      {children}
    </g>
  );
}

function BenchPart({ state, part, onOpen }: { state: JobState; part: PartId; onOpen: (part: PartId) => void }) {
  const box = partBox[part];
  const kind = state.job.dirty[part];
  const dirty = isDirty(state, part);
  return (
    <Hotspot label={`Inspect ${parts[part].name}${dirty ? ", dirty" : ""}`} onPress={() => onOpen(part)}>
      <PartArt part={part} />
      {part === "screen" && !state.on && <rect x="38" y="18" width="284" height="160" rx="3" fill="#0c0e11" opacity=".88" />}
      {kind && dirty && <BenchDirt part={part} kind={kind} />}
      {/* Small parts get a finger-sized target. */}
      <rect className="hit" x={box.x - (box.w < 40 ? 6 : 0)} y={box.y - (box.h < 40 ? 6 : 0)} width={Math.max(box.w, 38)} height={Math.max(box.h, 34)} rx="4" />
    </Hotspot>
  );
}

const outsideParts: PartId[] = ["screen", "keyboard", "touchpad", "port"];
const insideParts: PartId[] = ["fan", "heatsink", "board", "ram", "ssd", "battery"];

export function Bench({ state, act, onOpen }: { state: JobState; act: (action: Action) => void; onOpen: (part: PartId) => void }) {
  const out = state.screws.filter((there) => !there).length;
  return (
    <section className="bench" aria-label="Workbench">
      <svg className="bench-art" viewBox={state.flipped ? "0 -6 360 266" : "0 -6 360 406"} role="group" aria-label={state.flipped ? "Underside of the laptop" : "Top of the laptop"}>
        {state.charger && (
          <path
            d={state.flipped ? "M360 230q-14 0-18-14" : "M0 352q-2-50 8-94h12"}
            fill="none"
            stroke="#14213d"
            strokeWidth="7"
            strokeLinecap="round"
          />
        )}
        {!state.flipped && (
          <>
            <TopShell />
            {outsideParts.map((part) => (
              <BenchPart key={part} state={state} part={part} onOpen={onOpen} />
            ))}
          </>
        )}
        {state.flipped && <BottomShell open={state.open} />}
        {state.flipped && state.open && (
          <>
            {insideParts.map((part) => (
              <BenchPart key={part} state={state} part={part} onOpen={onOpen} />
            ))}
            <Hotspot label={state.batteryConnected ? "Unplug the battery connector" : "Plug in the battery connector"} onPress={() => act({ type: "battery" })}>
              <rect x="146" y="124" width="66" height="22" rx="3" fill="#14171b" />
              <g transform={state.batteryConnected ? undefined : "translate(0 13)"}>
                <rect x="152" y="127" width="54" height="13" rx="2" fill={state.batteryConnected ? "#ff6a3d" : "#c3ccd8"} />
                {[0, 1, 2, 3, 4].map((i) => (
                  <rect key={i} x={158 + i * 9} y="130" width="4" height="7" fill="#14171b" />
                ))}
              </g>
              <rect className="hit" x="140" y="116" width="78" height="40" rx="4" />
            </Hotspot>
          </>
        )}
        {state.flipped && !state.open && (
          <>
            <Hotspot label="Lift off the bottom panel" onPress={() => act({ type: "panel" })}>
              <BottomPanel bulging={state.job.swollenBattery} />
              <rect className="hit" x="24" y="8" width="312" height="232" rx="9" />
            </Hotspot>
            {screwSpots.map(([x, y], index) => (
              <Hotspot
                key={index}
                label={`${state.screws[index] ? "Take out" : "Put back"} screw ${index + 1}`}
                transform={`translate(${x} ${y})`}
                onPress={() => act({ type: "screw", index })}
              >
                <Screw out={!state.screws[index]} />
                <circle className="hit" r="22" />
              </Hotspot>
            ))}
          </>
        )}
      </svg>
      <div className="bench-actions">
        <button type="button" className="game-button quiet-button" onClick={() => act({ type: "charger" })}>
          {state.charger ? "Unplug charger" : "Plug in charger"}
        </button>
        <button type="button" className="game-button quiet-button" onClick={() => act({ type: "strap" })}>
          {state.strap ? "Take off wrist strap" : "Put on wrist strap"}
        </button>
        {state.open ? (
          <button type="button" className="game-button quiet-button" onClick={() => act({ type: "panel" })}>
            Close panel
          </button>
        ) : (
          <button type="button" className="game-button quiet-button" onClick={() => act({ type: "flip" })}>
            Flip over
          </button>
        )}
        {!state.on && (
          <button type="button" className="game-button quiet-button" onClick={() => act({ type: "boot" })}>
            Turn on
          </button>
        )}
        {state.flipped && (
          <button type="button" className="game-button danger-button" onClick={() => act({ type: "refuse" })}>
            Unsafe, stop job
          </button>
        )}
      </div>
      {state.flipped && !state.open && out > 0 && <p className="bench-count">{out} of 6 screws in the tray</p>}
    </section>
  );
}
