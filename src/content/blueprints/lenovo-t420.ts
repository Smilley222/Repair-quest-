import type { Blueprint } from "../../schema";
import { fromManufacturer, needed, specsWith } from "../facts";

const hmm = "lenovo-t420-hmm";
const cleaning = "lenovo-cleaning";

export const lenovoT420: Blueprint = {
  id: "lenovo-t420",
  manufacturer: fromManufacturer("Lenovo", hmm),
  model: fromManufacturer("ThinkPad T420", hmm),
  machineTypes: {
    value: ["4177", "4178", "4179", "4180", "4236", "4237", "4238"],
    status: "manufacturer",
    sourceIds: [hmm],
    note: "The manual covers the T420 and T420i together.",
  },
  generation: needed(),
  specs: specsWith({
    gpu: needed("Integrated or discrete graphics decides which fan assembly is fitted."),
    battery: fromManufacturer(
      "External battery pack held by a latch",
      hmm,
      "Section 1010, page 67. Unlock the latch, hold it, and slide the pack out.",
    ),
    fans: {
      value: "One of two fan assemblies, depending on the graphics",
      status: "assumption",
      sourceIds: ["lenovo-t420-hmm-copy"],
      note: "Seen in a copy of the manual. Confirm in the sixth edition.",
    },
  }),
  layout: [],
  components: [],
  serviceability: [
    fromManufacturer(
      "Before internal work: power off, unplug all power cords, remove the battery pack, then disconnect cables.",
      hmm,
      "Page 6.",
    ),
    fromManufacturer(
      "The battery pack and the DIMM slot cover come off before the keyboard.",
      hmm,
      "Section 1080, page 77.",
    ),
    {
      value: "Nine removals, ending with the LCD unit, come before the fan. This app does not teach fan removal.",
      status: "assumption",
      sourceIds: ["lenovo-t420-hmm-copy"],
      note: "Seen in a copy of the manual. Confirm in the sixth edition.",
    },
    needed("An internal dust-cleaning procedure for this model."),
  ],
  cleaningRequirements: [
    fromManufacturer(
      "Turn the computer off and disconnect power and cables before cleaning.",
      cleaning,
    ),
    fromManufacturer(
      "Wipe painted surfaces with a soft, lint-free cloth that is damp, not wet.",
      cleaning,
    ),
    fromManufacturer(
      "For display marks, use a cloth dampened with half isopropyl alcohol and half distilled water.",
      cleaning,
      "Isopropyl alcohol is flammable. Keep it away from flames.",
    ),
    fromManufacturer("Use canned air under the keys. Do not use an air compressor.", cleaning),
  ],
  documentation: [hmm, "lenovo-t420-hmm-copy", cleaning],
};
