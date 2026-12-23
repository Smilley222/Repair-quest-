import { contentSchema } from "../schema";

/** Returns every problem found in the content, or an empty list. */
export function findContentProblems(input: unknown): string[] {
  const parsed = contentSchema.safeParse(input);
  if (!parsed.success) {
    return parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
  }

  const problems: string[] = [];
  const { sources, safetyRules, blueprints, missions } = parsed.data;

  const checkUnique = (label: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) problems.push(`${label}: duplicate id "${id}"`);
      seen.add(id);
    }
  };
  checkUnique("sources", sources.map((s) => s.id));
  checkUnique("safetyRules", safetyRules.map((w) => w.id));
  checkUnique("blueprints", blueprints.map((b) => b.id));
  checkUnique("missions", missions.map((m) => m.id));

  const knownSources = new Set(sources.map((s) => s.id));
  const checkReferences = (value: unknown, path: string) => {
    if (Array.isArray(value)) {
      value.forEach((item, index) => checkReferences(item, `${path}.${index}`));
    } else if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) {
        if (key === "sourceIds" || key === "documentation") {
          for (const id of child as string[]) {
            if (!knownSources.has(id)) problems.push(`${path}.${key}: unknown source "${id}"`);
          }
        } else {
          checkReferences(child, `${path}.${key}`);
        }
      }
    }
  };
  checkReferences(blueprints, "blueprints");
  checkReferences(missions, "missions");

  for (const blueprint of blueprints) {
    const components = new Set(blueprint.components.map((c) => c.id));
    checkUnique(`${blueprint.id} components`, blueprint.components.map((c) => c.id));
    for (const layout of blueprint.layout) {
      for (const hotspot of layout.hotspots) {
        if (!components.has(hotspot.componentId)) {
          problems.push(`${blueprint.id}: hotspot names unknown component "${hotspot.componentId}"`);
        }
      }
    }
  }
  return problems;
}
