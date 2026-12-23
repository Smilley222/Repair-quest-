import { describe, expect, it } from "vitest";
import { findBlueprint } from "../src/content";
import { countKnown, specRows } from "../src/laptop-facts";
import { laptopDraftSchema, ownedLaptopSchema } from "../src/schema";
import { starterLaptops } from "../src/storage/starter-laptops";

const [t420] = starterLaptops();

describe("owned laptops", () => {
  it("starts with three valid devices linked to real blueprints", () => {
    const laptops = starterLaptops();
    expect(laptops).toHaveLength(3);
    for (const laptop of laptops) {
      expect(ownedLaptopSchema.safeParse(laptop).success).toBe(true);
      expect(findBlueprint(laptop.blueprintId)).toBeDefined();
    }
  });

  it("refuses a Windows product key in any text field", () => {
    const { id: _id, createdAt: _c, updatedAt: _u, ...draft } = t420!;
    const key = "ABCDE-12345-FGHIJ-67890-KLMNO";
    for (const field of ["nickname", "manufacturer", "model", "productNumber", "serialNumber"] as const) {
      expect(laptopDraftSchema.safeParse({ ...draft, [field]: key }).success).toBe(false);
    }
    expect(laptopDraftSchema.safeParse({ ...draft, specs: { cpu: key } }).success).toBe(false);
    expect(laptopDraftSchema.safeParse(draft).success).toBe(true);
  });

  it("does not count unconfirmed facts as known", () => {
    // Battery is documented; the fan variant is only an assumption.
    expect(countKnown(t420!, findBlueprint("lenovo-t420"))).toBe(1);
  });

  it("shows an owner's entry beside the documented fact", () => {
    const laptop = { ...t420!, specs: { cpu: "Core i5", battery: "9-cell" } };
    const rows = specRows(laptop, findBlueprint("lenovo-t420"));
    const statuses = (key: string) => rows.find((row) => row.key === key)!.facts.map((fact) => fact.status);
    expect(statuses("cpu")).toEqual(["user"]);
    expect(statuses("battery")).toEqual(["manufacturer", "user"]);
    expect(statuses("ram")).toEqual(["needed"]);
  });
});
