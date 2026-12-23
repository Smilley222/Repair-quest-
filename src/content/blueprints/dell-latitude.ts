import type { Blueprint } from "../../schema";
import { fromManufacturer, fromUser, needed, specsWith } from "../facts";

const cleaning = "dell-cleaning";

export const dellLatitude: Blueprint = {
  id: "dell-latitude-unidentified",
  manufacturer: fromUser("Dell"),
  model: needed("Latitude is a product family. Find the exact model on the bottom label or in Windows System Information."),
  machineTypes: { value: null, status: "needed", sourceIds: [] },
  generation: needed(),
  specs: specsWith(),
  layout: [],
  components: [],
  serviceability: [needed("Identify the exact model before opening this laptop. No internal instructions are available.")],
  cleaningRequirements: [
    fromManufacturer("Turn the computer off and unplug the power cable before cleaning.", cleaning),
    fromManufacturer(
      "Dampen a microfiber cloth with 70% isopropyl alcohol and 30% water. It should be damp, not dripping.",
      cleaning,
    ),
    fromManufacturer("Do not use a vacuum or a blower. They create static.", cleaning),
    fromManufacturer("Never spray liquid directly on the computer.", cleaning),
  ],
  documentation: ["dell-find-model", cleaning],
};
