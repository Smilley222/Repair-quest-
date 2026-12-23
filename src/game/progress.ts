import { commandInfo } from "./commands";
import { jobs } from "./jobs";
import { partIds } from "./parts";

/** Only facts are stored. XP, level and earnings are worked out from them, so two copies can always be merged. */
export interface Progress {
  stars: Record<string, number>;
  commands: string[];
  parts: string[];
}
export const emptyProgress: Progress = { stars: {}, commands: [], parts: [] };

const storageKey = "repair-quest-progress-v1";

/** Keeps known entries only, so damaged or outdated saves cannot break the game. */
export function cleanProgress(input: unknown): Progress {
  const raw = (typeof input === "object" && input ? input : {}) as Record<string, unknown>;
  const savedStars = (typeof raw.stars === "object" && raw.stars ? raw.stars : {}) as Record<string, unknown>;
  const known = (list: unknown, allowed: readonly string[]) => (Array.isArray(list) ? allowed.filter((item) => list.includes(item)) : []);
  const stars: Record<string, number> = {};
  for (const job of jobs) {
    const value = savedStars[job.id];
    if (typeof value === "number" && value >= 1) stars[job.id] = Math.min(3, Math.floor(value));
  }
  return { stars, commands: known(raw.commands, Object.keys(commandInfo)), parts: known(raw.parts, partIds) };
}

export function mergeProgress(a: Progress, b: Progress): Progress {
  const stars = { ...a.stars };
  for (const [id, count] of Object.entries(b.stars)) stars[id] = Math.max(count, stars[id] ?? 0);
  return cleanProgress({ stars, commands: [...a.commands, ...b.commands], parts: [...a.parts, ...b.parts] });
}

export const levels = [
  { title: "Trainee", xp: 0 },
  { title: "Exterior cleaner", xp: 150 },
  { title: "Inspector", xp: 450 },
  { title: "Internal cleaner", xp: 850 },
  { title: "Maintenance technician", xp: 1250 },
];

export const starXp = 50;
export const commandXp = 10;
export const partXp = 5;
export const xpOf = (p: Progress): number =>
  Object.values(p.stars).reduce((sum, count) => sum + count * starXp, 0) + p.commands.length * commandXp + p.parts.length * partXp;
export const levelOf = (xp: number): number => levels.findLastIndex((level) => xp >= level.xp);
export const earnedBy = (p: Progress): number => jobs.reduce((sum, job) => sum + (p.stars[job.id] ? job.pay : 0), 0);
/** Jobs open one at a time, in order. */
export const isUnlocked = (p: Progress, index: number): boolean => index === 0 || Boolean(p.stars[jobs[index - 1]!.id]);

export function loadLocal(): Progress {
  try {
    return cleanProgress(JSON.parse(localStorage.getItem(storageKey) ?? "null"));
  } catch {
    return emptyProgress;
  }
}
export function saveLocal(progress: Progress) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    // Playing still works; progress lasts until the page closes.
  }
}

interface CloudDoc {
  get(): Promise<{ exists: boolean; data(): unknown }>;
  set(value: Progress): Promise<unknown>;
}
interface ClaudeHost {
  use(name: "db"): Promise<{ doc(path: string): CloudDoc } | null>;
  use(name: "user"): Promise<{ id(): Promise<string | null> } | null>;
}

/** When the game runs as a claude.ai page, progress is also kept with the player's account. */
export async function openCloud(): Promise<CloudDoc | null> {
  const host = (window as { claude?: ClaudeHost }).claude;
  if (!host?.use) return null;
  try {
    const [db, user] = await Promise.all([host.use("db"), host.use("user")]);
    const id = await user?.id();
    return db && id ? db.doc(`data/users/${id}/progress`) : null;
  } catch {
    return null;
  }
}
