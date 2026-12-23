import { describe, expect, it } from "vitest";
import { runLine } from "../src/game/commands";
import { nextStep, reduce, startJob, starsFor, useTool, type Action, type JobState } from "../src/game/engine";
import { jobs } from "../src/game/jobs";
import { cleaningPower, partIds, parts, toolIds, type ToolId } from "../src/game/parts";
import { cleanProgress, emptyProgress, isUnlocked, levelOf, levels, mergeProgress, xpOf } from "../src/game/progress";

const play = (state: JobState, ...actions: Action[]) => actions.reduce(reduce, state);
const type = (line: string): Action => ({ type: "command", line });
const job = (id: string) => startJob(jobs.find((j) => j.id === id)!);
const open: Action[] = [
  type("shutdown now"),
  { type: "charger" },
  { type: "strap" },
  { type: "flip" },
  ...[0, 1, 2, 3, 4, 5].map((index): Action => ({ type: "screw", index })),
  { type: "panel" },
  { type: "battery" },
];

/** Plays a job using only the coach's own advice, the way a beginner would. */
function followCoach(start: JobState): JobState {
  let state = start;
  for (let turn = 0; turn < 80 && !state.outcome; turn++) {
    const { text, command } = nextStep(state);
    let action: Action | undefined;
    if (command) action = type(command);
    else if (/to blame/.test(text)) action = { type: "diagnose", part: state.job.culprit };
    else if (/charger/.test(text)) action = { type: "charger" };
    else if (/strap/.test(text)) action = { type: "strap" };
    else if (/[Ff]lip/.test(text)) action = { type: "flip" };
    else if (/Take out all six/.test(text)) action = { type: "screw", index: state.screws.indexOf(true) };
    else if (/screws back/.test(text)) action = { type: "screw", index: state.screws.indexOf(false) };
    else if (/panel is bulging/.test(text)) action = { type: "refuse" };
    else if (/panel/.test(text)) action = { type: "panel" };
    else if (/battery connector/.test(text)) action = { type: "battery" };
    else if (/^Tap the/.test(text)) {
      const part = partIds.find((id) => text.toLowerCase().includes(parts[id].name.toLowerCase()))!;
      const tool = toolIds.find((id) => useTool(state, part, id, true).result === "cleans");
      expect(tool, `a tool that cleans the ${part}`).toBeDefined();
      action = { type: "cleaned", part };
    } else if (/Turn it on/.test(text)) action = { type: "boot" };
    else if (/Hand it back/.test(text)) action = { type: "hand-back" };
    expect(action, `an action for "${text}"`).toBeDefined();
    const next = reduce(state, action!);
    expect(next, `"${text}" changes something`).not.toBe(state);
    state = next;
  }
  return state;
}

describe("jobs", () => {
  it.each(jobs.map((j) => [j.id, j] as const))("%s can be finished with three stars by following the coach", (_id, target) => {
    const end = followCoach(startJob(target));
    expect(end.outcome).toBe(target.swollenBattery ? "refused" : "fixed");
    expect(end.mistakes).toEqual([]);
    expect(starsFor(end)).toBe(3);
  });

  it("cannot be handed back dirty or unproven", () => {
    let state = play(job("crumbs"), type("sensors"), { type: "diagnose", part: "keyboard" }, { type: "hand-back" });
    expect(state.outcome).toBeNull();
    state = play(state, type("shutdown now"), { type: "charger" }, { type: "cleaned", part: "keyboard" }, { type: "cleaned", part: "screen" }, { type: "boot" }, { type: "hand-back" });
    expect(state.outcome).toBeNull();
    expect(play(state, type("echo"), { type: "hand-back" }).outcome).toBeNull();
    expect(play(state, type("echo hi"), { type: "hand-back" }).outcome).toBe("fixed");
  });

  it("needs clues before a diagnosis, and a wrong one costs a star once", () => {
    expect(play(job("hot"), { type: "diagnose", part: "fan" }).diagnosed).toBe(false);
    const wrong = play(job("hot"), type("sensors"), { type: "diagnose", part: "ssd" }, { type: "diagnose", part: "ssd" });
    expect(starsFor(wrong)).toBe(2);
  });
});

describe("clues", () => {
  it.each(jobs.map((j) => [j.id, j] as const))("%s has five clues that never name the part", (_id, target) => {
    expect(new Set(target.clues).size).toBe(5);
    const name = new RegExp(`\\b${parts[target.culprit].name.split(" (")[0]}\\b`, "i");
    for (const clue of target.clues) expect(clue).not.toMatch(name);
  });

  it("are free and stop at five", () => {
    const state = play(job("hot"), ...Array.from({ length: 9 }, (): Action => ({ type: "clue" })));
    expect(state.clues).toBe(5);
    expect(starsFor(state)).toBe(3);
  });

  it.each(jobs.map((j) => [j.id, j] as const))("%s can be finished after giving up, for one star less", (_id, target) => {
    const told = reduce(startJob(target), { type: "give-up" });
    expect(told.note?.text).toContain(target.because);
    const end = followCoach(told);
    expect(end.outcome).toBe(target.swollenBattery ? "refused" : "fixed");
    expect(starsFor(end)).toBe(2);
  });

  it("giving up after the right answer costs nothing", () => {
    const state = play(job("hot"), type("sensors"), { type: "diagnose", part: "fan" }, { type: "give-up" });
    expect(starsFor(state)).toBe(3);
  });
});

describe("safety", () => {
  const use = (state: JobState, part: "fan" | "keyboard", tool: ToolId, held = false) => {
    const result = useTool(state, part, tool, held);
    return result.result === "mistake" ? result.mistake.id : result.result;
  };

  it("checks power, charger, battery and static in order", () => {
    let state = job("hot");
    expect(use(state, "fan", "brush")).toBe("powered");
    state = reduce(state, type("shutdown now"));
    expect(use(state, "fan", "brush")).toBe("plugged");
    state = reduce(state, { type: "charger" });
    expect(use(state, "fan", "brush")).toBe("battery-live");
    expect(use({ ...state, batteryConnected: false }, "fan", "brush")).toBe("static");
    expect(use(play(job("hot"), ...open), "fan", "brush")).toBe("cleans");
  });

  it("only allows air on a fan that is held", () => {
    const state = play(job("hot"), ...open);
    expect(use(state, "fan", "air")).toBe("fan-spin");
    expect(use(state, "fan", "air", true)).toBe("cleans");
  });

  it("never lets spray or a house vacuum clean anything", () => {
    for (const powers of Object.values(cleaningPower)) expect(powers).not.toHaveProperty("spray");
    const state = play(job("hot"), ...open);
    for (const part of partIds) {
      expect(useTool(state, part, "spray", true).result).toBe("mistake");
      expect(useTool(state, part, "vacuum", true).result).toBe("mistake");
    }
  });

  it("will not open a powered or swollen laptop, or force a panel", () => {
    expect(play(job("hot"), { type: "flip" }, { type: "screw", index: 0 }).mistakes[0]?.id).toBe("powered");
    const off: Action[] = [type("shutdown now"), { type: "charger" }, { type: "flip" }];
    expect(play(job("hot"), ...off, { type: "panel" })).toMatchObject({ open: false, mistakes: [{ id: "force-panel" }] });
    const bulge = play(job("bulge"), ...off, { type: "screw", index: 0 });
    expect(bulge.mistakes[0]?.id).toBe("swollen");
    expect(bulge.screws.every(Boolean)).toBe(true);
    expect(play(job("hot"), ...off, { type: "refuse" }).mistakes[0]?.id).toBe("refused");
  });

  it("will not start while it is open", () => {
    expect(play(job("hot"), ...open, { type: "boot" }).on).toBe(false);
    expect(play(job("hot"), ...open, { type: "panel" }).open).toBe(true);
  });
});

describe("terminal", () => {
  const out = (line: string, state = job("hot")) => runLine(line, state).output.join("\n");

  it("shows the laptop's real condition", () => {
    expect(out("sensors")).toContain("+97.0");
    expect(out("sensors", { ...job("hot"), clean: ["fan", "heatsink"] })).toContain("+46.0");
    expect(out("acpi", job("charge"))).toContain("Not charging");
    expect(out("acpi", { ...job("charge"), clean: ["port"] })).toContain(": Charging");
    expect(out("free -h", job("memory"))).toContain("3.9Gi");
    expect(out("free -h", { ...job("memory"), clean: ["ram"] })).toContain("7.8Gi");
  });

  it("teaches through its errors", () => {
    expect(out("sensor")).toContain("Did you mean sensors?");
    expect(out("Sensors")).toContain("capitals");
    expect(out("dmidecode -t memory")).toContain("sudo");
    expect(out("sudo dmidecode -t memory", job("memory"))).toContain("No Module Installed");
    expect(out("shutdown")).toContain("shutdown now");
    expect(out("man sensors")).toContain("temperatures");
  });

  it("pipes into grep, head and tail", () => {
    expect(out("sensors | grep fan")).toBe("fan1:          5900 RPM");
    expect(out("dmesg | tail -n 1", job("coffee"))).toContain("Unknown key pressed");
    expect(out("lscpu | head -1")).toContain("Model name");
    expect(out("sensors | less")).toContain("can pipe into");
  });

  it("does not credit a clue that was filtered away or unplugged", () => {
    expect(play(job("hot"), type("sensors | grep nothing")).ran).toEqual([]);
    expect(play(job("charge"), { type: "charger" }, type("acpi")).ran).toEqual([]);
  });
});

describe("progress", () => {
  it("merges two copies without losing or doubling anything", () => {
    const a = { stars: { crumbs: 2 }, commands: ["sensors"], parts: ["fan"] };
    const b = { stars: { crumbs: 3, hot: 1 }, commands: ["sensors", "acpi"], parts: [] };
    const merged = mergeProgress(a, b);
    expect(merged.stars).toEqual({ crumbs: 3, hot: 1 });
    expect(xpOf(merged)).toBe(4 * 50 + 2 * 10 + 5);
    expect(mergeProgress(merged, merged)).toEqual(merged);
  });

  it("survives damaged saves", () => {
    for (const bad of [null, 5, "x", { stars: [], commands: {}, parts: null }, { stars: { crumbs: "3", fake: 3 }, commands: ["rm"] }]) {
      expect(cleanProgress(bad)).toEqual(emptyProgress);
    }
  });

  it("unlocks jobs in order and can reach the top level", () => {
    expect(isUnlocked(emptyProgress, 0)).toBe(true);
    expect(isUnlocked(emptyProgress, 1)).toBe(false);
    expect(isUnlocked({ ...emptyProgress, stars: { crumbs: 1 } }, 1)).toBe(true);
    const allStars = Object.fromEntries(jobs.map((j) => [j.id, 3]));
    const commands = [...new Set(jobs.flatMap((j) => [...j.needs, ...j.verify].map((n) => n.command))), "shutdown"];
    expect(levelOf(xpOf({ stars: allStars, commands, parts: [] }))).toBe(levels.length - 1);
  });
});
