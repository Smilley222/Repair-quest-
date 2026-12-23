import type { Blueprint, Content, Source } from "../schema";
import { acerNitro5 } from "./blueprints/acer-nitro-5";
import { dellLatitude } from "./blueprints/dell-latitude";
import { lenovoT420 } from "./blueprints/lenovo-t420";
import { safetyRules } from "./safety-rules";
import { sources } from "./sources";

export const content: Content = {
  sources,
  safetyRules,
  blueprints: [lenovoT420, dellLatitude, acerNitro5],
  missions: [],
};

export const findBlueprint = (id: string | null): Blueprint | undefined =>
  content.blueprints.find((blueprint) => blueprint.id === id);

export const findSource = (id: string): Source | undefined => content.sources.find((source) => source.id === id);
