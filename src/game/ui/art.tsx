import type { DirtKind, PartId } from "../parts";
import { dirtColors, dirtShape, isSoft, makeSpecks } from "./dirt";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where each part sits on the bench drawing (360 units wide). */
export const partBox: Record<PartId, Box> = {
  screen: { x: 38, y: 18, w: 284, h: 160 },
  keyboard: { x: 46, y: 214, w: 268, h: 92 },
  touchpad: { x: 124, y: 316, w: 112, h: 56 },
  port: { x: 6, y: 232, w: 26, h: 52 },
  fan: { x: 34, y: 34, w: 88, h: 88 },
  heatsink: { x: 34, y: 10, w: 88, h: 22 },
  ram: { x: 216, y: 34, w: 104, h: 52 },
  board: { x: 134, y: 34, w: 74, h: 88 },
  ssd: { x: 216, y: 92, w: 104, h: 30 },
  battery: { x: 34, y: 140, w: 286, h: 92 },
};

/** The part of the drawing shown in a close-up. Tiny parts get their own larger drawing. */
export const closeBox: Record<PartId, Box> = {
  ...partBox,
  port: { x: 0, y: 0, w: 200, h: 130 },
  ram: { x: 0, y: 0, w: 240, h: 130 },
  heatsink: { x: 0, y: 0, w: 240, h: 130 },
};

const keyRows = [13, 13, 12, 11];

const Screen = () => (
  <g>
    <rect x="38" y="18" width="284" height="160" rx="3" fill="#0f2b46" />
    <path d="M38 178V98q70-46 140-8t144-24v112z" fill="#1d4f78" />
    <path d="M38 178v-42q80-30 160-4t124-18v64z" fill="#2f7aa8" />
    <circle cx="262" cy="58" r="17" fill="#ffd9a0" />
    <path d="M38 18h110L62 178H38z" fill="#fff" opacity=".07" />
  </g>
);

const Keyboard = () => (
  <g>
    <rect x="46" y="214" width="268" height="92" rx="5" fill="#15181d" />
    {keyRows.flatMap((count, r) => {
      const width = 260 / count;
      return Array.from({ length: count }, (_, i) => (
        <g key={`${r}-${i}`}>
          <rect x={50 + i * width} y={218 + r * 17.5} width={width - 2.5} height="15" rx="2.5" fill="#3a4049" />
          <rect x={50 + i * width + 1} y={218 + r * 17.5} width={width - 4.5} height="11.5" rx="2" fill="#4a515c" />
        </g>
      ));
    })}
    <rect x="50" y="288" width="56" height="14" rx="2.5" fill="#4a515c" />
    <rect x="109" y="288" width="118" height="14" rx="2.5" fill="#4a515c" />
    <rect x="230" y="288" width="80" height="14" rx="2.5" fill="#4a515c" />
  </g>
);

const Touchpad = () => (
  <g>
    <rect x="124" y="316" width="112" height="56" rx="6" fill="#6b7482" />
    <rect x="125.5" y="317.5" width="109" height="53" rx="5" fill="#7d8796" />
    <path d="M125.5 358h109M180 358v12" stroke="#6b7482" />
  </g>
);

const PortSmall = () => (
  <g>
    <rect x="16" y="240" width="14" height="36" rx="6" fill="#0c0e11" stroke="#aab4c2" strokeWidth="2" />
    <rect x="21" y="247" width="4" height="22" rx="2" fill="#d8a94a" />
  </g>
);

const PortClose = () => (
  <g>
    <rect width="200" height="130" fill="#59616e" />
    <path d="M0 0h200v14H0z" fill="#6f7989" />
    <rect x="22" y="34" width="156" height="66" rx="33" fill="#c3ccd8" />
    <rect x="29" y="41" width="142" height="52" rx="26" fill="#0c0e11" />
    <rect x="54" y="60" width="92" height="15" rx="4" fill="#23272e" />
    {Array.from({ length: 10 }, (_, i) => (
      <rect key={i} x={59 + i * 8.5} y="62" width="4.5" height="11" rx="1" fill="#e2b24e" />
    ))}
  </g>
);

const Fan = ({ spinning }: { spinning?: boolean }) => (
  <g>
    <rect x="34" y="34" width="88" height="88" rx="10" fill="#2a2f37" />
    <circle cx="78" cy="78" r="40" fill="#0e1013" />
    <g className={spinning ? "spin" : undefined} style={{ transformOrigin: "78px 78px" }}>
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d="M78 78q10-20 1-38q16 5 13 24z" fill={i % 2 ? "#59626f" : "#6a7482"} transform={`rotate(${(i * 360) / 11} 78 78)`} />
      ))}
      <circle cx="78" cy="78" r="13" fill="#8a95a5" />
      <circle cx="78" cy="78" r="8" fill="#a9b4c3" />
    </g>
  </g>
);

const HeatsinkSmall = () => (
  <g>
    <rect x="34" y="10" width="88" height="22" rx="2" fill="#8c4f2b" />
    {Array.from({ length: 21 }, (_, i) => (
      <rect key={i} x={36 + i * 4.1} y="11" width="2" height="20" fill="#d98a55" />
    ))}
  </g>
);

const HeatsinkClose = () => (
  <g>
    <rect width="240" height="130" fill="#22262d" />
    <rect x="12" y="16" width="216" height="98" rx="4" fill="#6e3b1e" />
    {Array.from({ length: 26 }, (_, i) => (
      <g key={i}>
        <rect x={16 + i * 8.1} y="18" width="5" height="94" fill="#d98a55" />
        <rect x={16 + i * 8.1} y="18" width="1.5" height="94" fill="#f0b185" />
      </g>
    ))}
  </g>
);

const RamSmall = () => (
  <g>
    <rect x="216" y="34" width="104" height="52" rx="3" fill="#1f5b3c" />
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={222 + i * 24} y="42" width="19" height="24" rx="2" fill="#14171b" />
    ))}
    <rect x="218" y="78" width="100" height="6" fill="#e2b24e" />
  </g>
);

const RamClose = () => (
  <g>
    <rect width="240" height="130" fill="#22262d" />
    <path d="M10 8h220v114h-98v-9h-8v9H10z" fill="#1f5b3c" />
    {[0, 1, 2, 3].map((i) => (
      <g key={i}>
        <rect x={20 + i * 52} y="18" width="44" height="48" rx="3" fill="#14171b" />
        <rect x={25 + i * 52} y="26" width="22" height="3" fill="#59626f" />
        <rect x={25 + i * 52} y="33" width="15" height="3" fill="#59626f" />
      </g>
    ))}
    {Array.from({ length: 34 }, (_, i) => i !== 18 && <rect key={i} x={14 + i * 6.3} y="88" width="4" height="34" fill="#edc05f" />)}
  </g>
);

const Board = () => (
  <g>
    <rect x="134" y="34" width="74" height="88" rx="3" fill="#24563f" />
    <path d="M140 44h20v14h30M140 112h16V96h40M202 50v26h-10" fill="none" stroke="#5f9a78" strokeWidth="1.5" />
    <rect x="150" y="62" width="34" height="34" rx="2" fill="#a9b4c3" />
    <rect x="155" y="67" width="24" height="24" rx="1" fill="#7d8796" />
    {[0, 1, 2, 3, 4].map((i) => (
      <rect key={i} x="192" y={82 + i * 7} width="9" height="4" rx="1" fill="#14171b" />
    ))}
    <circle cx="143" cy="80" r="4" fill="#c3ccd8" />
    <circle cx="143" cy="92" r="4" fill="#c3ccd8" />
  </g>
);

const Ssd = () => (
  <g>
    <rect x="216" y="92" width="104" height="30" rx="2" fill="#1a2b52" />
    <rect x="224" y="98" width="26" height="18" rx="1.5" fill="#0f1218" />
    <rect x="256" y="98" width="26" height="18" rx="1.5" fill="#0f1218" />
    <rect x="288" y="100" width="12" height="14" rx="1.5" fill="#0f1218" />
    <circle cx="315" cy="107" r="3" fill="#c3ccd8" />
  </g>
);

const Battery = () => (
  <g>
    <rect x="34" y="140" width="286" height="92" rx="6" fill="#15181d" />
    {[0, 1, 2].map((i) => (
      <rect key={i} x={40 + i * 93} y="146" width="88" height="80" rx="4" fill="#2a2f37" />
    ))}
    <rect x="52" y="160" width="58" height="34" rx="2" fill="#eef1f5" />
    <path d="M58 168h40M58 175h46M58 182h28" stroke="#6b7482" strokeWidth="2" />
  </g>
);

export function PartArt({ part, close, spinning }: { part: PartId; close?: boolean; spinning?: boolean }) {
  switch (part) {
    case "screen": return <Screen />;
    case "keyboard": return <Keyboard />;
    case "touchpad": return <Touchpad />;
    case "port": return close ? <PortClose /> : <PortSmall />;
    case "fan": return <Fan spinning={spinning} />;
    case "heatsink": return close ? <HeatsinkClose /> : <HeatsinkSmall />;
    case "ram": return close ? <RamClose /> : <RamSmall />;
    case "board": return <Board />;
    case "ssd": return <Ssd />;
    case "battery": return <Battery />;
  }
}

/** A lighter version of the close-up dirt, drawn over a part on the bench. */
export function BenchDirt({ part, kind }: { part: PartId; kind: DirtKind }) {
  const box = partBox[part];
  const shape = dirtShape[kind];
  const wide = Math.max(box.w, box.h);
  return (
    <g opacity={shape.alpha} pointerEvents="none">
      {isSoft(kind) && (
        <defs>
          {dirtColors[kind].map((color, i) => (
            <radialGradient key={i} id={`dirt-${kind}-${i}`}>
              <stop offset="0.35" stopColor={color} />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
      )}
      {makeSpecks(part, Math.round(shape.count * 0.35)).map((speck, i) => {
        const r = Math.min(wide * shape.size * (0.5 + speck.size) * (isSoft(kind) ? 0.85 : 0.6), box.h / 3, box.w / 3);
        return (
          <ellipse
            key={i}
            cx={box.x + r + speck.x * (box.w - 2 * r)}
            cy={box.y + r + speck.y * (box.h - 2 * r)}
            rx={r}
            ry={r * shape.stretch}
            fill={isSoft(kind) ? `url(#dirt-${kind}-${speck.shade > 0.5 ? 0 : 1})` : dirtColors[kind][speck.shade > 0.5 ? 0 : 1]}
          />
        );
      })}
    </g>
  );
}

/** The laptop from above, without its parts. */
export const TopShell = () => (
  <g>
    <rect x="24" y="10" width="322" height="382" rx="16" fill="#0b1f42" opacity=".28" />
    <rect x="18" y="4" width="324" height="188" rx="13" fill="#2a2f37" />
    <rect x="20" y="5" width="320" height="4" rx="2" fill="#4a515c" />
    <circle cx="180" cy="12" r="2" fill="#0c0e11" />
    <rect x="70" y="188" width="220" height="12" fill="#14171b" />
    <rect x="18" y="198" width="324" height="188" rx="13" fill="#4f5765" />
    <rect x="20" y="199" width="320" height="4" rx="2" fill="#78828f" />
  </g>
);

/** Screw positions on the underside. */
export const screwSpots = [
  [46, 34], [180, 34], [314, 34], [46, 214], [180, 214], [314, 214],
] as const;

export const BottomShell = ({ open }: { open: boolean }) => (
  <g>
    <rect x="24" y="8" width="322" height="244" rx="16" fill="#0b1f42" opacity=".28" />
    <rect x="18" y="2" width="324" height="244" rx="13" fill={open ? "#1b1f25" : "#4f5765"} />
    {open && <rect x="26" y="8" width="308" height="232" rx="8" fill="#22262d" />}
  </g>
);

export const BottomPanel = ({ bulging }: { bulging?: boolean }) => (
  <g>
    <rect x="24" y="8" width="312" height="232" rx="9" fill="#59616e" />
    {Array.from({ length: 9 }, (_, i) => (
      <rect key={i} x={76 + i * 9} y="64" width="4" height="40" rx="2" fill="#23272e" />
    ))}
    <rect x="212" y="68" width="74" height="32" rx="3" fill="#6f7989" />
    <path d="M220 78h48M220 86h34" stroke="#aab4c2" strokeWidth="2" />
    <rect x="60" y="226" width="240" height="6" rx="3" fill="#23272e" />
    {bulging && (
      <g>
        <ellipse cx="180" cy="162" rx="128" ry="42" fill="#7d8796" />
        <ellipse cx="172" cy="152" rx="98" ry="25" fill="#9aa5b4" />
        <path d="M62 178q118 50 236 0" fill="none" stroke="#3a4049" strokeWidth="3" />
      </g>
    )}
  </g>
);

export const Screw = ({ out }: { out: boolean }) => (
  <g>
    <circle r="11" fill="#2a2f37" />
    {!out && (
      <g>
        <circle r="8.5" fill="#d9c28a" />
        <path d="M-5 0H5M0-5V5" stroke="#5f4d20" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    )}
  </g>
);
