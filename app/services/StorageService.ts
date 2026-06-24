import { HydraState, DEFAULT_STATE, WaterLog, HydraSettings, StreakData } from "../types";

const STORAGE_KEY = "hydra_v2";
const LEGACY_KEY = "hydra_v1";

// ─── Migration ────────────────────────────────────────────────────────────────

interface LegacyState {
  settings?: Partial<HydraSettings>;
  logs?: WaterLog[];
  streak?: number;
  lastActiveDate?: string;
}

function migrateFromV1(raw: string): HydraState | null {
  try {
    const legacy = JSON.parse(raw) as LegacyState;
    const streak: StreakData = {
      current: legacy.streak ?? 0,
      longest: legacy.streak ?? 0,
      totalDaysCompleted: 0,
      totalMlConsumed: (legacy.logs ?? []).reduce((s, l) => s + l.amount, 0),
      lastActiveDate: legacy.lastActiveDate ?? "",
      completedDates: [],
    };
    return {
      settings: { ...DEFAULT_STATE.settings, ...(legacy.settings ?? {}) },
      logs: legacy.logs ?? [],
      streak,
    };
  } catch {
    return null;
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export const StorageService = {
  load(): HydraState {
    if (typeof window === "undefined") return { ...DEFAULT_STATE };
    try {
      // Try v2
      const v2 = localStorage.getItem(STORAGE_KEY);
      if (v2) {
        const parsed = JSON.parse(v2) as HydraState;
        // Ensure all keys exist (safe merge for new fields added after initial save)
        return {
          settings: { ...DEFAULT_STATE.settings, ...parsed.settings },
          logs: parsed.logs ?? [],
          streak: { ...DEFAULT_STATE.streak, ...parsed.streak },
        };
      }
      // Try v1 migration
      const v1 = localStorage.getItem(LEGACY_KEY);
      if (v1) {
        const migrated = migrateFromV1(v1);
        if (migrated) {
          StorageService.save(migrated);
          localStorage.removeItem(LEGACY_KEY);
          return migrated;
        }
      }
    } catch {
      // Corruption — start fresh but don't crash
    }
    return { ...DEFAULT_STATE };
  },

  save(state: HydraState): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Storage quota exceeded — try to prune old logs
      if (e instanceof DOMException && e.name === "QuotaExceededError") {
        try {
          const pruned = { ...state, logs: state.logs.slice(-500) };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(pruned));
        } catch {}
      }
    }
  },

  clear(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_KEY);
  },

  /** Save only settings without touching rest of state */
  patchSettings(settings: HydraSettings): void {
    const current = StorageService.load();
    StorageService.save({ ...current, settings });
  },
};
