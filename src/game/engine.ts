// Rules for earning and spending. The content itself lives in data.ts; this
// module interprets it against one GameState, so pricing, effects, and growth
// follow a single processing path.

import { AGENTS, LEVEL_REQS, PROGRAMS, UPGRADES } from "./data.ts";
import type { AgentDef, ProgramDef, UpgradeDef } from "./data.ts";

// --- tuning constants ---
export const START_MONEY = 250;
export const PROGRAM_USAGE_SHARE = 0.25; // API bill as a share of a program's revenue
export const REVENUE_GROWTH = 2.2; // program revenue per level
export const USER_GROWTH = 2.5; // program users per level
export const PUBLISH_GROWTH = 1.8; // publish price per owned copy of a type
export const LEVEL_COST_GROWTH = 4.5; // CP cost per level

// --- incidents ---
export const BREACH_CHANCE_PER_SEC = 0.0025; // once you employ at least one agent
export const BREACH_USAGE_MULT = 10; // API bills while the key is exposed
export const BREACH_PURGE_SECONDS = 45; // how long the free fix takes
export const BREACH_ROTATE_FLOOR = 500; // minimum cost to rotate the key
export const BREACH_ROTATE_USAGE_SECONDS = 60; // rotate costs this many seconds of normal API spend
export const BREACH_REFUND_SHARE = 0.25; // bank lost when an apology thread gets ratio'd

export interface GameState {
  cp: number;
  totalCp: number;
  money: number;
  clicks: number;
  autoApprovals: number;
  autoAcc: number; // fractional approval credit from autoclickers
  agents: Record<string, number>;
  upgrades: Record<string, number>;
  programs: ProgramInstance[];
  milestones: string[];
  breach: Breach | null; // active API key exposure
}

export interface ProgramInstance {
  defId: string;
  name: string;
  level: number;
}

// While the key is exposed, purgeRemaining === null means "leaking, no fix
// chosen yet" and a number means "purging git history, this many seconds left".
export interface Breach {
  purgeRemaining: number | null;
}

export function defaultState(): GameState {
  return {
    cp: 0,
    totalCp: 0,
    money: START_MONEY,
    clicks: 0,
    autoApprovals: 0,
    autoAcc: 0,
    agents: {},
    upgrades: {},
    programs: [],
    milestones: [],
    breach: null,
  };
}

// First time a milestone id is granted, returns true (the caller shows it).
export function grantMilestone(state: GameState, id: string): boolean {
  if (state.milestones.includes(id)) return false;
  state.milestones.push(id);
  return true;
}

export interface Stats {
  cpPerClick: number;
  cpPerSec: number;
  autoRate: number;
  agentCount: number;
  users: number;
  incomePerSec: number; // program revenue
  usagePerSec: number; // agent upkeep + program API bills
  leakPerSec: number; // extra bills while the key is exposed
  netPerSec: number;
  breachChanceMult: number; // multiplier on the random-leak chance
  revenueMult: number; // global program revenue multiplier (ads etc.)
  userMult: number; // global userbase multiplier (referrals etc.)
}

// One walk over the content lists turns owned counts into current rates.
export function computeStats(state: GameState): Stats {
  let clickAdd = 0;
  let clickMult = 1;
  let agentMult = 1;
  let allMult = 1;
  let upkeepMult = 1;
  let autoRate = 0;
  let revenueMult = 1;
  let userMult = 1;
  let breachChanceMult = 1;

  for (const def of UPGRADES) {
    const owned = state.upgrades[def.id] ?? 0;
    if (owned === 0) continue;
    if (def.upkeepMult !== undefined) upkeepMult *= def.upkeepMult;
    switch (def.kind) {
      case "clickAdd":
        clickAdd += def.amount * owned;
        break;
      case "clickMult":
        clickMult *= def.amount;
        break;
      case "agentMult":
        agentMult *= 1 + def.amount * owned;
        break;
      case "allMult":
        allMult *= def.amount;
        break;
      case "autoRate":
        autoRate += def.amount;
        break;
      case "revenueMult":
        revenueMult *= 1 + def.amount * owned;
        break;
      case "userMult":
        userMult *= 1 + def.amount * owned;
        break;
      case "breachResist":
        breachChanceMult *= Math.pow(def.amount, owned);
        break;
    }
  }

  let cpPerSec = 0;
  let usagePerSec = 0;
  let agentCount = 0;
  for (const def of AGENTS) {
    const owned = state.agents[def.id] ?? 0;
    agentCount += owned;
    cpPerSec += owned * def.cps;
    usagePerSec += owned * def.upkeep;
  }
  cpPerSec = cpPerSec * agentMult * allMult;
  usagePerSec *= upkeepMult;

  let users = 0;
  let incomePerSec = 0;
  for (const inst of state.programs) {
    const def = programDef(inst.defId);
    if (!def) continue;
    users += programUsers(inst, def);
    incomePerSec += programRevenue(inst, def);
  }
  incomePerSec *= revenueMult; // ads and marketing scale the whole catalog
  users *= userMult; // referral loops scale the whole userbase
  usagePerSec += incomePerSec * PROGRAM_USAGE_SHARE;

  // clout: your slop's users hype up your clicking
  const clout = 1 + Math.min(2, (users / 25000) * 0.01);

  const leakPerSec = state.breach ? usagePerSec * (BREACH_USAGE_MULT - 1) : 0;

  return {
    cpPerClick: (1 + clickAdd) * clickMult * allMult * clout,
    cpPerSec,
    autoRate,
    agentCount,
    users,
    incomePerSec,
    usagePerSec,
    leakPerSec,
    netPerSec: incomePerSec - usagePerSec - leakPerSec,
    breachChanceMult,
    revenueMult,
    userMult,
  };
}

// --- program math ---
export function programDef(defId: string): ProgramDef | undefined {
  return PROGRAMS.find((def) => def.id === defId);
}

export function programRevenue(
  inst: ProgramInstance,
  def: ProgramDef,
): number {
  return def.revenue * Math.pow(REVENUE_GROWTH, inst.level - 1);
}

export function programUsers(inst: ProgramInstance, def: ProgramDef): number {
  return def.users * Math.pow(USER_GROWTH, inst.level - 1);
}

export function publishCost(state: GameState, def: ProgramDef): number {
  const copies = state.programs.filter((inst) => inst.defId === def.id).length;
  return def.cost * Math.pow(PUBLISH_GROWTH, copies);
}

export function publishLocked(state: GameState, def: ProgramDef): boolean {
  return def.requires !== undefined &&
    (state.upgrades[def.requires] ?? 0) === 0;
}

export function levelUpCost(
  inst: ProgramInstance,
): { cp: number; money: number } {
  const def = programDef(inst.defId);
  if (!def) return { cp: 0, money: 0 };
  return {
    cp: def.cost * Math.pow(LEVEL_COST_GROWTH, inst.level),
    money: inst.level < 2 ? 0 : def.revenue * 80 * Math.pow(3, inst.level - 2),
  };
}

// First unmet requirement for reaching `inst.level + 1`, if any.
export function missingLevelReq(
  state: GameState,
  inst: ProgramInstance,
): string | null {
  const req = LEVEL_REQS[inst.level + 1];
  if (!req) return null;
  const stats = computeStats(state);
  if (req.agents !== undefined && stats.agentCount < req.agents) {
    return `${req.agents} agents total`;
  }
  if (req.users !== undefined && stats.users < req.users) {
    return `${fmtUserTarget(req.users)} users total`;
  }
  if (req.upgrade !== undefined && (state.upgrades[req.upgrade] ?? 0) === 0) {
    const upgrade = UPGRADES.find((def) => def.id === req.upgrade);
    return upgrade ? upgrade.name : "an upgrade";
  }
  return null;
}

function fmtUserTarget(users: number): string {
  if (users >= 1000000) return `${users / 1000000}M`;
  if (users >= 1000) return `${users / 1000}K`;
  return `${users}`;
}

// --- pricing ---
export function agentCost(state: GameState, def: AgentDef): number {
  return def.baseCost * Math.pow(def.growth, state.agents[def.id] ?? 0);
}

export function upgradeCost(state: GameState, def: UpgradeDef): number {
  return def.baseCost * Math.pow(def.growth, state.upgrades[def.id] ?? 0);
}

export function upgradeMaxed(state: GameState, def: UpgradeDef): boolean {
  const owned = state.upgrades[def.id] ?? 0;
  if (def.max !== undefined) return owned >= def.max;
  return def.growth === 1 && owned >= 1; // growth 1 without a cap = one-shot
}

export function upgradeLocked(state: GameState, def: UpgradeDef): boolean {
  return def.requires !== undefined &&
    (state.upgrades[def.requires] ?? 0) === 0;
}

// --- purchases ---
export type BuyResult =
  | { ok: true }
  | { ok: false; reason: "cost" | "locked" | "maxed" };

function spendCp(state: GameState, price: number): boolean {
  if (state.cp < price) return false;
  state.cp -= price;
  return true;
}

export function buyAgent(state: GameState, def: AgentDef): BuyResult {
  if (!spendCp(state, agentCost(state, def))) {
    return { ok: false, reason: "cost" };
  }
  state.agents[def.id] = (state.agents[def.id] ?? 0) + 1;
  return { ok: true };
}

export function buyUpgrade(state: GameState, def: UpgradeDef): BuyResult {
  if (upgradeMaxed(state, def)) return { ok: false, reason: "maxed" };
  if (upgradeLocked(state, def)) return { ok: false, reason: "locked" };
  const cost = upgradeCost(state, def);
  if (def.currency === "money") {
    if (state.money < cost) return { ok: false, reason: "cost" };
    state.money -= cost;
  } else if (!spendCp(state, cost)) {
    return { ok: false, reason: "cost" };
  }
  state.upgrades[def.id] = (state.upgrades[def.id] ?? 0) + 1;
  return { ok: true };
}

export function publishProgram(
  state: GameState,
  def: ProgramDef,
  name: string,
): BuyResult {
  if (publishLocked(state, def)) return { ok: false, reason: "locked" };
  if (!spendCp(state, publishCost(state, def))) {
    return { ok: false, reason: "cost" };
  }
  const trimmed = name.trim();
  state.programs.push({
    defId: def.id,
    name: trimmed === "" ? "Untitled Slop" : trimmed,
    level: 1,
  });
  return { ok: true };
}

export function levelUpProgram(
  state: GameState,
  index: number,
): BuyResult {
  const inst = state.programs[index];
  const def = inst ? programDef(inst.defId) : undefined;
  if (!inst || !def) return { ok: false, reason: "locked" };
  if (missingLevelReq(state, inst)) return { ok: false, reason: "locked" };
  const cost = levelUpCost(inst);
  if (state.cp < cost.cp || state.money < cost.money) {
    return { ok: false, reason: "cost" };
  }
  state.cp -= cost.cp;
  state.money -= cost.money;
  inst.level += 1;
  return { ok: true };
}

// --- incidents ---
export function breachRotateCost(state: GameState): number {
  const usage = computeStats(state).usagePerSec;
  return Math.max(
    BREACH_ROTATE_FLOOR,
    usage * BREACH_ROTATE_USAGE_SECONDS,
  );
}

export function fixBreachRotate(state: GameState): BuyResult {
  if (!state.breach) return { ok: false, reason: "locked" };
  const cost = breachRotateCost(state);
  if (state.money < cost) return { ok: false, reason: "cost" };
  state.money -= cost;
  state.breach = null;
  return { ok: true };
}

export function fixBreachPurge(state: GameState): BuyResult {
  if (!state.breach || state.breach.purgeRemaining !== null) {
    return { ok: false, reason: "locked" };
  }
  state.breach.purgeRemaining = BREACH_PURGE_SECONDS;
  return { ok: true };
}

export interface ApologyResult {
  viral: boolean; // the thread popped: bonus CP
  backfired: boolean; // the thread got ratio'd: refund wave
}

export function fixBreachApology(
  state: GameState,
  rng: () => number = Math.random,
): ApologyResult | null {
  if (!state.breach) return null;
  state.breach = null;
  // the internet loves a good apology thread... half the time
  if (rng() < 0.5) {
    const stats = computeStats(state);
    state.cp += Math.max(50, stats.cpPerSec * 45);
    return { viral: true, backfired: false };
  }
  // ...the other half it becomes the main character
  state.money *= 1 - BREACH_REFUND_SHARE;
  return { viral: false, backfired: true };
}

// --- per-frame behavior ---
export function approve(state: GameState): number {
  const gain = computeStats(state).cpPerClick;
  state.cp += gain;
  state.totalCp += gain;
  state.clicks += 1;
  return gain;
}

export function tick(state: GameState, dt: number): void {
  const stats = computeStats(state);
  if (stats.cpPerSec > 0) {
    state.cp += stats.cpPerSec * dt;
    state.totalCp += stats.cpPerSec * dt;
  }
  state.money += stats.netPerSec * dt;
  if (stats.autoRate > 0) {
    state.autoAcc += stats.autoRate * dt;
    while (state.autoAcc >= 1) {
      state.autoAcc -= 1;
      state.autoApprovals += 1;
      state.cp += stats.cpPerClick;
      state.totalCp += stats.cpPerClick;
    }
  }

  // random incident: exposed API key (needs at least one agent to leak;
  // secrets managers make leaks rarer)
  if (!state.breach && stats.agentCount > 0) {
    if (Math.random() < BREACH_CHANCE_PER_SEC * dt * stats.breachChanceMult) {
      state.breach = { purgeRemaining: null };
    }
  }
  if (state.breach && state.breach.purgeRemaining !== null) {
    state.breach.purgeRemaining -= dt;
    if (state.breach.purgeRemaining <= 0) state.breach = null;
  }
}

// --- debug helpers (only reachable from the ?debug panel) ---
export function debugTriggerBreach(state: GameState): void {
  if (!state.breach) state.breach = { purgeRemaining: null };
}

export function debugEndBreach(state: GameState): void {
  state.breach = null;
}
