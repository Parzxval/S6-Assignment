// All purchasable content lives here as plain data. Adding content means
// adding one object to a list: the shared rules in engine.ts and the shared
// shop rendering in main.ts do the rest.

export interface AgentDef {
  id: string;
  name: string;
  emoji: string;
  flavor: string;
  baseCost: number; // CP for the first hire
  growth: number; // cost multiplier per agent owned
  cps: number; // CP per second, each
}

export type UpgradeKind =
  | "clickAdd"
  | "clickMult"
  | "agentMult"
  | "autoRate";

export interface UpgradeDef {
  id: string;
  name: string;
  emoji: string;
  flavor: string;
  baseCost: number; // CP
  growth: number; // cost multiplier per owned (1 = one-shot)
  max?: number; // repeatable cap; omit for one-shot
  kind: UpgradeKind;
  amount: number;
  requires?: string; // id of an upgrade that must be owned first
}

export const AGENTS: AgentDef[] = [
  {
    id: "goblin",
    name: "Tab Autocomplete Goblin",
    emoji: "🧙",
    flavor: "Finishes your sentences. Mostly correctly.",
    baseCost: 25,
    growth: 1.15,
    cps: 0.5,
  },
  {
    id: "junior",
    name: "Junior Dev Agent",
    emoji: "🐣",
    flavor: "Runs npm install with total confidence.",
    baseCost: 250,
    growth: 1.15,
    cps: 4,
  },
  {
    id: "senior",
    name: "Senior Dev Agent (allegedly)",
    emoji: "🧑‍💻",
    flavor: "Comments 'this is fine' on everything, in parallel.",
    baseCost: 2500,
    growth: 1.15,
    cps: 25,
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: "prompt-101",
    name: "Prompt Engineering 101",
    emoji: "🙏",
    flavor: "Say 'please'. Nobody knows why it works.",
    baseCost: 15,
    growth: 1,
    kind: "clickAdd",
    amount: 1,
  },
  {
    id: "few-shot",
    name: "Few-Shot Examples",
    emoji: "📚",
    flavor: "Show, don't tell. Then tell anyway.",
    baseCost: 150,
    growth: 1,
    kind: "clickAdd",
    amount: 2,
  },
  {
    id: "cot",
    name: "Chain-of-Thought Vibes",
    emoji: "🧠",
    flavor: "Let it think out loud. Skip to the good part.",
    baseCost: 800,
    growth: 1,
    kind: "clickMult",
    amount: 2,
  },
  {
    id: "monitor",
    name: "Second Monitor",
    emoji: "🖥️",
    flavor: "For diffs you will never actually read.",
    baseCost: 1500,
    growth: 1,
    kind: "clickAdd",
    amount: 6,
  },
  {
    id: "rgb",
    name: "RGB Mechanical Keyboard",
    emoji: "⌨️",
    flavor: "+15% FPS on reality.",
    baseCost: 4000,
    growth: 1,
    kind: "clickMult",
    amount: 2,
  },
  {
    id: "duck",
    name: "Rubber Duck Review",
    emoji: "🦆",
    flavor:
      "Explain your code to a duck. The duck is not impressed, but the agents are.",
    baseCost: 2000,
    growth: 1.5,
    max: 40,
    kind: "agentMult",
    amount: 0.05,
  },
  {
    id: "autoclicker",
    name: "autoclicker.exe",
    emoji: "🖱️",
    flavor: "It's not cheating if the game is about cheating.",
    baseCost: 6000,
    growth: 1,
    kind: "autoRate",
    amount: 1,
  },
  {
    id: "temp09",
    name: "Temperature 0.9",
    emoji: "🔥",
    flavor: "Max creativity. Min correctness.",
    baseCost: 30000,
    growth: 1,
    kind: "clickMult",
    amount: 2,
  },
  {
    id: "autoclicker2",
    name: "autoclicker.exe (turbo)",
    emoji: "⚡",
    flavor: "The mouse file was never opened.",
    baseCost: 60000,
    growth: 1,
    kind: "autoRate",
    amount: 4,
    requires: "autoclicker",
  },
  {
    id: "mixture",
    name: "Mixture of Agents",
    emoji: "🎛️",
    flavor: "Eight models argue. You approve the winner.",
    baseCost: 200000,
    growth: 1,
    kind: "clickMult",
    amount: 3,
  },
  {
    id: "autoclicker3",
    name: "autoclicker.exe (kilo)",
    emoji: "💥",
    flavor: "You have become the autoclicker.",
    baseCost: 1000000,
    growth: 1,
    kind: "autoRate",
    amount: 15,
    requires: "autoclicker2",
  },
];
