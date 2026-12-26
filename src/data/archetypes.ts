import type {
  CategoryCode,
  PortfolioKey,
  ShiftEntry,
  StrategyConfig,
  SubjectKey,
} from '../types/sim';

export function cloneStrategy(obj: StrategyConfig): StrategyConfig {
  return JSON.parse(JSON.stringify(obj)) as StrategyConfig;
}

export const ARCHETYPES: Record<string, StrategyConfig> = {
  grinder99: {
    riskPolicy: 'smart2',
    order: 'C,P,M',
    bailout: 3.0,
    fatigue: 8,
    endgame: 18,
    cherryPick: 80,
    subjects: {
      P: { mastery: 68, elim1: 48, elim2: 30, trap: 20, speed: 2.1, silly: 8, trait: true },
      C: { mastery: 74, elim1: 54, elim2: 34, trap: 24, speed: 1.4, silly: 9, trait: true },
      M: { mastery: 46, elim1: 30, elim2: 16, trap: 28, speed: 3.4, silly: 10, trait: true },
    },
  },
  pure1elim: {
    riskPolicy: 'elim1',
    order: 'C,P,M',
    bailout: 3.0,
    fatigue: 7,
    endgame: 22,
    cherryPick: 75,
    subjects: {
      P: { mastery: 55, elim1: 72, elim2: 20, trap: 22, speed: 2.1, silly: 8, trait: true },
      C: { mastery: 60, elim1: 75, elim2: 22, trap: 24, speed: 1.5, silly: 8, trait: true },
      M: { mastery: 40, elim1: 65, elim2: 14, trap: 30, speed: 3.2, silly: 9, trait: false },
    },
  },
  chemHeavy: {
    riskPolicy: 'dynamic',
    order: 'C,P,M',
    bailout: 2.5,
    fatigue: 7,
    endgame: 20,
    cherryPick: 80,
    subjects: {
      P: { mastery: 62, elim1: 44, elim2: 26, trap: 22, speed: 2.2, silly: 8, trait: true },
      C: { mastery: 82, elim1: 62, elim2: 42, trap: 18, speed: 1.3, silly: 7, trait: true },
      M: { mastery: 32, elim1: 24, elim2: 12, trap: 36, speed: 3.6, silly: 11, trait: false },
    },
  },
  egoMaths: {
    riskPolicy: 'elim1',
    order: 'M,P,C',
    bailout: 6.0,
    fatigue: 14,
    endgame: 12,
    cherryPick: 60,
    subjects: {
      P: { mastery: 64, elim1: 42, elim2: 22, trap: 24, speed: 2.3, silly: 11, trait: true },
      C: { mastery: 52, elim1: 38, elim2: 18, trap: 30, speed: 1.8, silly: 13, trait: false },
      M: { mastery: 66, elim1: 40, elim2: 22, trap: 26, speed: 3.5, silly: 10, trait: true },
    },
  },
  conservative: {
    riskPolicy: 'conservative',
    order: 'C,P,M',
    bailout: 2.5,
    fatigue: 7,
    endgame: 15,
    cherryPick: 80,
    subjects: {
      P: { mastery: 68, elim1: 48, elim2: 30, trap: 20, speed: 2.1, silly: 8, trait: true },
      C: { mastery: 74, elim1: 54, elim2: 34, trap: 24, speed: 1.4, silly: 9, trait: true },
      M: { mastery: 46, elim1: 30, elim2: 16, trap: 28, speed: 3.4, silly: 10, trait: true },
    },
  },
  dynamicQuant: {
    riskPolicy: 'dynamic',
    order: 'C,P,M',
    bailout: 2.5,
    fatigue: 6,
    endgame: 20,
    cherryPick: 85,
    subjects: {
      P: { mastery: 70, elim1: 52, elim2: 34, trap: 19, speed: 2.0, silly: 7, trait: true },
      C: { mastery: 76, elim1: 58, elim2: 38, trap: 21, speed: 1.4, silly: 8, trait: true },
      M: { mastery: 48, elim1: 32, elim2: 18, trap: 27, speed: 3.2, silly: 9, trait: true },
    },
  },
};

export const SUBJ_TRAITS: Record<SubjectKey, { name: string; badge: string; trait: string }> = {
  P: { name: 'Physics', badge: 'Physics Mechanics', trait: 'Dimensional & Limiting-Case Check (+7% Elim)' },
  C: { name: 'Chemistry', badge: 'Chemistry Recall', trait: 'Match-the-Following & Statement Edge (+8% Elim)' },
  M: { name: 'Mathematics', badge: 'Maths Calculation', trait: 'Value-Plugging (n=1, x=0) Edge (+4% Elim)' },
};

export const PORTFOLIO_LABELS: Record<PortfolioKey, string> = {
  modern100: '(Modern 2022–26)',
  era2526: '(2025–26 Era)',
  all171: '(2016–26 Full)',
  brutal: '(Brutal Shifts)',
  easy: '(High-Cutoff)',
  y2026: '(2026 Only)',
  custom: '(Custom Pick)',
};

export function getPresetShiftIds(archive: ShiftEntry[], key: PortfolioKey): string[] {
  let list: ShiftEntry[] = [];
  if (key === 'modern100') list = archive.filter((s) => s.year >= 2022).slice(0, 100);
  else if (key === 'era2526') list = archive.filter((s) => s.year >= 2025);
  else if (key === 'all171') list = archive;
  else if (key === 'brutal') list = archive.filter((s) => s.bucket === 'BRUTAL');
  else if (key === 'easy') list = archive.filter((s) => s.bucket === 'EASY');
  else if (key === 'y2026') list = archive.filter((s) => s.year === 2026);
  return list.map((s) => s.id);
}

export interface CategoryCutoffSpec {
  code: CategoryCode;
  label: string;
  advCutoffPct: number;
  topNitCsePct: number;
  topNitCorePct: number;
  midNitPct: number;
  lowerNitGftiPct: number;
}

export const CATEGORY_CUTOFFS: Record<CategoryCode, CategoryCutoffSpec> = {
  GEN: {
    code: 'GEN',
    label: 'General (CRL)',
    advCutoffPct: 93.4,
    topNitCsePct: 99.6,
    topNitCorePct: 98.8,
    midNitPct: 96.8,
    lowerNitGftiPct: 93.4,
  },
  EWS: {
    code: 'EWS',
    label: 'EWS',
    advCutoffPct: 81.3,
    topNitCsePct: 99.3,
    topNitCorePct: 98.0,
    midNitPct: 95.0,
    lowerNitGftiPct: 89.5,
  },
  'OBC-NCL': {
    code: 'OBC-NCL',
    label: 'OBC-NCL',
    advCutoffPct: 79.7,
    topNitCsePct: 99.1,
    topNitCorePct: 97.6,
    midNitPct: 94.2,
    lowerNitGftiPct: 88.0,
  },
  SC: {
    code: 'SC',
    label: 'SC',
    advCutoffPct: 60.1,
    topNitCsePct: 97.0,
    topNitCorePct: 93.0,
    midNitPct: 84.5,
    lowerNitGftiPct: 72.0,
  },
  ST: {
    code: 'ST',
    label: 'ST',
    advCutoffPct: 46.7,
    topNitCsePct: 95.0,
    topNitCorePct: 89.0,
    midNitPct: 78.0,
    lowerNitGftiPct: 62.0,
  },
};

export const CANDIDATE_PRESETS = [
  { label: '12.3L (2023)', value: 1230000 },
  { label: '14.1L (2024)', value: 1410000 },
  { label: '14.75L (2025/26)', value: 1475000 },
  { label: '16.0L (Peak Est.)', value: 1600000 },
];

export const RISK_POLICY_LABELS: Record<StrategyConfig['riskPolicy'], string> = {
  conservative: 'No Guess',
  smart2: 'Smart 2-Elim',
  elim1: '1-Elim Gambler',
  dynamic: 'Dynamic EV',
  yolo: 'Full YOLO',
};
