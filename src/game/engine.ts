import { runLine } from "./commands";
import type { Job } from "./jobs";
import { cleaningPower, inWords, parts, type PartId, type ToolId } from "./parts";

export const screwCount = 6;

export interface Line {
  kind: "input" | "output" | "clue" | "system";
  text: string;
}
export interface Mistake {
  id: string;
  text: string;
}
export interface JobState {
  job: Job;
  on: boolean;
  charger: boolean;
  strap: boolean;
  flipped: boolean;
  /** True where a screw is in place. */
  screws: boolean[];
  open: boolean;
  batteryConnected: boolean;
  clean: PartId[];
  ran: string[];
  verified: string[];
  learned: string[];
  seen: PartId[];
  diagnosed: boolean;
  /** How many of the job's clues have been read. */
  clues: number;
  /** The player asked for the answer. Costs one star. */
  gaveUp: boolean;
  lines: Line[];
  mistakes: Mistake[];
  note: { tone: "info" | "good" | "bad"; text: string } | null;
  outcome: "fixed" | "refused" | null;
}

export type Action =
  | { type: "command"; line: string }
  | { type: "boot" }
  | { type: "charger" }
  | { type: "strap" }
  | { type: "flip" }
  | { type: "screw"; index: number }
  | { type: "panel" }
  | { type: "battery" }
  | { type: "diagnose"; part: PartId }
  | { type: "clue" }
  | { type: "give-up" }
  | { type: "see"; part: PartId }
  | { type: "mistake"; mistake: Mistake }
  | { type: "cleaned"; part: PartId }
  | { type: "refuse" }
  | { type: "hand-back" };

const bootLines = (job: Job): Line[] => [
  { kind: "system", text: `${job.machine.model} started. Type help to see commands.` },
];

export const startJob = (job: Job): JobState => ({
  job,
  on: true,
  charger: true,
  strap: false,
  flipped: false,
  screws: Array.from({ length: screwCount }, () => true),
  open: false,
  batteryConnected: true,
  clean: [],
  ran: [],
  verified: [],
  learned: [],
  seen: [],
  diagnosed: false,
  clues: 0,
  gaveUp: false,
  lines: bootLines(job),
  mistakes: [],
  note: null,
  outcome: null,
});

export const dirtyParts = (state: JobState): PartId[] =>
  (Object.keys(state.job.dirty) as PartId[]).filter((part) => !state.clean.includes(part));
export const isDirty = (state: JobState, part: PartId): boolean => dirtyParts(state).includes(part);
export const closedUp = (state: JobState): boolean => !state.open && state.screws.every(Boolean);
export const starsFor = (state: JobState): number => Math.max(1, 3 - state.mistakes.length - (state.gaveUp ? 1 : 0));
export const missingChecks = (state: JobState) => state.job.needs.filter((need) => !state.ran.includes(need.command));
export const missingProof = (state: JobState) => state.job.verify.filter((need) => !state.verified.includes(need.command));
export const readyToHandBack = (state: JobState): boolean =>
  state.on && state.diagnosed && dirtyParts(state).length === 0 && missingProof(state).length === 0 && !state.job.swollenBattery;

const info = (state: JobState, text: string): JobState => ({ ...state, note: { tone: "info", text } });
const good = (state: JobState, text: string): JobState => ({ ...state, note: { tone: "good", text } });

/** Each kind of mistake costs one star, once. Repeating it only repeats the lesson. */
function err(state: JobState, mistake: Mistake): JobState {
  const known = state.mistakes.some((m) => m.id === mistake.id);
  return {
    ...state,
    mistakes: known ? state.mistakes : [...state.mistakes, mistake],
    note: { tone: "bad", text: mistake.text },
  };
}

const add = <T,>(list: T[], item: T): T[] => (list.includes(item) ? list : [...list, item]);

const powered: Mistake = {
  id: "powered",
  text: "Zap! It's still running. Shut it down in the terminal before you work on it.",
};
const plugged: Mistake = {
  id: "plugged",
  text: "The charger is still feeding it power. Unplug it before you work on it.",
};
const powerMistake = (state: JobState): Mistake | null => (state.on ? powered : state.charger ? plugged : null);

const wrongTool: Partial<Record<ToolId, Partial<Record<PartId | "any", string>>>> = {
  spray: { any: "Spray runs straight into the electronics. Put a little cleaner on a cloth instead." },
  vacuum: { any: "A house vacuum builds up static and can suck off small parts. Use a brush or canned air." },
  pick: {
    screen: "That scratched the coating. Only a soft, damp cloth goes on a screen.",
    fan: "The pick can snap a blade. Brush the dust off instead.",
    board: "Never poke at a circuit board. Use an alcohol swab, gently.",
    battery: "Never poke a battery. If it's pierced, it can catch fire.",
  },
  cloth: {
    heatsink: "Pressing with a cloth bends the fins. Use a brush or air.",
    board: "Cloth threads catch on tiny parts and pull them off. Use a swab.",
    port: "A damp cloth pushes moisture onto the pins. Pick the lint out dry.",
  },
  swab: { port: "The wet swab left fluff and moisture on the pins. Use a dry wooden pick." },
};

export type ToolUse = { result: "cleans"; power: number } | { result: "nothing"; text: string } | { result: "mistake"; mistake: Mistake };

/** Decides what happens when a tool touches a part. */
export function useTool(state: JobState, part: PartId, tool: ToolId, fanHeld: boolean): ToolUse {
  const power = powerMistake(state);
  if (power) return { result: "mistake", mistake: power };
  if (parts[part].inside) {
    if (state.batteryConnected) {
      return {
        result: "mistake",
        mistake: { id: "battery-live", text: "The battery still powers the board. Unplug its connector first." },
      };
    }
    if (!state.strap) {
      return {
        result: "mistake",
        mistake: { id: "static", text: "Static from your hand can kill a chip and you'd never feel it. Clip on the wrist strap." },
      };
    }
  }
  const text = wrongTool[tool]?.[part] ?? wrongTool[tool]?.any;
  if (text) return { result: "mistake", mistake: { id: `${tool}-${part}`, text } };
  const dirt = state.job.dirty[part];
  if (!dirt || !isDirty(state, part)) return { result: "nothing", text: "This part is already clean." };
  if (part === "fan" && tool === "air" && !fanHeld) {
    return {
      result: "mistake",
      mistake: { id: "fan-spin", text: "The air spun the fan far too fast and wore its bearing. Hold it still first." },
    };
  }
  const speed = cleaningPower[dirt][tool];
  if (!speed) return { result: "nothing", text: `That isn't shifting it. Try another tool.` };
  return { result: "cleans", power: speed };
}

function command(state: JobState, line: string): JobState {
  if (!state.on || !line.trim()) return state;
  const run = runLine(line, state);
  if (run.effect === "clear") return { ...state, lines: [], learned: add(state.learned, "clear") };

  const lines: Line[] = [...state.lines, { kind: "input", text: line }, ...run.output.map((text) => ({ kind: "output" as const, text }))];
  let next: JobState = { ...state, lines, note: null };
  if (run.command) next.learned = add(next.learned, run.command);

  if (run.effect === "shutdown" || run.effect === "reboot") {
    return run.effect === "shutdown"
      ? { ...next, on: false, note: { tone: "info", text: "It's off." } }
      : { ...next, lines: [...lines, ...bootLines(state.job)] };
  }

  const cleaned = dirtyParts(state).length === 0;
  const need = state.job.needs.find((n) => n.command === run.command);
  const proof = state.job.verify.find((n) => n.command === run.command);
  if (run.proves && cleaned && proof && !state.job.swollenBattery) {
    if (!state.verified.includes(proof.command)) next.lines = [...lines, { kind: "clue", text: proof.clue }];
    next = { ...next, verified: add(state.verified, proof.command) };
  } else if (run.proves && need && !cleaned && !state.ran.includes(need.command)) {
    next = { ...next, ran: [...state.ran, need.command], lines: [...lines, { kind: "clue", text: need.clue }] };
  } else if (run.proves && need && state.job.swollenBattery && !state.ran.includes(need.command)) {
    next = { ...next, ran: [...state.ran, need.command], lines: [...lines, { kind: "clue", text: need.clue }] };
  }
  return next;
}

export function reduce(state: JobState, action: Action): JobState {
  if (state.outcome) return state;
  switch (action.type) {
    case "command":
      return command(state, action.line);
    case "boot":
      if (state.on) return state;
      if (state.open) return info(state, "Put the bottom panel back before you turn it on.");
      if (!state.screws.every(Boolean)) return info(state, "Some screws are still out. Put them back first.");
      return { ...state, on: true, flipped: false, lines: bootLines(state.job), note: null };
    case "charger":
      return { ...state, charger: !state.charger, note: null };
    case "strap":
      return { ...state, strap: !state.strap, note: null };
    case "flip":
      if (state.open) return info(state, "Close the bottom panel before you flip it.");
      return {
        ...state,
        flipped: !state.flipped,
        note:
          !state.flipped && state.job.swollenBattery
            ? { tone: "bad", text: "The panel is bowed outward, right where the battery sits. Think about whether to go on." }
            : null,
      };
    case "screw": {
      if (state.open) return state;
      const power = powerMistake(state);
      if (power) return err(state, power);
      if (state.job.swollenBattery) {
        return err(state, {
          id: "swollen",
          text: "Stop! A swollen battery can catch fire if you pry near it. Don't open this one.",
        });
      }
      return { ...state, screws: state.screws.map((there, i) => (i === action.index ? !there : there)), note: null };
    }
    case "panel": {
      if (state.open) {
        if (!state.batteryConnected) return info(state, "Plug the battery connector back in before you close it.");
        return { ...state, open: false, note: null };
      }
      const power = powerMistake(state);
      if (power) return err(state, power);
      if (state.screws.some(Boolean)) {
        return err(state, { id: "force-panel", text: "Crack! You forced a panel that still had screws in it. Take them all out first." });
      }
      return { ...state, open: true, note: null };
    }
    case "battery":
      if (!state.open) return state;
      return {
        ...state,
        batteryConnected: !state.batteryConnected,
        note: state.batteryConnected ? { tone: "good", text: "Battery disconnected. The board has no power now." } : null,
      };
    case "diagnose": {
      if (missingChecks(state).length > 0) return info(state, "Gather more clues in the terminal first.");
      if (action.part === state.job.culprit) return { ...good(state, `Good call. ${state.job.because}`), diagnosed: true };
      return err(state, {
        id: `diagnosis-${action.part}`,
        text: `Not the ${inWords(action.part)}. Read the clues in the terminal again.`,
      });
    }
    case "clue":
      return { ...state, clues: Math.min(state.job.clues.length, state.clues + 1) };
    case "give-up":
      if (state.diagnosed) return state;
      return {
        ...info(state, `It was the ${inWords(state.job.culprit)}. ${state.job.because}`),
        diagnosed: true,
        gaveUp: true,
      };
    case "see":
      return { ...state, seen: add(state.seen, action.part) };
    case "mistake":
      return err(state, action.mistake);
    case "cleaned":
      return isDirty(state, action.part)
        ? { ...good(state, `${parts[action.part].name} is clean.`), clean: [...state.clean, action.part] }
        : state;
    case "refuse":
      if (!state.job.swollenBattery) {
        return err(state, { id: "refused", text: "Nothing here is dangerous. You can finish this job." });
      }
      if (!state.diagnosed) return info(state, "Say which part is to blame first, so you can explain it to the customer.");
      if (powerMistake(state)) return info(state, "Shut it down and unplug the charger, so the battery isn't being charged.");
      return { ...state, outcome: "refused", note: null };
    case "hand-back":
      return readyToHandBack(state) ? { ...state, outcome: "fixed", note: null } : state;
  }
}

export interface Coaching {
  text: string;
  /** The command to type, when the next step is in the terminal. */
  command?: string;
  where: "terminal" | "bench";
}

/** The next sensible step, in the order a careful technician works. */
export function nextStep(state: JobState): Coaching {
  const { job } = state;
  const usage: Record<string, string> = {
    sensors: "sensors", echo: "echo hello world", acpi: "acpi", free: "free -h", dmidecode: "sudo dmidecode -t memory",
    top: "top", lscpu: "lscpu", dmesg: "dmesg | tail", upower: "upower -d",
  };
  const dirty = dirtyParts(state);
  const bench = (text: string): Coaching => ({ text, where: "bench" });

  if (dirty.length > 0 || job.swollenBattery) {
    const check = missingChecks(state)[0];
    if (check && !state.gaveUp) {
      return state.on
        ? { text: check.purpose, command: usage[check.command] ?? check.command, where: "terminal" }
        : bench("Turn it back on and look for clues first");
    }
    if (!state.diagnosed) return { text: "Choose the part you think is to blame", where: "terminal" };
    if (state.on) return { text: "Shut it down before you touch it", command: "shutdown now", where: "terminal" };
    if (state.charger) return bench("Unplug the charger");
    if (job.swollenBattery) {
      return state.flipped ? bench("The panel is bulging. Is this job safe to do?") : bench("Flip it over and look before you open it");
    }
    const outside = dirty.filter((part) => !parts[part].inside);
    if (outside[0] && !state.open) {
      return state.flipped ? bench("Flip it back over") : bench(`Tap the ${inWords(outside[0])} and clean it`);
    }
    if (!state.strap) return bench("Clip on the wrist strap");
    if (!state.open) {
      if (!state.flipped) return bench("Flip it over");
      return state.screws.some(Boolean) ? bench("Take out all six screws") : bench("Lift off the bottom panel");
    }
    if (state.batteryConnected) return bench("Unplug the battery connector");
    const inside = dirty.find((part) => parts[part].inside);
    if (inside) return bench(`Tap the ${inWords(inside)} and clean it`);
    return bench("Close it up, then clean the outside");
  }
  if (!state.on) {
    if (!state.batteryConnected) return bench("Plug the battery connector back in");
    if (state.open) return bench("Put the bottom panel back");
    if (!state.screws.every(Boolean)) return bench("Put the screws back");
    return bench("Turn it on");
  }
  const proof = missingProof(state)[0];
  if (proof) {
    if (proof.command === "acpi" && !state.charger) return bench("Plug the charger in");
    return { text: proof.purpose, command: usage[proof.command] ?? proof.command, where: "terminal" };
  }
  if (!state.diagnosed) return { text: "Choose the part that was to blame", where: "terminal" };
  return bench("All fixed. Hand it back");
}
