import type { Blueprint } from "../../schema";
import { fromManufacturer, fromUser, needed, specsWith } from "../facts";

const cleaning = "acer-cleaning";

export const acerNitro5: Blueprint = {
  id: "acer-nitro-5-unidentified",
  manufacturer: fromUser("Acer"),
  model: needed("Nitro 5 is a product family. Find the model under Product Details on Acer's support site."),
  machineTypes: { value: null, status: "needed", sourceIds: [] },
  generation: needed(),
  specs: specsWith(),
  layout: [],
  components: [],
  serviceability: [needed("Identify the exact model before opening this laptop. No internal instructions are available.")],
  cleaningRequirements: [
    fromManufacturer("Never clean the laptop while it is on. Disconnect power and all cables first.", cleaning),
    fromManufacturer(
      "Use a well-wrung cloth with 70% isopropyl alcohol and 30% water.",
      cleaning,
      "Isopropyl alcohol is flammable. Keep it away from flames.",
    ),
    fromManufacturer(
      "Use canned air or a small vacuum on the keyboard, vents and ports. Do not use an air compressor.",
      cleaning,
    ),
    fromManufacturer("Never spray liquid directly on the product or let it reach openings.", cleaning),
  ],
  documentation: ["acer-find-model", cleaning],
};
