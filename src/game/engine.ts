// Rules for earning and spending. The content itself lives in data.ts; this
// module interprets it against one GameState, so pricing, effects, and growth
// follow a single processing path.

import { AGENTS, UPGRADES } from "./data.ts";
import type { AgentDef, UpgradeDef } from "./data.ts";

export interface GameState {
  cp: number;
  clicks: number;
  autoApprovals: number;
  autoAcc: number; // fractional approval credit from autoclickers
  agents: Record<string, number>;
  upgrades: Record<string, number>;
}

export function defaultState(): GameState {
  return {
    cp: 0,
    clicks: 0,
    autoApprovals: 0,
    autoAcc: 0,
    agents: {},
    upgrades: {},
  };
}

export interface Stats {
  cpPerClick: number;
  cpPerSec: number;
  autoRate: number;
  agentCount: number;
}

// One walk over the content lists turns owned counts into current rates.
export function computeStats(state: GameState): Stats {
  let clickAdd = 0;
  let clickMult = 1;
  let agentMult = 1;
  let autoRate = 0;

  for (const def of UPGRADES) {
    const owned = state.upgrades[def.id] ?? 0;
    if (owned === 0) continue;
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
      case "autoRate":
        autoRate += def.amount;
        break;
    }
  }

  let cpPerSec = 0;
  let agentCount = 0;
  for (const def of AGENTS) {
    const owned = state.agents[def.id] ?? 0;
    agentCount += owned;
    cpPerSec += owned * def.cps;
  }
  cpPerSec *= agentMult;

  return {
    cpPerClick: (1 + clickAdd) * clickMult,
    cpPerSec,
    autoRate,
    agentCount,
  };
}

// --- pricing ---
export function agentCost(state: GameState, def: AgentDef): number {
  return def.baseCost * Math.pow(def.growth, state.agents[def.id] ?? 0);
}

export function upgradeCost(state: GameState, def: UpgradeDef): number {
  return def.baseCost * Math.pow(def.growth, state.upgrades[def.id] ?? 0);
}

export function upgradeMaxed(state: GameState, def: UpgradeDef): boolean {
  return def.max !== undefined && (state.upgrades[def.id] ?? 0) >= def.max;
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
  if (!spendCp(state, upgradeCost(state, def))) {
    return { ok: false, reason: "cost" };
  }
  state.upgrades[def.id] = (state.upgrades[def.id] ?? 0) + 1;
  return { ok: true };
}

// --- per-frame behavior ---
export function approve(state: GameState): number {
  const gain = computeStats(state).cpPerClick;
  state.cp += gain;
  state.clicks += 1;
  return gain;
}

export function tick(state: GameState, dt: number): void {
  const stats = computeStats(state);
  if (stats.cpPerSec > 0) state.cp += stats.cpPerSec * dt;
  if (stats.autoRate > 0) {
    state.autoAcc += stats.autoRate * dt;
    while (state.autoAcc >= 1) {
      state.autoAcc -= 1;
      state.autoApprovals += 1;
      state.cp += stats.cpPerClick;
    }
  }
}
