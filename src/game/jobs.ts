import type { DirtKind, PartId } from "./parts";

export interface Machine {
  model: string;
  host: string;
  user: string;
  cpu: string;
  cores: number;
  maxMhz: number;
  ramGb: number;
  diskGb: number;
  diskUsed: number;
}

export interface Job {
  id: string;
  customer: string;
  title: string;
  says: string;
  machine: Machine;
  /** Commands that must be run before the diagnosis, in the order a technician would try them. */
  needs: { command: string; purpose: string; clue: string }[];
  culprit: PartId;
  /** Five clues, from vague to nearly giving it away. None may name the culprit. */
  clues: [string, string, string, string, string];
  because: string;
  dirty: Partial<Record<PartId, DirtKind>>;
  /** Commands that prove the fix worked, run after cleaning. */
  verify: { command: string; purpose: string; clue: string }[];
  swollenBattery?: boolean;
  /** How much the game tells the player: everything, the goal only, or nothing. */
  coach: "full" | "goal" | "none";
  pay: number;
}

const latitude = (host: string, user: string): Machine => ({
  model: "Dell Latitude",
  host,
  user,
  cpu: "Intel(R) Core(TM) i5-8350U CPU @ 1.70GHz",
  cores: 8,
  maxMhz: 3600,
  ramGb: 8,
  diskGb: 256,
  diskUsed: 41,
});
const nitro = (host: string, user: string): Machine => ({
  model: "Acer Nitro 5",
  host,
  user,
  cpu: "Intel(R) Core(TM) i5-10300H CPU @ 2.50GHz",
  cores: 8,
  maxMhz: 4500,
  ramGb: 16,
  diskGb: 512,
  diskUsed: 78,
});
const thinkpad = (host: string, user: string): Machine => ({
  model: "ThinkPad T420",
  host,
  user,
  cpu: "Intel(R) Core(TM) i5-2520M CPU @ 2.50GHz",
  cores: 4,
  maxMhz: 3200,
  ramGb: 8,
  diskGb: 240,
  diskUsed: 33,
});

export const jobs: Job[] = [
  {
    id: "crumbs",
    customer: "Maya",
    title: "The crunchy space bar",
    says: "I eat lunch over it. Now the space bar crunches. Is it broken inside?",
    machine: latitude("maya-latitude", "maya"),
    needs: [
      {
        command: "sensors",
        purpose: "Rule out heat first. Read the temperatures",
        clue: "46 °C and a quiet fan is healthy. The inside is fine, so you don't need to open this one.",
      },
    ],
    culprit: "keyboard",
    clues: [
      "Read what Maya said again. Where does Maya eat lunch?",
      "The temperatures are normal, so nothing deep inside is struggling.",
      "The noise only happens when Maya presses something.",
      "Little bits of food have slipped under something you touch all day.",
      "You type on it.",
    ],
    because: "Crunching keys mean crumbs under the caps.",
    dirty: { keyboard: "crumbs", screen: "grease" },
    verify: [
      {
        command: "echo",
        purpose: "Test the keys. Type echo and then a few words",
        clue: "echo prints back what you type. Every letter came through, so the keys work.",
      },
    ],
    coach: "full",
    pay: 25,
  },
  {
    id: "hot",
    customer: "Dez",
    title: "Sounds like a jet",
    says: "Two minutes into a game it screams, then the frame rate dies.",
    machine: nitro("dez-nitro", "dez"),
    needs: [
      {
        command: "sensors",
        purpose: "Read the temperatures and the fan speed",
        clue: "Over 90 °C while doing nothing, with the fan flat out. Air isn't getting through.",
      },
    ],
    culprit: "fan",
    clues: [
      "The noise is a clue. Only one kind of part in a laptop can scream like that.",
      "Run sensors. The chip is far too hot, even with nothing running.",
      "Something is working flat out and still not moving enough air.",
      "Dust can hide in two places here. Go for the part that moves.",
      "It has blades and it spins.",
    ],
    because: "A fan at full speed with a hot chip is choked with dust.",
    dirty: { fan: "dust", heatsink: "dust" },
    verify: [
      {
        command: "sensors",
        purpose: "Read the temperatures again",
        clue: "Cool, with a slow fan. That's what a clean laptop looks like.",
      },
    ],
    coach: "full",
    pay: 60,
  },
  {
    id: "charge",
    customer: "Priya",
    title: "It won't charge",
    says: "The charger fits, sort of. The battery just keeps dropping.",
    machine: latitude("priya-latitude", "priya"),
    needs: [
      {
        command: "acpi",
        purpose: "Ask the battery what it's doing",
        clue: "Plugged in but not charging. Power isn't getting past the port.",
      },
    ],
    culprit: "port",
    clues: [
      "Priya says the charger fits \"sort of\". A plug should click in fully.",
      "Run acpi. The laptop knows about the charger, but no power is going in.",
      "Look at the outside. You won't need to open this one.",
      "Pocket fluff gets packed into small openings.",
      "It's the hole the charger plugs into.",
    ],
    because: "The plug only fits \"sort of\", so something is packed in behind it.",
    dirty: { port: "lint" },
    verify: [
      {
        command: "acpi",
        purpose: "Plug the charger in and check the battery again",
        clue: "Charging. The plug reaches the pins again.",
      },
    ],
    coach: "full",
    pay: 40,
  },
  {
    id: "memory",
    customer: "Mr. Okafor",
    title: "Half its memory is gone",
    says: "It had 8 gigs last month. Now it crawls with three tabs open.",
    machine: thinkpad("okafor-t420", "sam"),
    needs: [
      {
        command: "free",
        purpose: "See how much memory the system can find",
        clue: "Only about 4 GB of the 8 GB shows up.",
      },
      {
        command: "dmidecode",
        purpose: "List what is in each memory slot",
        clue: "One slot says it's empty, but there is a stick in it. It isn't making contact.",
      },
    ],
    culprit: "ram",
    clues: [
      "The laptop used to have more of something. Run free -h and compare it with 8 GB.",
      "The files are all still there, so the drive isn't the problem.",
      "Use sudo dmidecode to look at the slots. One claims to be empty.",
      "The missing piece is still fitted. Its metal contacts are just dirty.",
      "It's a thin green stick that clips into a slot.",
    ],
    because: "A stick that is fitted but not seen usually has dirty contacts.",
    dirty: { ram: "oxide", fan: "dust" },
    verify: [
      { command: "free", purpose: "Count the memory again", clue: "All 8 GB is back. Clean contacts did it." },
    ],
    coach: "goal",
    pay: 70,
  },
  {
    id: "slow",
    customer: "Lena",
    title: "Slow for no reason",
    says: "Everyone says it's a virus. I haven't installed anything.",
    machine: latitude("lena-latitude", "lena"),
    needs: [
      {
        command: "top",
        purpose: "See if a program is hogging the processor",
        clue: "The processor is nearly idle. No program is to blame, so look at the hardware.",
      },
      {
        command: "lscpu",
        purpose: "Compare the processor's speed with its maximum",
        clue: "It is stuck at 800 MHz out of 3600. Chips slow down like this to protect themselves from heat.",
      },
      {
        command: "sensors",
        purpose: "Check your heat theory",
        clue: "97 °C, but the fan is spinning fine. The heat is getting stuck after the fan.",
      },
    ],
    culprit: "heatsink",
    clues: [
      "Run top. If no program is busy, it isn't a virus.",
      "Run lscpu. The chip is slowing itself down on purpose.",
      "Chips slow down when they're too hot. Run sensors to check.",
      "The fan is spinning fine, so the heat is getting stuck somewhere after it.",
      "It's the block of thin metal fins that hot air blows through.",
    ],
    because: "The fan turns, but the air can't get out through clogged fins.",
    dirty: { heatsink: "dust" },
    verify: [
      { command: "sensors", purpose: "See if the heat is gone", clue: "Back to normal, so it can run at full speed again." },
    ],
    coach: "goal",
    pay: 80,
  },
  {
    id: "coffee",
    customer: "Theo",
    title: "Latte incident",
    says: "I wiped it up last week. Now the keys stick and it types on its own.",
    machine: thinkpad("theo-t420", "theo"),
    needs: [
      {
        command: "dmesg",
        purpose: "Read the newest messages from the system's core",
        clue: "The keyboard is sending key codes that don't exist. Something is bridging its contacts.",
      },
    ],
    culprit: "keyboard",
    clues: [
      "Think about where a spilled latte lands first.",
      "Run dmesg | tail. The last lines complain about strange input.",
      "The laptop types on its own, so something thinks it's being pressed.",
      "Milk and sugar dry into glue, and that's why things stick.",
      "It has letters on it.",
    ],
    because: "Dried milk and sugar are still under the keys.",
    dirty: { keyboard: "coffee", touchpad: "coffee", board: "coffee" },
    verify: [
      { command: "echo", purpose: "Test the keys by printing a few words", clue: "Clean text and no ghost letters." },
    ],
    coach: "goal",
    pay: 90,
  },
  {
    id: "bulge",
    customer: "Jules",
    title: "The touchpad popped up",
    says: "The touchpad is lifting and it wobbles on the desk. Can you just push it back?",
    machine: nitro("jules-nitro", "jules"),
    needs: [
      {
        command: "upower",
        purpose: "Check how worn the battery is",
        clue: "It holds only 38% of what it did when new. Worn, and the case is lifting. Be careful.",
      },
    ],
    culprit: "battery",
    clues: [
      "The touchpad isn't broken. Something is pushing it up from below.",
      "Shut it down, unplug it and flip it over. Look at the shape of the panel.",
      "Run upower -d. One part is badly worn out.",
      "Old ones can fill with gas and swell. Don't press on it or open the laptop.",
      "It keeps the laptop running when the charger is out.",
    ],
    because: "A lifting touchpad and a wobble both point to a swelling battery underneath.",
    dirty: {},
    verify: [],
    swollenBattery: true,
    coach: "goal",
    pay: 100,
  },
  {
    id: "final",
    customer: "Your old boss",
    title: "The one nobody could fix",
    says: "Three shops gave up. It's hot, it won't charge and it's filthy. Show me.",
    machine: latitude("boss-latitude", "boss"),
    needs: [
      { command: "sensors", purpose: "", clue: "Hot, with the fan flat out." },
      { command: "acpi", purpose: "", clue: "Plugged in, but not charging. That's a second fault." },
    ],
    culprit: "fan",
    clues: [
      "There are two separate faults. Start with the one that makes noise.",
      "Run sensors. It's hot, and one number is as high as it goes.",
      "The charging trouble comes from a different part. Fix it too, but don't blame it for the heat.",
      "Air isn't moving, even though something is trying its hardest.",
      "It has blades and it spins.",
    ],
    because: "The fan is flat out and still losing. The port is a second, separate problem.",
    dirty: { fan: "dust", heatsink: "dust", port: "lint", keyboard: "crumbs", screen: "grease" },
    verify: [
      { command: "sensors", purpose: "", clue: "Cool and quiet." },
      { command: "acpi", purpose: "", clue: "Charging again." },
    ],
    coach: "none",
    pay: 200,
  },
];
