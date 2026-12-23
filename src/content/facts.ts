import { specKeys, type SpecKey, type TextFact } from "../schema";

export const needed = (note?: string): TextFact => ({
  value: null,
  status: "needed",
  sourceIds: [],
  ...(note ? { note } : {}),
});

export const fromManufacturer = (value: string, sourceId: string, note?: string): TextFact => ({
  value,
  status: "manufacturer",
  sourceIds: [sourceId],
  ...(note ? { note } : {}),
});

export const fromUser = (value: string): TextFact => ({ value, status: "user", sourceIds: [] });

/** Every specification starts as "needed"; a blueprint lists only what is known. */
export const specsWith = (known: Partial<Record<SpecKey, TextFact>> = {}): Record<SpecKey, TextFact> =>
  Object.fromEntries(specKeys.map((key) => [key, known[key] ?? needed()])) as Record<SpecKey, TextFact>;
