export const partIds = ["screen", "keyboard", "touchpad", "port", "fan", "heatsink", "ram", "board", "ssd", "battery"] as const;
export type PartId = (typeof partIds)[number];
export type DirtKind = "dust" | "crumbs" | "grease" | "coffee" | "lint" | "oxide";
export const toolIds = ["brush", "air", "cloth", "swab", "pick", "spray", "vacuum"] as const;
export type ToolId = (typeof toolIds)[number];

export interface Part {
  name: string;
  inside: boolean;
  what: string;
  dirt: string;
  dont: string;
}

export const parts: Record<PartId, Part> = {
  screen: {
    name: "Screen",
    inside: false,
    what: "Shows the picture. Its thin coating scratches and stains easily.",
    dirt: "Fingerprints and grease make it look foggy.",
    dont: "Don't spray it. Liquid runs down behind the edge and kills the panel.",
  },
  keyboard: {
    name: "Keyboard",
    inside: false,
    what: "Each key presses a rubber dome that closes a tiny switch.",
    dirt: "Crumbs make keys crunch. Sugary spills make them stick.",
    dont: "Don't pry keys off with metal. The clips under them snap.",
  },
  touchpad: {
    name: "Touchpad",
    inside: false,
    what: "Senses the small electric charge of your finger to move the pointer.",
    dirt: "Grease and sticky patches make the pointer jump.",
    dont: "Don't soak it. Liquid gets in around the edge.",
  },
  port: {
    name: "Charging port",
    inside: false,
    what: "Brings power in. The plug has to go in all the way to make contact.",
    dirt: "Pocket lint packs into the back and stops the plug seating.",
    dont: "Don't dig with metal. It can short the pins.",
  },
  fan: {
    name: "Fan",
    inside: true,
    what: "Pulls cool air in and pushes it out through the heatsink.",
    dirt: "Dust on the blades makes it loud and weak.",
    dont: "Don't let it spin under canned air. Hold it still first.",
  },
  heatsink: {
    name: "Heatsink",
    inside: true,
    what: "Thin metal fins that pass heat from the chips to the moving air.",
    dirt: "Dust packs between the fins like felt and traps heat.",
    dont: "Don't press on the fins. They bend and block the air.",
  },
  ram: {
    name: "Memory (RAM)",
    inside: true,
    what: "Holds what the laptop is working on right now. It empties when the power goes off.",
    dirt: "Dull or dirty gold contacts can make a stick disappear.",
    dont: "Don't touch the gold contacts. Skin oil dulls them.",
  },
  board: {
    name: "Motherboard",
    inside: true,
    what: "Connects every part to every other part.",
    dirt: "Dried spills slowly eat the copper.",
    dont: "Don't rub it with cloth. Threads catch on tiny parts.",
  },
  ssd: {
    name: "SSD",
    inside: true,
    what: "Stores your files, even with the power off.",
    dirt: "It is sealed and rarely needs cleaning.",
    dont: "Don't bend it. It is a thin circuit board.",
  },
  battery: {
    name: "Battery",
    inside: true,
    what: "Stores power, so parts stay live even with the charger unplugged.",
    dirt: "Look for a flat, even shape. A bulge means gas inside.",
    dont: "Don't press, bend or pierce it. A damaged one can catch fire.",
  },
};

export interface Tool {
  name: string;
  use: string;
}
export const tools: Record<ToolId, Tool> = {
  brush: { name: "Soft brush", use: "Lifts dry dust and crumbs" },
  air: { name: "Canned air", use: "Blows dust out of tight gaps" },
  cloth: { name: "Damp cloth", use: "Wipes grease off smooth surfaces" },
  swab: { name: "Alcohol swab", use: "Dissolves sticky or dull spots" },
  pick: { name: "Wooden pick", use: "Teases lint out of a port" },
  spray: { name: "Glass spray", use: "Made for windows" },
  vacuum: { name: "House vacuum", use: "Made for carpets" },
};

/** How fast each tool clears each kind of dirt. A missing tool does nothing. */
export const cleaningPower: Record<DirtKind, Partial<Record<ToolId, number>>> = {
  dust: { brush: 0.5, air: 0.8 },
  crumbs: { brush: 0.6, air: 0.8 },
  grease: { cloth: 0.7, swab: 0.35 },
  coffee: { swab: 0.65, cloth: 0.35 },
  lint: { pick: 0.7, air: 0.3 },
  oxide: { swab: 0.7 },
};

/** A part's name in the middle of a sentence: "keyboard", "memory (RAM)", "SSD". */
export const inWords = (part: PartId): string => parts[part].name.replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase());
