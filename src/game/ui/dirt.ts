import type { DirtKind } from "../parts";

export interface Speck {
  x: number;
  y: number;
  size: number;
  turn: number;
  shade: number;
}

/** The same seed always gives the same dirt, so the bench and the close-up match. */
export function makeSpecks(seed: string, count: number): Speck[] {
  let n = [...seed].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
  const random = () => {
    n = (n * 1664525 + 1013904223) >>> 0;
    return n / 4294967296;
  };
  return Array.from({ length: count }, () => ({ x: random(), y: random(), size: random(), turn: random() * Math.PI, shade: random() }));
}

export const dirtColors: Record<DirtKind, [string, string]> = {
  dust: ["#b9b2a6", "#8f8779"],
  crumbs: ["#e0ab5c", "#b97b34"],
  grease: ["#e8e3cf", "#cfc7a6"],
  coffee: ["#7a4a26", "#9b6538"],
  lint: ["#9fb0d0", "#6f7fa3"],
  oxide: ["#5d7a52", "#7c6a3c"],
};

/** Size relative to the part's width, stretch, and opacity. */
export const dirtShape: Record<DirtKind, { size: number; stretch: number; alpha: number; count: number }> = {
  dust: { size: 0.075, stretch: 0.75, alpha: 0.6, count: 260 },
  crumbs: { size: 0.022, stretch: 0.7, alpha: 1, count: 170 },
  grease: { size: 0.13, stretch: 0.5, alpha: 0.3, count: 70 },
  coffee: { size: 0.12, stretch: 0.8, alpha: 0.5, count: 90 },
  lint: { size: 0.1, stretch: 0.25, alpha: 0.75, count: 150 },
  oxide: { size: 0.09, stretch: 0.7, alpha: 0.55, count: 130 },
};

/** Dust and stains fade at the edge; crumbs and lint are solid. */
export const isSoft = (kind: DirtKind) => kind !== "crumbs" && kind !== "lint";
