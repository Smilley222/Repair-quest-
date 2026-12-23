import Dexie, { liveQuery, type EntityTable } from "dexie";
import { useEffect, useState } from "react";
import { laptopDraftSchema, ownedLaptopSchema, type LaptopDraft, type OwnedLaptop } from "../schema";
import { starterLaptops } from "./starter-laptops";

const db = new Dexie("repair-quest") as Dexie & { laptops: EntityTable<OwnedLaptop, "id"> };
db.version(1).stores({ laptops: "id, createdAt" });
// Runs once, when the database is first created, so a removed laptop stays removed.
db.on("populate", (transaction) => transaction.table("laptops").bulkAdd(starterLaptops()));

export async function addLaptop(draft: LaptopDraft): Promise<string> {
  const now = new Date().toISOString();
  const laptop = ownedLaptopSchema.parse({
    ...laptopDraftSchema.parse(draft),
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  });
  await db.laptops.add(laptop);
  // Ask the browser not to clear saved laptops. It may decline, which is not an error.
  void navigator.storage?.persist?.().catch(() => undefined);
  return laptop.id;
}

export async function updateLaptop(id: string, draft: LaptopDraft): Promise<void> {
  const changed = await db.laptops.update(id, {
    ...laptopDraftSchema.parse(draft),
    updatedAt: new Date().toISOString(),
  });
  if (changed === 0) throw new Error("This laptop no longer exists.");
}

export const removeLaptop = (id: string): Promise<void> => db.laptops.delete(id);

export type Loadable<T> = { state: "loading" } | { state: "failed" } | { state: "ready"; data: T };

function useLiveData<T>(query: () => Promise<T>, key: string): Loadable<T> {
  const [result, setResult] = useState<{ key: string; value: Loadable<T> }>({ key, value: { state: "loading" } });
  useEffect(() => {
    let active = true;
    let stop = () => {};
    const fail = () => active && setResult({ key, value: { state: "failed" } });
    // A live query stays silent when the database cannot open, so open it explicitly first.
    db.open().then(() => {
      if (!active) return;
      const subscription = liveQuery(query).subscribe({
        next: (data) => setResult({ key, value: { state: "ready", data } }),
        error: fail,
      });
      stop = () => subscription.unsubscribe();
    }, fail);
    return () => {
      active = false;
      stop();
    };
    // The key identifies the query; the function itself is new on every render.
  }, [key]);
  return result.key === key ? result.value : { state: "loading" };
}

export const useLaptops = (): Loadable<OwnedLaptop[]> =>
  useLiveData(() => db.laptops.orderBy("createdAt").toArray(), "all");

export const useLaptop = (id: string): Loadable<OwnedLaptop | null> =>
  useLiveData(async () => (await db.laptops.get(id)) ?? null, `one:${id}`);
