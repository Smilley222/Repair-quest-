import { fromUser, needed } from "./content/facts";
import { specKeys, type Blueprint, type OwnedLaptop, type SpecKey, type TextFact } from "./schema";

export const specLabels: Record<SpecKey, string> = {
  cpu: "Processor (CPU)",
  gpu: "Graphics (GPU)",
  ram: "Memory (RAM)",
  storage: "Storage",
  motherboard: "Motherboard",
  cooling: "Cooling system",
  fans: "Fans",
  heatPipes: "Heat pipes",
  battery: "Battery",
  display: "Display",
  keyboard: "Keyboard",
  trackpad: "Trackpad",
  ports: "Ports",
  wireless: "Wireless",
};

/** The model's documented fact and the owner's own entry, kept apart so neither hides the other. */
export function specRows(laptop: OwnedLaptop, blueprint: Blueprint | undefined) {
  return specKeys.map((key) => {
    const documented = blueprint?.specs[key] ?? needed();
    const entered = laptop.specs[key];
    const facts: TextFact[] = [];
    if (documented.status !== "needed" || !entered) facts.push(documented);
    if (entered) facts.push(fromUser(entered));
    return { key, label: specLabels[key], facts };
  });
}

export const countKnown = (laptop: OwnedLaptop, blueprint: Blueprint | undefined): number =>
  specRows(laptop, blueprint).filter((row) => row.facts.some((fact) => fact.status !== "needed" && fact.status !== "assumption")).length;
