// vibe.exe — an AI slop tycoon.
// Approve the AI's edits to earn Completion Points (CP), then hire agents
// that approve edits for you over time.

// @deno-types="./asset-url.d.ts"
import logoUrl from "./assets/logo.svg?no-inline";

const app = document.querySelector<HTMLElement>("#app")!;

// --- state ---
let cp = 0;
let clicks = 0;

// --- formatting ---
const UNITS = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];

function fmt(n: number): string {
  if (n < 1000) return (Math.round(n * 10) / 10).toLocaleString("en-US");
  let tier = -1;
  let value = n;
  while (value >= 1000 && tier < UNITS.length - 1) {
    value /= 1000;
    tier++;
  }
  return `${(Math.round(value * 100) / 100).toLocaleString("en-US")}${
    UNITS[tier]
  }`;
}

// --- tiny DOM helper ---
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else node.setAttribute(key, value);
  }
  for (const child of children) node.append(child);
  return node;
}

// --- agents: the AI approves edits while you are away from the button ---
interface AgentDef {
  id: string;
  name: string;
  emoji: string;
  flavor: string;
  baseCost: number;
  growth: number;
  cps: number;
}

const AGENTS: AgentDef[] = [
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

const agents: Record<string, number> = {};

function agentCost(def: AgentDef): number {
  return def.baseCost * Math.pow(def.growth, agents[def.id] ?? 0);
}

function agentCps(): number {
  let total = 0;
  for (const def of AGENTS) total += (agents[def.id] ?? 0) * def.cps;
  return total;
}

function agentCount(): number {
  let total = 0;
  for (const def of AGENTS) total += agents[def.id] ?? 0;
  return total;
}

// --- upgrades: tools and hardware that change how the system grows ---
interface UpgradeDef {
  id: string;
  name: string;
  emoji: string;
  flavor: string;
  baseCost: number;
  growth: number;
  max?: number;
  kind: "clickAdd" | "clickMult" | "agentMult" | "autoRate";
  amount: number;
  requires?: string;
}

const UPGRADES: UpgradeDef[] = [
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

const upgrades: Record<string, number> = {};

function upgradeOwned(id: string): number {
  return upgrades[id] ?? 0;
}

function upgradeCost(def: UpgradeDef): number {
  return def.baseCost * Math.pow(def.growth, upgradeOwned(def.id));
}

function upgradeMaxed(def: UpgradeDef): boolean {
  return def.max !== undefined && upgradeOwned(def.id) >= def.max;
}

function upgradeLocked(def: UpgradeDef): boolean {
  return def.requires !== undefined && upgradeOwned(def.requires) === 0;
}

// --- derived stats ---
function clickAdd(): number {
  let total = 0;
  for (const def of UPGRADES) {
    if (def.kind === "clickAdd") total += def.amount * upgradeOwned(def.id);
  }
  return total;
}

function clickMult(): number {
  let total = 1;
  for (const def of UPGRADES) {
    if (def.kind === "clickMult" && upgradeOwned(def.id) > 0) {
      total *= def.amount;
    }
  }
  return total;
}

function agentMult(): number {
  let total = 1;
  for (const def of UPGRADES) {
    if (def.kind === "agentMult") {
      total *= 1 + def.amount * upgradeOwned(def.id);
    }
  }
  return total;
}

function autoRate(): number {
  let total = 0;
  for (const def of UPGRADES) {
    if (def.kind === "autoRate" && upgradeOwned(def.id) > 0) {
      total += def.amount;
    }
  }
  return total;
}

function cpPerClick(): number {
  return (1 + clickAdd()) * clickMult();
}

// --- the fake diff the AI keeps producing ---
const AI_LINES = [
  "const isVibe = true; // trust me",
  "// TODO: ask the AI what this does",
  "if (works) { dontTouch(); }",
  "deployToProd(untested);",
  "catch (error) { /* it's fine */ }",
  "// generated at temperature 0.9",
  "const users = Infinity; // marketing said so",
  "return slop; // it ships",
  "// AI: this follows best practices (probably)",
  "retry(onFire);",
  "const test = production; // close enough",
  "// your code here (the AI got this far)",
];

const diffBox = el("div", { class: "diff", "aria-live": "polite" });
let nextLine = 0;
let pendingLine: HTMLDivElement | null = null;
let pendingSign: HTMLSpanElement | null = null;

function pushPendingLine() {
  const sign = el("span", { class: "diff-sign" }, "+");
  pendingLine = el(
    "div",
    { class: "diff-line pending" },
    sign,
    AI_LINES[nextLine % AI_LINES.length],
  );
  pendingSign = sign;
  nextLine++;
  diffBox.append(pendingLine);
  while (diffBox.childElementCount > 9) diffBox.firstElementChild?.remove();
}

function approveLine() {
  if (pendingLine && pendingSign) {
    pendingLine.classList.remove("pending");
    pendingLine.classList.add("approved");
    pendingSign.textContent = "✓";
    pendingLine = null;
    pendingSign = null;
  }
  pushPendingLine();
}

// --- layout ---
const cpValue = el("b", {}, "0");
const cpsValue = el("b", {}, "+0/s");
const teamValue = el("b", {}, "0");

const topbar = el(
  "header",
  { class: "topbar" },
  el(
    "div",
    { class: "brand" },
    el("img", {
      class: "logo",
      src: logoUrl,
      alt: "vibe.exe logo",
      width: "28",
      height: "28",
    }),
    el(
      "div",
      {},
      el("div", { class: "title" }, "vibe.exe"),
      el("div", { class: "subtitle" }, "ship slop"),
    ),
  ),
  el(
    "div",
    { class: "resources" },
    el(
      "div",
      { class: "res" },
      el("span", { class: "res-label" }, "🧩 Completion Points"),
      cpValue,
    ),
    el(
      "div",
      { class: "res" },
      el("span", { class: "res-label" }, "⚙️ auto-approve"),
      cpsValue,
    ),
    el(
      "div",
      { class: "res" },
      el("span", { class: "res-label" }, "🤖 agents"),
      teamValue,
    ),
  ),
);

const floaters = el("div", { class: "floaters" });

const approveSub = el("span", { class: "approve-sub" }, "+1 CP");

const approveBtn = el(
  "button",
  { class: "approve", type: "button" },
  el("span", { class: "approve-main" }, "✅ Approve edit"),
  approveSub,
);

const statsClicks = el("b", {}, "0");
const statsAuto = el("b", {}, "0");

const left = el(
  "section",
  { class: "panel" },
  el(
    "div",
    { class: "panel-head" },
    el("span", {}, "DIFF REVIEW"),
    el("span", { class: "muted" }, "review.py"),
  ),
  approveBtn,
  diffBox,
  el(
    "div",
    { class: "stats" },
    el("div", { class: "stat" }, el("span", {}, "clicks"), statsClicks),
    el("div", { class: "stat" }, el("span", {}, "auto-approvals"), statsAuto),
  ),
  floaters,
);

// --- agent shop ---
interface AgentRowRefs {
  def: AgentDef;
  owned: HTMLElement;
  cost: HTMLElement;
  button: HTMLButtonElement;
}

const agentRows: AgentRowRefs[] = [];

function buildAgentRow(def: AgentDef): HTMLDivElement {
  const owned = el("b", { class: "owned" }, "×0");
  const cost = el("span", { class: "cost" }, "");
  const button = el(
    "button",
    { class: "buy", type: "button" },
    el("span", { class: "buy-label" }, "hire"),
    cost,
  );
  button.addEventListener("click", () => {
    const price = agentCost(def);
    if (cp < price) return; // unaffordable purchases are prevented
    cp -= price;
    agents[def.id] = (agents[def.id] ?? 0) + 1;
    refreshAgentRows();
    updateHeader();
  });
  agentRows.push({ def, owned, cost, button });
  return el(
    "div",
    { class: "shop-row" },
    el("span", { class: "shop-emoji" }, def.emoji),
    el(
      "div",
      { class: "shop-info" },
      el("div", { class: "shop-name" }, def.name, owned),
      el("div", { class: "shop-flavor muted" }, def.flavor),
      el("div", { class: "shop-rate" }, `${fmt(def.cps)} CP/s each`),
    ),
    button,
  );
}

function refreshAgentRows() {
  for (const row of agentRows) {
    row.owned.textContent = `×${agents[row.def.id] ?? 0}`;
    row.cost.textContent = `${fmt(agentCost(row.def))} CP`;
  }
}

// --- upgrade shop rows (per-item logic, for now) ---
interface UpgradeRowRefs {
  def: UpgradeDef;
  owned: HTMLElement;
  cost: HTMLElement;
  label: HTMLElement;
  button: HTMLButtonElement;
}

const upgradeRows: UpgradeRowRefs[] = [];

function upgradeEffectLabel(def: UpgradeDef): string {
  switch (def.kind) {
    case "clickAdd":
      return `+${fmt(def.amount)} CP per click`;
    case "clickMult":
      return `×${def.amount} click power`;
    case "agentMult":
      return `+${Math.round(def.amount * 100)}% agent output`;
    case "autoRate":
      return `+${def.amount} approvals/s`;
  }
}

function buildUpgradeRow(def: UpgradeDef): HTMLDivElement {
  const owned = el("b", { class: "owned" }, "");
  const cost = el("span", { class: "cost" }, "");
  const label = el("span", { class: "buy-label" }, "buy");
  const button = el("button", { class: "buy", type: "button" }, label, cost);
  button.addEventListener("click", () => {
    if (upgradeMaxed(def) || upgradeLocked(def)) return;
    const price = upgradeCost(def);
    if (cp < price) return; // unaffordable purchases are prevented
    cp -= price;
    upgrades[def.id] = (upgrades[def.id] ?? 0) + 1;
    refreshUpgradeRows();
    updateHeader();
  });
  upgradeRows.push({ def, owned, cost, label, button });
  return el(
    "div",
    { class: "shop-row" },
    el("span", { class: "shop-emoji" }, def.emoji),
    el(
      "div",
      { class: "shop-info" },
      el("div", { class: "shop-name" }, def.name, owned),
      el("div", { class: "shop-flavor muted" }, def.flavor),
      el("div", { class: "shop-rate" }, upgradeEffectLabel(def)),
    ),
    button,
  );
}

function refreshUpgradeRows() {
  for (const row of upgradeRows) {
    const count = upgradeOwned(row.def.id);
    const maxed = upgradeMaxed(row.def);
    const locked = upgradeLocked(row.def);
    row.owned.textContent = count > 0 ? `×${count}` : "";
    row.cost.textContent = maxed ? "" : `${fmt(upgradeCost(row.def))} CP`;
    row.label.textContent = maxed ? "max" : locked ? "locked" : "buy";
    row.button.disabled = maxed || locked;
  }
}

const right = el(
  "aside",
  { class: "panel" },
  el(
    "div",
    { class: "panel-head" },
    el("span", {}, "SHOP"),
    el("span", { class: "muted" }, "vibecoding gear"),
  ),
  el("div", { class: "section-title" }, "🛠️ Tools & hardware"),
  ...UPGRADES.map(buildUpgradeRow),
  el("div", { class: "section-title" }, "🤖 AI agents"),
  ...AGENTS.map(buildAgentRow),
);

const layout = el("main", { class: "layout" }, left, right);
const footer = el(
  "footer",
  { class: "footer" },
  "vibe.exe · progress autosaves locally · an AI slop tycoon",
);

app.append(topbar, layout, footer);

// --- actions ---
let autoAcc = 0;
let autoApprovals = 0;

function updateHeader() {
  cpValue.textContent = Math.floor(cp).toLocaleString("en-US");
  cpsValue.textContent = `+${fmt(agentCps() * agentMult())}/s`;
  teamValue.textContent = agentCount().toLocaleString("en-US");
  statsClicks.textContent = clicks.toLocaleString("en-US");
  statsAuto.textContent = Math.floor(autoApprovals).toLocaleString("en-US");
  approveSub.textContent = `+${fmt(cpPerClick())} CP`;
}

function updateAffordability() {
  for (const row of agentRows) {
    row.button.disabled = cp < agentCost(row.def);
  }
  for (const row of upgradeRows) {
    const blocked = upgradeMaxed(row.def) || upgradeLocked(row.def);
    row.button.disabled = blocked || cp < upgradeCost(row.def);
  }
}

function runAutoApprovals(dt: number) {
  const rate = autoRate();
  if (rate <= 0) return;
  autoAcc += rate * dt;
  while (autoAcc >= 1) {
    autoAcc -= 1;
    autoApprovals++;
    cp += cpPerClick();
  }
}

approveBtn.addEventListener("click", (event) => {
  const gain = cpPerClick();
  cp += gain;
  clicks++;
  approveLine();

  const floater = el("span", { class: "floater" }, `+${fmt(gain)} CP`);
  const panelRect = left.getBoundingClientRect();
  floater.style.left = `${
    event.clientX - panelRect.left + (Math.random() * 48 - 24)
  }px`;
  floater.style.top = `${event.clientY - panelRect.top - 12}px`;
  floaters.append(floater);
  floater.addEventListener("animationend", () => floater.remove());

  updateHeader();
});

// --- main loop: growth depends on elapsed seconds, not frame count ---
let lastFrame = performance.now();
let visualAcc = 0;

function frame(now: number) {
  const dt = Math.min(1, (now - lastFrame) / 1000);
  lastFrame = now;

  const cps = agentCps() * agentMult();
  if (cps > 0) cp += cps * dt;
  runAutoApprovals(dt);

  // the shop's diff lines tick along as long as anything is approving
  visualAcc += dt;
  if (visualAcc >= 0.7 && (cps > 0 || autoRate() > 0)) {
    visualAcc = 0;
    approveLine();
  }

  updateHeader();
  updateAffordability();
  requestAnimationFrame(frame);
}

// --- boot ---
pushPendingLine();
refreshAgentRows();
refreshUpgradeRows();
updateHeader();
requestAnimationFrame(frame);
