import { isDirty, type JobState } from "./engine";

export interface CommandInfo {
  usage: string;
  short: string;
  /** What to look for in the output. */
  look: string;
}

/** Real Linux commands. The key is the program name. */
export const commandInfo: Record<string, CommandInfo> = {
  sensors: { usage: "sensors", short: "Shows temperatures and fan speeds", look: "Idle chips sit around 40 to 55 °C. Near 100 °C is trouble." },
  acpi: { usage: "acpi", short: "Shows battery charge and charging state", look: "Look for Charging, Discharging or Not charging." },
  upower: { usage: "upower -d", short: "Shows battery health in detail", look: "Compare energy-full with energy-full-design to see the wear." },
  free: { usage: "free -h", short: "Shows how much memory there is", look: "The total should be close to what is fitted. -h means human-readable." },
  dmidecode: { usage: "sudo dmidecode -t memory", short: "Lists the hardware in each slot", look: "An empty slot says No Module Installed." },
  top: { usage: "top", short: "Shows which programs are using the processor", look: "One program near 100% may be the cause of a slow laptop." },
  lscpu: { usage: "lscpu", short: "Shows the processor and its speed", look: "Compare the current MHz with the maximum." },
  dmesg: { usage: "dmesg | tail", short: "Shows messages from the kernel", look: "| tail keeps only the last lines, where new problems appear." },
  df: { usage: "df -h", short: "Shows how full each disk is", look: "A disk over 90% full can slow a laptop down." },
  lsblk: { usage: "lsblk", short: "Lists disks and their partitions", look: "A missing drive here means it isn't connected." },
  uptime: { usage: "uptime", short: "Shows how long it has been running", look: "Load average is how busy it has been." },
  hostnamectl: { usage: "hostnamectl", short: "Shows the laptop's name, model and system", look: "Handy when you don't know the exact model." },
  uname: { usage: "uname -a", short: "Shows the kernel version", look: "-a means all details." },
  echo: { usage: "echo hello", short: "Prints back what you type", look: "A quick way to test a keyboard." },
  whoami: { usage: "whoami", short: "Shows which user you are", look: "root is the administrator." },
  man: { usage: "man sensors", short: "Explains a command", look: "Short for manual." },
  clear: { usage: "clear", short: "Clears the screen", look: "It only hides old text." },
  reboot: { usage: "reboot", short: "Restarts the laptop", look: "The power never fully stays off, so don't open it." },
  shutdown: { usage: "shutdown now", short: "Turns the laptop off", look: "Always do this before you clean or open it." },
};

export interface Run {
  output: string[];
  /** The program that ran successfully, if it is one worth learning. */
  command?: string;
  /** False when the output did not show what the job needed. */
  proves: boolean;
  effect?: "clear" | "shutdown" | "reboot";
}

const row = (label: string, value: string, width = 18) => `${(label + ":").padEnd(width)}${value}`;

const programs: Record<string, (args: string[], state: JobState) => string[] | { output: string[]; proves: boolean }> = {
  sensors: (_args, state) => {
    const fan = isDirty(state, "fan");
    const sink = isDirty(state, "heatsink");
    const temp = sink ? 97 : fan ? 71 : 46;
    // A choked fan runs flat out; clogged fins alone leave it spinning normally.
    const rpm = fan && sink ? 5900 : fan ? 4300 : sink ? 3600 : 2100;
    return [
      "coretemp-isa-0000",
      `Package id 0:  +${temp}.0°C  (high = +100.0°C)`,
      `Core 0:        +${temp - 1}.0°C  (high = +100.0°C)`,
      `Core 1:        +${temp - 2}.0°C  (high = +100.0°C)`,
      "",
      `fan1:          ${rpm} RPM`,
    ];
  },
  acpi: (_args, state) => {
    const blocked = isDirty(state, "port");
    if (!state.charger) return { output: ["Battery 0: Discharging, 34%, 01:12:40 remaining"], proves: false };
    return blocked ? ["Battery 0: Not charging, 34%"] : ["Battery 0: Charging, 35%, 01:48:10 until charged"];
  },
  upower: (_args, state) => {
    const full = state.job.swollenBattery ? 21.8 : 49.1;
    return [
      "Device: /org/freedesktop/UPower/devices/battery_BAT0",
      "  battery",
      `    state:               ${state.charger ? "charging" : "discharging"}`,
      `    energy-full:         ${full} Wh`,
      "    energy-full-design:  57.5 Wh",
      `    capacity:            ${Math.round((full / 57.5) * 100)}%`,
    ];
  },
  free: (_args, state) => {
    const total = state.job.machine.ramGb / (isDirty(state, "ram") ? 2 : 1);
    const shown = (total * 0.97).toFixed(1);
    return ["        total    used    free", `Mem:    ${shown}Gi   2.6Gi   ${(total * 0.97 - 2.6).toFixed(1)}Gi`, "Swap:   2.0Gi    0B      2.0Gi"];
  },
  top: () => [
    "%Cpu(s):  2.1 us,  0.9 sy, 96.8 id",
    "",
    "  PID USER   %CPU  %MEM  COMMAND",
    " 1184 user    1.7   4.2  gnome-shell",
    " 2301 user    0.9   6.8  firefox",
    "  812 root    0.3   0.4  systemd-journal",
  ],
  lscpu: (_args, { job, ...state }) => {
    const hot = isDirty({ ...state, job }, "heatsink");
    return [
      row("Model name", job.machine.cpu, 13),
      row("CPU(s)", String(job.machine.cores), 13),
      row("CPU MHz", hot ? "800.000" : "1900.000", 13),
      row("CPU max MHz", `${job.machine.maxMhz}.0000`, 13),
    ];
  },
  dmesg: (_args, state) => [
    "[    0.000000] Linux version 6.8.0-generic",
    "[    1.204511] input: AT Translated Set 2 keyboard",
    "[    2.118034] EXT4-fs (sda2): mounted filesystem",
    ...(state.job.dirty.keyboard === "coffee" && isDirty(state, "keyboard")
      ? [
          "[  311.402870] atkbd serio0: Unknown key pressed (code 0x7e)",
          "[  311.913377] atkbd serio0: Unknown key pressed (code 0x60)",
          "[  312.445106] atkbd serio0: Unknown key pressed (code 0x7e)",
        ]
      : []),
  ],
  df: (_args, { job: { machine } }) => [
    "Filesystem  Size  Used  Use%  Mounted on",
    `/dev/sda2   ${machine.diskGb}G  ${Math.round((machine.diskGb * machine.diskUsed) / 100)}G  ${machine.diskUsed}%   /`,
  ],
  lsblk: (_args, { job: { machine } }) => [
    "NAME    SIZE  TYPE  MOUNTPOINT",
    `sda     ${machine.diskGb}G  disk`,
    "├─sda1  512M  part  /boot/efi",
    `└─sda2  ${machine.diskGb - 1}G  part  /`,
  ],
  uptime: () => [" 10:24:07 up 2:13,  1 user,  load average: 0.21, 0.18, 0.12"],
  hostnamectl: (_args, { job: { machine } }) => [
    row("Static hostname", machine.host),
    row("Chassis", "laptop"),
    row("Operating System", "Ubuntu 24.04 LTS"),
    row("Hardware Model", machine.model),
  ],
  uname: (args, { job: { machine } }) => [args.includes("-a") ? `Linux ${machine.host} 6.8.0-generic x86_64 GNU/Linux` : "Linux"],
  echo: (args) => ({ output: [args.join(" ")], proves: args.length > 0 }),
  whoami: (_args, state) => [state.job.machine.user],
  man: (args) => {
    const name = args[0];
    if (!name) return { output: ["What manual page do you want?"], proves: false };
    const page = commandInfo[name];
    return page ? [`${name}: ${page.short}`, `Try: ${page.usage}`, page.look] : [`No manual entry for ${name}`];
  },
  clear: () => [],
  reboot: () => [],
};

const helpLines = () => [
  "Commands you can type here:",
  ...Object.entries(commandInfo).map(([name, page]) => `  ${name.padEnd(12)} ${page.short}`),
  "Type man and a name to learn more.",
];

function closest(name: string): string | undefined {
  const near = (a: string, b: string) => {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) {
        next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      row = next;
    }
    return row[b.length]!;
  };
  return Object.keys(commandInfo).find((known) => near(name, known) <= 2);
}

function filter(output: string[], stage: string): { output: string[]; error?: string } {
  const [name, ...args] = stage.trim().split(/\s+/);
  if (name === "grep") {
    const ignoreCase = args.includes("-i");
    const word = args.find((arg) => !arg.startsWith("-"))?.replace(/^["']|["']$/g, "");
    if (!word) return { output: [], error: "Usage: grep WORD" };
    return {
      output: output.filter((line) => (ignoreCase ? line.toLowerCase().includes(word.toLowerCase()) : line.includes(word))),
    };
  }
  if (name === "head" || name === "tail") {
    const count = Number(args.join(" ").match(/\d+/)?.[0] ?? 10);
    return { output: name === "head" ? output.slice(0, count) : output.slice(-count) };
  }
  return { output: [], error: `${name || "|"}: this terminal can pipe into grep, head and tail` };
}

/** Runs one typed line against the laptop's current condition. */
export function runLine(line: string, state: JobState): Run {
  const [first = "", ...stages] = line.split("|");
  const words = first.trim().split(/\s+/);
  const asRoot = words[0] === "sudo";
  if (asRoot) words.shift();
  // Phone keyboards capitalise the first letter; real Linux would refuse it, so say so.
  const name = words[0] ?? "";
  const args = words.slice(1);
  const failed = (...output: string[]): Run => ({ output, proves: false });

  if (!name) return failed(asRoot ? "usage: sudo command" : "syntax error near '|'");
  if (name === "help") return failed(...helpLines());
  if (name !== name.toLowerCase() && commandInfo[name.toLowerCase()]) {
    return failed(`${name}: command not found`, `Linux cares about capitals. Try ${name.toLowerCase()}`);
  }
  if (name === "poweroff" || name === "shutdown") {
    if (name === "shutdown" && !["now", "0", "+0"].some((when) => args.includes(when))) {
      return failed("Shutdown would wait a minute. To do it right away, type shutdown now");
    }
    return { output: ["Powering off..."], command: "shutdown", proves: true, effect: "shutdown" };
  }
  const program = programs[name];
  if (!program) {
    const guess = closest(name);
    return failed(`${name}: command not found`, ...(guess ? [`Did you mean ${guess}?`] : ["Type help to see what you can use."]));
  }
  if (name === "dmidecode") {
    if (!asRoot) return failed("/dev/mem: Permission denied", "This one needs administrator rights. Put sudo in front.");
    if (!args.join(" ").match(/(-t|--type)\s*(memory|17)/)) return failed("Too much output. Add -t memory to see only the memory slots.");
  }
  if (name === "upower" && !args.some((arg) => arg === "-d" || arg === "--dump")) return failed("Add -d to dump the details: upower -d");
  if (name === "clear") return { output: [], command: name, proves: true, effect: "clear" };
  if (name === "reboot") return { output: ["Restarting..."], command: name, proves: true, effect: "reboot" };

  const result = program(args, state);
  let { output, proves } = Array.isArray(result) ? { output: result, proves: true } : result;
  for (const stage of stages) {
    const filtered = filter(output, stage);
    if (filtered.error) return failed(filtered.error);
    output = filtered.output;
  }
  return { output, command: name, proves: proves && output.length > 0 };
}

programs.dmidecode = (_args, state) => {
  const half = state.job.machine.ramGb / 2;
  const slot = (label: string, size: string) => ["Memory Device", `    Locator: ${label}`, `    Size: ${size}`];
  return [...slot("ChannelA-DIMM0", `${half} GB`), "", ...slot("ChannelB-DIMM0", isDirty(state, "ram") ? "No Module Installed" : `${half} GB`)];
};
