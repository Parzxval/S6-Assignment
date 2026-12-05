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
  upkeep: number; // API bill in $ per second, each
}

export type UpgradeKind =
  | "clickAdd"
  | "clickMult"
  | "agentMult"
  | "allMult"
  | "autoRate"
  | "revenueMult"
  | "userMult"
  | "breachResist";

export interface UpgradeDef {
  id: string;
  name: string;
  emoji: string;
  flavor: string;
  baseCost: number; // CP, or $ when currency is "money"
  growth: number; // cost multiplier per owned (1 = one-shot)
  max?: number; // repeatable cap; omit for one-shot
  kind: UpgradeKind;
  amount: number;
  currency?: "money"; // omit to price in CP
  upkeepMult?: number; // optional multiplier on API bills while owned
  requires?: string; // id of an upgrade that must be owned first
  note?: string; // extra requirement-style note shown in the shop
}

export const AGENTS: AgentDef[] = [
  {
    id: "goblin",
    name: "Tab Autocomplete Goblin",
    emoji: "🧙",
    flavor: "Finishes your sentences. Mostly correctly.",
    baseCost: 25,
    growth: 1.12,
    cps: 0.8,
    upkeep: 0.04,
  },
  {
    id: "junior",
    name: "Junior Dev Agent",
    emoji: "🐣",
    flavor: "Runs npm install with total confidence.",
    baseCost: 250,
    growth: 1.12,
    cps: 6,
    upkeep: 0.3,
  },
  {
    id: "senior",
    name: "Senior Dev Agent (allegedly)",
    emoji: "🧑‍💻",
    flavor: "Comments 'this is fine' on everything, in parallel.",
    baseCost: 2500,
    growth: 1.12,
    cps: 40,
    upkeep: 1.8,
  },
  {
    id: "swarm",
    name: "Agent Swarm Node",
    emoji: "🐝",
    flavor: "One of many. The others are also one of many.",
    baseCost: 25000,
    growth: 1.12,
    cps: 280,
    upkeep: 12,
  },
  {
    id: "factory",
    name: "Autonomous Slop Factory",
    emoji: "🏭",
    flavor: "12,000 lines per second. None reviewed.",
    baseCost: 250000,
    growth: 1.12,
    cps: 2200,
    upkeep: 85,
  },
  {
    id: "recursive",
    name: "Recursive Self-Improver (safe™)",
    emoji: "♾️",
    flavor: "Promised it would stop. Lied, but productively.",
    baseCost: 2500000,
    growth: 1.12,
    cps: 17600,
    upkeep: 650,
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: "prompt-101",
    name: "Prompt Engineering 101",
    emoji: "🙏",
    flavor: "Say 'please'. Nobody knows why it works.",
    baseCost: 10,
    growth: 1,
    kind: "clickAdd",
    amount: 1,
  },
  {
    id: "few-shot",
    name: "Few-Shot Examples",
    emoji: "📚",
    flavor: "Show, don't tell. Then tell anyway.",
    baseCost: 100,
    growth: 1,
    kind: "clickAdd",
    amount: 2,
  },
  {
    id: "cot",
    name: "Chain-of-Thought Vibes",
    emoji: "🧠",
    flavor: "Let it think out loud. Skip to the good part.",
    baseCost: 500,
    growth: 1,
    kind: "clickMult",
    amount: 2,
  },
  {
    id: "monitor",
    name: "Second Monitor",
    emoji: "🖥️",
    flavor: "For diffs you will never actually read.",
    baseCost: 1000,
    growth: 1,
    kind: "clickAdd",
    amount: 6,
  },
  {
    id: "rgb",
    name: "RGB Mechanical Keyboard",
    emoji: "⌨️",
    flavor: "+15% FPS on reality.",
    baseCost: 2500,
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
    baseCost: 1500,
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
    baseCost: 4000,
    growth: 1,
    kind: "autoRate",
    amount: 1,
  },
  {
    id: "temp09",
    name: "Temperature 0.9",
    emoji: "🔥",
    flavor: "Max creativity. Min correctness.",
    baseCost: 20000,
    growth: 1,
    kind: "clickMult",
    amount: 2,
  },
  {
    id: "autoclicker2",
    name: "autoclicker.exe (turbo)",
    emoji: "⚡",
    flavor: "The mouse file was never opened.",
    baseCost: 40000,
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
    baseCost: 150000,
    growth: 1,
    kind: "clickMult",
    amount: 3,
  },
  {
    id: "autoclicker3",
    name: "autoclicker.exe (kilo)",
    emoji: "💥",
    flavor: "You have become the autoclicker.",
    baseCost: 600000,
    growth: 1,
    kind: "autoRate",
    amount: 15,
    requires: "autoclicker2",
  },
  {
    id: "macbook",
    name: "Friend's MacBook (indefinite loan)",
    emoji: "💻",
    flavor: "They moved abroad. The Mac stayed.",
    baseCost: 500,
    growth: 1,
    kind: "clickAdd",
    amount: 1,
    note: "required to publish iOS slop",
  },
  {
    id: "steam-direct",
    name: "Steam Direct Fee (in CP)",
    emoji: "🎫",
    flavor: "$100, but in CP, because Steam wants real money.",
    baseCost: 5000,
    growth: 1,
    kind: "clickAdd",
    amount: 2,
    note: "required to publish Steam slop",
  },
  {
    id: "llm-key",
    name: "Production API Key (handle with care)",
    emoji: "🔑",
    flavor: "What could possibly go wrong.",
    baseCost: 15000,
    growth: 1,
    kind: "agentMult",
    amount: 0.2,
    note: "required for program level 4+",
  },
  {
    id: "server-rack",
    name: "Server Rack in the Closet",
    emoji: "🗄️",
    flavor: "Your apartment is now a microclimate.",
    baseCost: 300000,
    growth: 1,
    kind: "agentMult",
    amount: 0.5,
    note: "required for program level 5+",
  },
  {
    id: "gpu-5090",
    name: "RTX 5090 (one GPU, somehow)",
    emoji: "🎮",
    flavor: "Your landlord can feel it.",
    baseCost: 60000,
    growth: 1,
    kind: "agentMult",
    amount: 1,
    upkeepMult: 1.3,
    note: "required for program level 7+",
  },
  {
    id: "datacenter",
    name: "Datacenter Lease (whole floor)",
    emoji: "🏢",
    flavor: "The 'cloud' is a basement in San Jose.",
    baseCost: 4000000,
    growth: 1,
    kind: "agentMult",
    amount: 1,
    upkeepMult: 1.4,
  },
  {
    id: "cluster",
    name: "Personal LLM Cluster",
    emoji: "🛰️",
    flavor: "Your own little GPT-7. It only writes slop.",
    baseCost: 35000000,
    growth: 1,
    kind: "agentMult",
    amount: 1.5,
    upkeepMult: 1.3,
    note: "required for program level 8+",
  },
  {
    id: "layers",
    name: "Stack More Layers",
    emoji: "🥞",
    flavor: "Just one more layer. Trust the process.",
    baseCost: 1500000,
    growth: 1.6,
    max: 50,
    kind: "agentMult",
    amount: 0.05,
  },
  {
    id: "growth-hacker",
    name: "Growth Hacker Intern",
    emoji: "💼",
    flavor: "Works for exposure. Yours, mostly, on a spreadsheet.",
    baseCost: 1500,
    growth: 1,
    kind: "revenueMult",
    amount: 0.1,
    currency: "money",
    note: "paid from the bank, not CP",
  },
  {
    id: "ad-blitz",
    name: "App-Store Ad Blitz",
    emoji: "📣",
    flavor: "Every download is a tiny act of faith in your marketing budget.",
    baseCost: 12000,
    growth: 1.5,
    max: 20,
    kind: "revenueMult",
    amount: 0.15,
    currency: "money",
  },
  {
    id: "referral-loop",
    name: "Referral Loop",
    emoji: "🔗",
    flavor: "Give 5%, get 5%. The users do the slopping for you.",
    baseCost: 45000,
    growth: 1.7,
    max: 15,
    kind: "userMult",
    amount: 0.2,
    currency: "money",
  },
  {
    id: "vibe-bootcamp",
    name: "Vibe Bootcamp (weekend intensive)",
    emoji: "🎓",
    flavor: "Your agents graduate with honors in shipping it.",
    baseCost: 4000,
    growth: 1.7,
    max: 15,
    kind: "agentMult",
    amount: 0.15,
    currency: "money",
    note: "paid from the bank, boosts all agents",
  },
  {
    id: "batch-jobs",
    name: "Nightly Batch Jobs",
    emoji: "🌙",
    flavor: "While you sleep, the diff queue drains itself.",
    baseCost: 60000,
    growth: 1,
    kind: "autoRate",
    amount: 2,
    currency: "money",
    requires: "autoclicker",
  },
  {
    id: "inference-budget",
    name: "Inference Budget (flex tier)",
    emoji: "☁️",
    flavor: "Finance approved it by accidentally replying all with '+1'.",
    baseCost: 400000,
    growth: 1.9,
    max: 12,
    kind: "agentMult",
    amount: 0.25,
    currency: "money",
  },
  {
    id: "secrets-manager",
    name: "Secrets Manager (for real this time)",
    emoji: "🔐",
    flavor: "The key now lives in a vault. The vault lives in your heart.",
    baseCost: 250000,
    growth: 1,
    kind: "breachResist",
    amount: 0.5,
    currency: "money",
    note: "halves the odds of an API key leak",
  },
  {
    id: "zero-trust",
    name: "Zero-Trust Rollout",
    emoji: "🏰",
    flavor: "Nobody trusts anybody. Especially not the interns.",
    baseCost: 5000000,
    growth: 1,
    kind: "breachResist",
    amount: 0.5,
    currency: "money",
    requires: "secrets-manager",
  },
  {
    id: "ddr4",
    name: "8GB DDR4 (Facebook Marketplace)",
    emoji: "🧊",
    flavor: "'Gently used,' said the listing. It lied.",
    baseCost: 200000000,
    growth: 1,
    kind: "allMult",
    amount: 1.5,
  },
  {
    id: "ddr5",
    name: "16GB DDR5",
    emoji: "🧬",
    flavor: "Comically large. Achievable. RGB sold separately.",
    baseCost: 250000000000,
    growth: 1,
    kind: "allMult",
    amount: 4,
    note: "unlocks program level 10 · the final form of hardware",
  },
];

// --- published slop ---
export interface ProgramDef {
  id: string;
  name: string;
  emoji: string;
  flavor: string;
  cost: number; // CP for the first copy
  revenue: number; // $/s at level 1
  users: number; // users at level 1
  requires?: string; // upgrade id gate
}

export const PROGRAMS: ProgramDef[] = [
  {
    id: "wrapper",
    name: "B2B SaaS GPT Wrapper",
    emoji: "📊",
    flavor: "AI for Slack, or Slack for AI. Enterprise pricing either way.",
    cost: 100,
    revenue: 2,
    users: 25,
  },
  {
    id: "iosapp",
    name: "Vibecoded iOS App",
    emoji: "📱",
    flavor: "Rejected once for 'having buttons'. Shipped anyway.",
    cost: 1500,
    revenue: 14,
    users: 400,
    requires: "macbook",
  },
  {
    id: "roblox",
    name: "Vibecoded Roblox Game",
    emoji: "🧱",
    flavor: "Oof. Ouch. My bones.",
    cost: 12000,
    revenue: 90,
    users: 6000,
  },
  {
    id: "steam",
    name: "Vibecoded Steam Game",
    emoji: "🎮",
    flavor: "90% positive. 'AI assets' tags trending.",
    cost: 90000,
    revenue: 440,
    users: 30000,
    requires: "steam-direct",
  },
  {
    id: "influencer",
    name: "AI Influencer Channel",
    emoji: "🤳",
    flavor: "Posts 400 times a day. The influencer does not exist.",
    cost: 600000,
    revenue: 2200,
    users: 180000,
  },
  {
    id: "coin",
    name: "Vibe-coded Crypto Coin",
    emoji: "🪙",
    flavor: "The whitepaper was written by the AI. The AI is also an investor.",
    cost: 4000000,
    revenue: 12000,
    users: 1200000,
  },
  {
    id: "agi",
    name: "'AGI' Browser Tab",
    emoji: "🌐",
    flavor: "It's a textarea. With confidence.",
    cost: 30000000,
    revenue: 70000,
    users: 12000000,
  },
];

// --- the unpaid CS major intern (hired and laid off by AI-powered HR) ---
// Pure flavor text: engine.ts picks lines at random, main.ts shows them.
export const INTERN_HIRE_REASONS = [
  "Has 'LeetCode 600' in their bio. Has never shipped anything.",
  "Said 'I use Arch, btw' in the interview. AI took that as culture fit.",
  "Only applicant willing to work for course credit at a company with no courses.",
  "Their GitHub is 40 forks of todo apps. Prolific.",
  "Asked about a return offer. The AI said 'absolutely' (it hallucinated).",
  "Résumé said 'synergy' 14 times. Strong hire.",
  "Listed ChatGPT as a reference. ChatGPT confirmed.",
  "Applied 0.3s after the posting went up. Initiative.",
  "Took Data Structures twice. 'For depth.'",
];

export const INTERN_IDLE_LINES = [
  "Hour 3 of configuring Neovim.",
  "Asked the agents for help. The agents asked the intern for help.",
  "Compensation: exposure, a résumé line, and one (1) free LaCroix.",
  "Is 'just going to rewrite it in Rust real quick'.",
  "Keeps the API key on a sticky note. 'For accessibility.'",
  "Clicking Approve while watching a lecture at 2× speed.",
  "Updating LinkedIn: 'Software Engineer (AI) @ Stealth'.",
  "Grinding LeetCode on company time. You aren't paying for the time.",
];

export const INTERN_LAYOFF_LINES = [
  "Sent: 'We're thrilled to announce you're no longer part of this journey ✨'",
  "Severance: a sticker and a reference letter written by GPT.",
  "The AI also wrote their LinkedIn recommendation. It's glowing. It's about a different person.",
  "Intern let go. They'll be fine, they're 'learning Rust' now.",
  "LinkedIn updated: 'Founder, Stealth Startup'.",
];

export const INTERN_BLAME_LINES = [
  "Intern blamed. Their defense: 'it was in .env.example, that's not the real one, right?'",
  "Intern publicly takes the fall. Gains 4,000 LinkedIn followers. You gain nothing.",
  "Intern blamed. Their LinkedIn now lists 'incident response' as a skill.",
  "Intern blamed. They're now 'open to work'.",
];

// --- progression gates shared by every program type ---
export interface LevelReq {
  agents?: number;
  users?: number;
  upgrade?: string;
}

export const LEVEL_REQS: Record<number, LevelReq> = {
  2: { agents: 3 },
  3: { agents: 8 },
  4: { upgrade: "llm-key" },
  5: { upgrade: "server-rack" },
  6: { agents: 40 },
  7: { upgrade: "gpu-5090", users: 250000 },
  8: { upgrade: "cluster" },
  9: { agents: 150 },
  10: { upgrade: "ddr5" },
};
