// vibe.exe — an AI slop tycoon.
// Approve the AI's edits to earn Completion Points (CP), then hire agents
// that approve edits for you over time.

// @deno-types="./asset-url.d.ts"
import logoUrl from "./assets/logo.svg?no-inline";

const app = document.querySelector<HTMLElement>("#app")!;

// --- state ---
let cp = 0;
let clicks = 0;
const CP_PER_CLICK = 1;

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

const approveBtn = el(
  "button",
  { class: "approve", type: "button" },
  el("span", { class: "approve-main" }, "✅ Approve edit"),
  el("span", { class: "approve-sub" }, `+${CP_PER_CLICK} CP`),
);

const statsClicks = el("b", {}, "0");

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

const right = el(
  "aside",
  { class: "panel" },
  el(
    "div",
    { class: "panel-head" },
    el("span", {}, "SHOP"),
    el("span", { class: "muted" }, "AI agents"),
  ),
  el(
    "p",
    { class: "muted" },
    "Agents approve edits for you, in CP per second.",
  ),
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
function updateHeader() {
  cpValue.textContent = Math.floor(cp).toLocaleString("en-US");
  cpsValue.textContent = `+${fmt(agentCps())}/s`;
  teamValue.textContent = agentCount().toLocaleString("en-US");
  statsClicks.textContent = clicks.toLocaleString("en-US");
}

function updateAffordability() {
  for (const row of agentRows) {
    row.button.disabled = cp < agentCost(row.def);
  }
}

approveBtn.addEventListener("click", (event) => {
  cp += CP_PER_CLICK;
  clicks++;
  approveLine();

  const floater = el("span", { class: "floater" }, `+${CP_PER_CLICK} CP`);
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

function frame(now: number) {
  const dt = Math.min(1, (now - lastFrame) / 1000);
  lastFrame = now;

  const cps = agentCps();
  if (cps > 0) cp += cps * dt;

  updateHeader();
  updateAffordability();
  requestAnimationFrame(frame);
}

// --- boot ---
pushPendingLine();
refreshAgentRows();
updateHeader();
requestAnimationFrame(frame);
