// Local persistence: autosave to localStorage, defensive load, and offline
// catch-up when the player returns.

import type { GameState } from "./engine.ts";
import { defaultState } from "./engine.ts";

const KEY = "vibe-exe-save-v1";

export interface SaveData {
  state: GameState;
  at: number;
}

interface RawSave {
  v?: number;
  lastSaved?: number;
  [key: string]: unknown;
}

function num(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function strRecord(value: unknown): Record<string, number> {
  if (typeof value !== "object" || value === null) return {};
  const out: Record<string, number> = {};
  for (const [key, count] of Object.entries(value as Record<string, unknown>)) {
    if (typeof count === "number" && count > 0) out[key] = count;
  }
  return out;
}

export function load(): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as RawSave;
    if (data.v !== 1) return null;

    const state = defaultState();
    state.cp = num(data.cp, 0);
    state.totalCp = num(data.totalCp, 0);
    state.money = num(data.money, state.money);
    state.clicks = num(data.clicks, 0);
    state.autoApprovals = num(data.autoApprovals, 0);
    state.autoAcc = num(data.autoAcc, 0);
    state.agents = strRecord(data.agents);
    state.upgrades = strRecord(data.upgrades);
    if (Array.isArray(data.programs)) {
      state.programs = data.programs
        .filter((inst) => typeof inst === "object" && inst !== null)
        .map((inst) => inst as unknown as GameState["programs"][number])
        .filter((inst) =>
          typeof inst.defId === "string" &&
          typeof inst.name === "string" &&
          typeof inst.level === "number" &&
          inst.level >= 1
        );
    }
    if (Array.isArray(data.milestones)) {
      state.milestones = data.milestones.filter((id) => typeof id === "string");
    }
    if (
      typeof data.breach === "object" && data.breach !== null &&
      "purgeRemaining" in data.breach
    ) {
      const breach = data.breach as { purgeRemaining?: unknown };
      state.breach = {
        purgeRemaining: typeof breach.purgeRemaining === "number"
          ? breach.purgeRemaining
          : null,
      };
    }

    if (
      typeof data.intern === "object" && data.intern !== null &&
      typeof (data.intern as { reason?: unknown }).reason === "string"
    ) {
      state.intern = { reason: (data.intern as { reason: string }).reason };
    }
    state.internHires = num(data.internHires, 0);
    state.internCooldown = num(data.internCooldown, 0);
    state.agentDowntime = num(data.agentDowntime, 0);

    return { state, at: num(data.lastSaved, Date.now()) };
  } catch {
    return null; // corrupted save: start fresh rather than crash
  }
}

export function save(state: GameState): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ v: 1, ...state, lastSaved: Date.now() }),
    );
  } catch {
    // storage may be unavailable (private mode); the game keeps running
  }
}

export function wipe(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing to do
  }
}
