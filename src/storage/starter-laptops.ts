import type { OwnedLaptop } from "../schema";

/** The three devices the project starts with. Unknown details stay empty. */
export function starterLaptops(now = Date.now()): OwnedLaptop[] {
  const starters = [
    { id: "device-001", blueprintId: "lenovo-t420", nickname: "Device 001", manufacturer: "Lenovo", model: "ThinkPad T420, type 4180", productNumber: "4180-AP3" },
    { id: "device-002", blueprintId: "dell-latitude-unidentified", nickname: "Device 002", manufacturer: "Dell", model: "Latitude", productNumber: "" },
    { id: "device-003", blueprintId: "acer-nitro-5-unidentified", nickname: "Device 003", manufacturer: "Acer", model: "Nitro 5", productNumber: "" },
  ];
  return starters.map((starter, index) => {
    const time = new Date(now + index).toISOString();
    return { ...starter, serialNumber: "", specs: {}, createdAt: time, updatedAt: time };
  });
}
