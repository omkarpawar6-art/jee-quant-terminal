export type SubjectKey = 'P' | 'C' | 'M';

export type RiskPolicy = 'conservative' | 'smart2' | 'elim1' | 'dynamic' | 'yolo';

export type SubjectOrder = 'C,P,M' | 'P,C,M' | 'P,M,C' | 'M,P,C' | 'C,M,P';

export type MarkingMode = 'era' | '4_-1' | '4_-2' | '4_0';

export type PortfolioKey = 'modern100' | 'era2526' | 'all171' | 'brutal' | 'easy' | 'y2026' | 'custom';

export type Bucket = 'BRUTAL' | 'MODERATE' | 'EASY';

export type DashTab =
  | 'overview'
  | 'redline'
  | 'arena'
  | 'shock'
  | 'tape'
  | 'heatmap'
  | 'optimizer'
  | 'rank'
  | 'guide';

export type OutcomeType =
  | 'SOLVED'
  | 'LUCKY_GUESS'
  | 'TRAP_KILLED'
  | 'WRONG_GUESS'
  | 'SILLY_ERR'
  | 'SKIPPED'
  | 'TIMED_OUT';

export type CategoryCode = 'GEN' | 'EWS' | 'OBC-NCL' | 'SC' | 'ST';

export type OptimizerObjective = 'targetHit' | 'meanPct' | 'meanMarks' | 'riskAdjusted';

export type OptimizerScope = 'quick' | 'deep';

export interface EraSpec {
  era: string;
  maxMarks: number;
  mcqPerSubj: number;
  numOffered: number;
  numAttempt: number;
  mcqPos: number;
  mcqNeg: number;
  numPos: number;
  numNeg: number;
}

export interface ShiftEntry extends EraSpec {
  id: string;
  year: number;
  session: string;
  label: string;
  shortLabel: string;
  m99: number;
  m999: number;
  m95: number;
  m90: number;
  diffP: number;
  diffC: number;
  diffM: number;
  bucket: Bucket;
  tag: string;
}

export interface EffectiveRules {
  mcqPos: number;
  mcqNeg: number;
  numPos: number;
  numNeg: number;
  mcqPerSubj: number;
  numOffered: number;
  numAttempt: number;
  maxMarks: number;
}

export interface SubjectConfig {
  mastery: number;
  elim1: number;
  elim2: number;
  trap: number;
  speed: number;
  silly: number;
  trait: boolean;
}

export interface StrategyConfig {
  riskPolicy: RiskPolicy;
  order: SubjectOrder;
  bailout: number;
  fatigue: number;
  endgame: number;
  cherryPick: number;
  subjects: Record<SubjectKey, SubjectConfig>;
}

export interface QuestionCard {
  qNum: number;
  subj: SubjectKey;
  type: 'MCQ' | 'NUM';
  diff: 'E' | 'M' | 'T';
  diffMult: number;
  uSolve: number;
  uSilly: number;
  uElim: number;
  uTrap: number;
  uGuess: number;
  uTimeVar: number;
  uCherry: number;
}

export interface LedgerEntry {
  qNum: number;
  subj: SubjectKey;
  type: 'MCQ' | 'NUM';
  diff: 'E' | 'M' | 'T';
  clock: number;
  phase: 'ROUND 1' | 'ROUND 2' | 'ENDGAME' | 'TIMEOUT';
  outcome: OutcomeType;
  elim: number;
  timeSpent: number;
  delta: number;
}

export interface EquityPoint {
  t: number;
  score: number;
}

export interface SubjectSimStats {
  solvedMarks: number;
  guessAlpha: number;
  trapLoss: number;
  sillyLoss: number;
  guessAttempts: number;
  luckyGuesses: number;
  timedOutCount: number;
  totalMarks: number;
}

export interface SimResult {
  marks: number;
  pct: number;
  solvedMarks: number;
  guessAlpha: number;
  trapLoss: number;
  sillyLoss: number;
  timedOutCount: number;
  guessAttempts: number;
  luckyGuesses: number;
  subjStats: Record<SubjectKey, SubjectSimStats>;
  ledger: LedgerEntry[] | null;
  equityCurve: EquityPoint[] | null;
}

export interface Quantiles {
  p05: number;
  p50: number;
  p95: number;
}

export interface CutoffHitRow {
  cutoff: number;
  pA: number;
  pB: number;
}

export interface ShiftBacktestSummary {
  shift: ShiftEntry;
  meanA: number;
  meanB: number;
  delta: number;
  guessAlphaA: number;
  guessAlphaB: number;
  winRateA: number;
  targetHitA: number;
  targetHitB: number;
}

export interface BacktestResult {
  elapsedMs: number;
  shiftCount: number;
  trialsPerShift: number;
  totalExams: number;
  scoresA: number[];
  scoresB: number[];
  deltas: number[];
  /** 1000-bin percentile histograms (0.0% to 100.0% in 0.1% steps) for fast Rank & Cutoff updates */
  pctBinsA: number[];
  pctBinsB: number[];
  meanA: number;
  meanB: number;
  meanPctA: number;
  meanPctB: number;
  qA: Quantiles;
  qB: Quantiles;
  qPctA: Quantiles;
  qPctB: Quantiles;
  maxRegret: number;
  maxUpside: number;
  targetHitA: number;
  targetHitB: number;
  cutoffs: CutoffHitRow[];
  guessAlphaA: number;
  guessAttemptsA: number;
  regretRateA: number;
  winRateA: number;
  tieRate: number;
  winRateB: number;
  attributionA: {
    solved: number;
    guessNet: number;
    trapLoss: number;
    sillyLoss: number;
  };
  subjAttributionA: Record<SubjectKey, SubjectSimStats>;
  subjAttributionB: Record<SubjectKey, SubjectSimStats>;
  shiftResults: ShiftBacktestSummary[];
}

export interface ShockRegimeResult {
  id: string;
  title: string;
  sub: string;
  col: string;
  meanA: number;
  meanB: number;
  pctA: number;
  pctB: number;
  hitA: number;
  hitB: number;
}

export interface OptimizerCandidate {
  id: string;
  riskPolicy: RiskPolicy;
  order: SubjectOrder;
  bailout: number;
  endgame: number;
  objectiveScore: number;
  meanMarks: number;
  meanPct: number;
  targetHit: number;
  guessAlpha: number;
  regretRate: number;
  deltaVsCurrent: number;
}

export interface OptimizerResult {
  elapsedMs: number;
  combosTested: number;
  trialsPerShift: number;
  shiftCount: number;
  objective: OptimizerObjective;
  currentBaseline: OptimizerCandidate;
  leaderboard: OptimizerCandidate[];
}

export interface RuleOptions {
  forceModernRules: boolean;
  markingMode: MarkingMode;
}

export interface WorkerProgress {
  jobId: number;
  label: string;
  done: number;
  total: number;
  pct: number;
}

export interface BacktestPayload {
  shifts: ShiftEntry[];
  trialsPerShift: number;
  targetPct: number;
  rulesOpt: RuleOptions;
  stratA: StrategyConfig;
  stratB: StrategyConfig;
}

export interface ShockPayload {
  archive: ShiftEntry[];
  targetPct: number;
  rulesOpt: RuleOptions;
  stratA: StrategyConfig;
  stratB: StrategyConfig;
}

export interface OptimizerPayload {
  shifts: ShiftEntry[];
  trialsPerShift: number;
  targetPct: number;
  rulesOpt: RuleOptions;
  baseStratA: StrategyConfig;
  objective: OptimizerObjective;
  scope: OptimizerScope;
}
