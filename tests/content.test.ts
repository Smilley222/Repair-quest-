import { describe, expect, it } from "vitest";
import { content } from "../src/content";
import { findContentProblems } from "../src/content/validate";
import type { Content } from "../src/schema";

const changed = (change: (copy: Content) => void) => {
  const copy = structuredClone(content);
  change(copy);
  return findContentProblems(copy).join("\n");
};
const t420 = (copy: Content) => copy.blueprints.find((b) => b.id === "lenovo-t420")!;
const warning = content.safetyRules[0]!;
const component = (): Content["blueprints"][number]["components"][number] => ({
  id: "fan",
  name: "Fan",
  illustrationId: "fan",
  location: { value: null, status: "needed", sourceIds: [] },
  purpose: "Moves air",
  howItWorks: "A motor turns blades",
  dustSigns: ["Dust on the blades"],
  cleaning: { scope: "general", steps: [{ text: "Hold the fan still", sourceIds: [], critical: true }] },
  tools: [],
  warnings: [warning],
  modelNotes: [],
  sourceIds: [],
  status: "needed",
});

describe("content", () => {
  it("has no problems", () => {
    expect(findContentProblems(content)).toEqual([]);
  });

  it("accepts a complete component", () => {
    expect(changed((copy) => t420(copy).components.push(component()))).toBe("");
  });

  it("rejects a manufacturer fact without a source", () => {
    expect(changed((copy) => (t420(copy).specs.battery.sourceIds = []))).toContain("must name a source");
  });

  it("rejects a needed fact that has a value", () => {
    expect(changed((copy) => (t420(copy).specs.cpu.value = "Core i5"))).toContain("must have a null value");
  });

  it("rejects a known fact without a value", () => {
    expect(changed((copy) => (t420(copy).specs.battery.value = null))).toContain("must have a value");
  });

  it("rejects a source that does not exist", () => {
    expect(changed((copy) => (t420(copy).specs.battery.sourceIds = ["missing"]))).toContain('unknown source "missing"');
    expect(changed((copy) => t420(copy).documentation.push("missing"))).toContain('unknown source "missing"');
  });

  it("rejects duplicate ids", () => {
    expect(changed((copy) => copy.sources.push(copy.sources[0]!))).toContain("duplicate id");
  });

  it("rejects a component without a warning", () => {
    expect(changed((copy) => t420(copy).components.push({ ...component(), warnings: [] }))).toContain("warnings");
  });

  it("rejects a mission without a warning", () => {
    const mission: Content["missions"][number] = {
      id: "m",
      title: "Mission",
      level: 1,
      difficulty: "easy",
      objective: "Learn",
      minutes: 5,
      tools: [],
      prerequisites: [],
      procedure: component().cleaning,
      visualIds: [],
      warnings: [warning],
      commonMistakes: ["Rushing"],
      quiz: [{ prompt: "?", choices: ["a", "b"], answer: 1, explanation: "b", critical: true }],
      checklist: ["Done"],
      xp: 10,
    };
    expect(changed((copy) => copy.missions.push(mission))).toBe("");
    expect(changed((copy) => copy.missions.push({ ...mission, warnings: [] }))).toContain("warnings");
    expect(changed((copy) => copy.missions.push({ ...mission, quiz: [{ ...mission.quiz[0]!, answer: 2 }] }))).toContain("one of the choices");
  });

  it("rejects a model-specific procedure without machine types or step sources", () => {
    const found = changed((copy) => {
      const fan = component();
      fan.cleaning.scope = "model-specific";
      t420(copy).components.push(fan);
    });
    expect(found).toContain("must name what it applies to");
    expect(found).toContain("Every model-specific step must name a source");
  });

  it("gives no internal instructions for unidentified laptops", () => {
    for (const blueprint of content.blueprints.filter((b) => b.model.value === null)) {
      expect(blueprint.serviceability.every((fact) => fact.status === "needed")).toBe(true);
    }
  });
});
