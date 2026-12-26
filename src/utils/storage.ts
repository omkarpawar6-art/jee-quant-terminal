import type { StrategyConfig } from '../types/sim';

export const STORAGE_KEY = 'jee_quant_terminal_v2_state';

export interface PersistedState {
  stratA?: StrategyConfig;
  stratB?: StrategyConfig;
  trialsPerShift?: number;
  targetPct?: number;
}

export function loadLocalState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as PersistedState;
    if (!saved || typeof saved !== 'object') return null;
    return saved;
  } catch {
    return null;
  }
}

export function saveLocalState(data: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearLocalState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
