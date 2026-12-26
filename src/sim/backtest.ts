import { cloneStrategy } from '../data/archetypes';
import type {
  BacktestPayload,
  BacktestResult,
  OptimizerCandidate,
  OptimizerObjective,
  OptimizerPayload,
  OptimizerResult,
  RiskPolicy,
  ShiftBacktestSummary,
  ShockPayload,
  ShockRegimeResult,
  StrategyConfig,
  SubjectKey,
  SubjectOrder,
  SubjectSimStats,
} from '../types/sim';
import { emptySubjStats, generatePaperDeck, getEffectiveMarking, simulateExamOnDeck } from './engine';
import { mulberry32 } from './prng';
import { PCT_BINS, pctToBin } from './rank';

function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  const idx = (sorted.length - 1) * q;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function addSubjStats(acc: SubjectSimStats, cur: SubjectSimStats): void {
  acc.solvedMarks += cur.solvedMarks;
  acc.guessAlpha += cur.guessAlpha;
  acc.trapLoss += cur.trapLoss;
  acc.sillyLoss += cur.sillyLoss;
  acc.guessAttempts += cur.guessAttempts;
  acc.luckyGuesses += cur.luckyGuesses;
  acc.timedOutCount += cur.timedOutCount;
  acc.totalMarks += cur.totalMarks;
}

function avgSubjStats(acc: SubjectSimStats, n: number): SubjectSimStats {
  const denom = n || 1;
  return {
    solvedMarks: acc.solvedMarks / denom,
    guessAlpha: acc.guessAlpha / denom,
    trapLoss: acc.trapLoss / denom,
    sillyLoss: acc.sillyLoss / denom,
    guessAttempts: acc.guessAttempts / denom,
    luckyGuesses: acc.luckyGuesses / denom,
    timedOutCount: acc.timedOutCount / denom,
    totalMarks: acc.totalMarks / denom,
  };
}

export function runBacktestCore(
  payload: BacktestPayload,
  onProgress?: (done: number, total: number) => void,
): BacktestResult {
  const t0 = performance.now();
  const { shifts, trialsPerShift: trials, targetPct, rulesOpt, stratA, stratB } = payload;

  const scoresA: number[] = [];
  const scoresB: number[] = [];
  const pctsA: number[] = [];
  const pctsB: number[] = [];
  const deltas: number[] = [];
  const pctBinsA = new Array<number>(PCT_BINS).fill(0);
  const pctBinsB = new Array<number>(PCT_BINS).fill(0);

  let guessAlphaSumA = 0;
  let guessAttemptsSumA = 0;
  let regretCountA = 0;
  let solvedSumA = 0;
  let trapSumA = 0;
  let sillySumA = 0;
  let winsA = 0;
  let ties = 0;
  let winsB = 0;

  const subjAccA: Record<SubjectKey, SubjectSimStats> = {
    P: emptySubjStats(),
    C: emptySubjStats(),
    M: emptySubjStats(),
  };
  const subjAccB: Record<SubjectKey, SubjectSimStats> = {
    P: emptySubjStats(),
    C: emptySubjStats(),
    M: emptySubjStats(),
  };

  const cutoffs = [99.5, 99.0, 97.5, 95.0, 93.4];
  const hitA: Record<number, number> = Object.fromEntries(cutoffs.map((c) => [c, 0]));
  const hitB: Record<number, number> = Object.fromEntries(cutoffs.map((c) => [c, 0]));
  let targetHitA = 0;
  let targetHitB = 0;

  const shiftResults: ShiftBacktestSummary[] = [];
  const rng = mulberry32(20261218);

  for (let sIdx = 0; sIdx < shifts.length; sIdx++) {
    const shift = shifts[sIdx];
    const rules = getEffectiveMarking(shift, rulesOpt);
    let sMarksA = 0;
    let sMarksB = 0;
    let sGuessA = 0;
    let sGuessB = 0;
    let sWinsA = 0;
    let sHitA = 0;
    let sHitB = 0;

    for (let tr = 0; tr < trials; tr++) {
      const deck = generatePaperDeck(shift, rules, rng);
      const resA = simulateExamOnDeck(deck, shift, rules, stratA, false);
      const resB = simulateExamOnDeck(deck, shift, rules, stratB, false);

      scoresA.push(resA.marks);
      scoresB.push(resB.marks);
      pctsA.push(resA.pct);
      pctsB.push(resB.pct);
      pctBinsA[pctToBin(resA.pct)]++;
      pctBinsB[pctToBin(resB.pct)]++;

      const d = resA.marks - resB.marks;
      deltas.push(d);
      if (d > 0) {
        winsA++;
        sWinsA++;
      } else if (d < 0) {
        winsB++;
      } else {
        ties++;
      }

      guessAlphaSumA += resA.guessAlpha;
      guessAttemptsSumA += resA.guessAttempts;
      if (resA.guessAlpha < 0) regretCountA++;
      solvedSumA += resA.solvedMarks;
      trapSumA += resA.trapLoss;
      sillySumA += resA.sillyLoss;

      addSubjStats(subjAccA.P, resA.subjStats.P);
      addSubjStats(subjAccA.C, resA.subjStats.C);
      addSubjStats(subjAccA.M, resA.subjStats.M);
      addSubjStats(subjAccB.P, resB.subjStats.P);
      addSubjStats(subjAccB.C, resB.subjStats.C);
      addSubjStats(subjAccB.M, resB.subjStats.M);

      for (const c of cutoffs) {
        if (resA.pct >= c) hitA[c]++;
        if (resB.pct >= c) hitB[c]++;
      }
      if (resA.pct >= targetPct) {
        targetHitA++;
        sHitA++;
      }
      if (resB.pct >= targetPct) {
        targetHitB++;
        sHitB++;
      }
      sMarksA += resA.marks;
      sMarksB += resB.marks;
      sGuessA += resA.guessAlpha;
      sGuessB += resB.guessAlpha;
    }

    shiftResults.push({
      shift,
      meanA: sMarksA / trials,
      meanB: sMarksB / trials,
      delta: (sMarksA - sMarksB) / trials,
      guessAlphaA: sGuessA / trials,
      guessAlphaB: sGuessB / trials,
      winRateA: (sWinsA / trials) * 100,
      targetHitA: (sHitA / trials) * 100,
      targetHitB: (sHitB / trials) * 100,
    });

    if (onProgress && (sIdx % 3 === 0 || sIdx === shifts.length - 1)) {
      onProgress(sIdx + 1, shifts.length);
    }
  }

  const n = scoresA.length || 1;
  const mean = (arr: number[]): number => arr.reduce((a, b) => a + b, 0) / (arr.length || 1);
  const sortedA = [...scoresA].sort((a, b) => a - b);
  const sortedB = [...scoresB].sort((a, b) => a - b);
  const sortedPctA = [...pctsA].sort((a, b) => a - b);
  const sortedPctB = [...pctsB].sort((a, b) => a - b);
  const sortedDelta = [...deltas].sort((a, b) => a - b);

  return {
    elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
    shiftCount: shifts.length,
    trialsPerShift: trials,
    totalExams: scoresA.length,
    scoresA,
    scoresB,
    deltas,
    pctBinsA,
    pctBinsB,
    meanA: mean(scoresA),
    meanB: mean(scoresB),
    meanPctA: mean(pctsA),
    meanPctB: mean(pctsB),
    qA: { p05: quantile(sortedA, 0.05), p50: quantile(sortedA, 0.5), p95: quantile(sortedA, 0.95) },
    qB: { p05: quantile(sortedB, 0.05), p50: quantile(sortedB, 0.5), p95: quantile(sortedB, 0.95) },
    qPctA: {
      p05: quantile(sortedPctA, 0.05),
      p50: quantile(sortedPctA, 0.5),
      p95: quantile(sortedPctA, 0.95),
    },
    qPctB: {
      p05: quantile(sortedPctB, 0.05),
      p50: quantile(sortedPctB, 0.5),
      p95: quantile(sortedPctB, 0.95),
    },
    maxRegret: sortedDelta[0] ?? 0,
    maxUpside: sortedDelta[sortedDelta.length - 1] ?? 0,
    targetHitA: (targetHitA / n) * 100,
    targetHitB: (targetHitB / n) * 100,
    cutoffs: cutoffs.map((c) => ({ cutoff: c, pA: (hitA[c] / n) * 100, pB: (hitB[c] / n) * 100 })),
    guessAlphaA: guessAlphaSumA / n,
    guessAttemptsA: guessAttemptsSumA / n,
    regretRateA: (regretCountA / n) * 100,
    winRateA: (winsA / n) * 100,
    tieRate: (ties / n) * 100,
    winRateB: (winsB / n) * 100,
    attributionA: {
      solved: solvedSumA / n,
      guessNet: guessAlphaSumA / n,
      trapLoss: trapSumA / n,
      sillyLoss: sillySumA / n,
    },
    subjAttributionA: {
      P: avgSubjStats(subjAccA.P, n),
      C: avgSubjStats(subjAccA.C, n),
      M: avgSubjStats(subjAccA.M, n),
    },
    subjAttributionB: {
      P: avgSubjStats(subjAccB.P, n),
      C: avgSubjStats(subjAccB.C, n),
      M: avgSubjStats(subjAccB.M, n),
    },
    shiftResults,
  };
}

export function runShockStressCore(
  payload: ShockPayload,
  onProgress?: (done: number, total: number) => void,
): ShockRegimeResult[] {
  const { archive, targetPct, rulesOpt, stratA, stratB } = payload;
  const canonicalIds = [
    { id: '2024-27JanS1', title: 'Ultra-Easy Outlier', sub: '27 Jan 2024 S1 (99%ile = 236)', col: 'text-amber' },
    { id: '2025-02AprS2', title: 'High-Scoring Modern', sub: '02 Apr 2025 S2 (99%ile = 203)', col: 'text-cyan' },
    { id: '2026-24JanS1', title: 'Balanced Benchmark', sub: '24 Jan 2026 S1 (99%ile = 178)', col: 'text-emerald' },
    { id: '2025-28JanS1', title: 'Brutal Low-Cutoff', sub: '28 Jan 2025 S1 (99%ile = 148)', col: 'text-crimson' },
  ];

  const trials = 200;
  const rng = mulberry32(991122);
  const results: ShockRegimeResult[] = [];

  for (let i = 0; i < canonicalIds.length; i++) {
    const c = canonicalIds[i];
    const shift = archive.find((s) => s.id === c.id) || archive[0];
    const rules = getEffectiveMarking(shift, rulesOpt);
    let mA = 0;
    let mB = 0;
    let pA = 0;
    let pB = 0;
    let hitA = 0;
    let hitB = 0;
    for (let tr = 0; tr < trials; tr++) {
      const deck = generatePaperDeck(shift, rules, rng);
      const rA = simulateExamOnDeck(deck, shift, rules, stratA, false);
      const rB = simulateExamOnDeck(deck, shift, rules, stratB, false);
      mA += rA.marks;
      mB += rB.marks;
      pA += rA.pct;
      pB += rB.pct;
      if (rA.pct >= targetPct) hitA++;
      if (rB.pct >= targetPct) hitB++;
    }
    results.push({
      ...c,
      meanA: mA / trials,
      meanB: mB / trials,
      pctA: pA / trials,
      pctB: pB / trials,
      hitA: (hitA / trials) * 100,
      hitB: (hitB / trials) * 100,
    });
    if (onProgress) onProgress(i + 1, canonicalIds.length);
  }
  return results;
}

function scoreObjective(
  objective: OptimizerObjective,
  meanMarks: number,
  meanPct: number,
  targetHit: number,
  regretRate: number,
): number {
  if (objective === 'targetHit') return targetHit;
  if (objective === 'meanPct') return meanPct;
  if (objective === 'meanMarks') return meanMarks;
  return meanMarks - 0.25 * regretRate;
}

export function runOptimizerCore(
  payload: OptimizerPayload,
  onProgress?: (done: number, total: number) => void,
): OptimizerResult {
  const t0 = performance.now();
  const { shifts, trialsPerShift, targetPct, rulesOpt, baseStratA, objective, scope } = payload;

  // Pre-generate paired paper decks once so every candidate faces identical exams & RNG rolls
  const rng = mulberry32(20261218);
  const prebuilt = shifts.map((shift) => {
    const rules = getEffectiveMarking(shift, rulesOpt);
    const decks = Array.from({ length: trialsPerShift }, () => generatePaperDeck(shift, rules, rng));
    return { shift, rules, decks };
  });
  const totalExams = shifts.length * trialsPerShift || 1;

  const evaluateStrat = (
    id: string,
    cfg: StrategyConfig,
    baselineScore: number,
  ): OptimizerCandidate => {
    let marksSum = 0;
    let pctSum = 0;
    let hitCount = 0;
    let guessSum = 0;
    let regretCount = 0;

    for (let s = 0; s < prebuilt.length; s++) {
      const { shift, rules, decks } = prebuilt[s];
      for (let tr = 0; tr < decks.length; tr++) {
        const res = simulateExamOnDeck(decks[tr], shift, rules, cfg, false);
        marksSum += res.marks;
        pctSum += res.pct;
        if (res.pct >= targetPct) hitCount++;
        guessSum += res.guessAlpha;
        if (res.guessAlpha < 0) regretCount++;
      }
    }

    const meanMarks = marksSum / totalExams;
    const meanPct = pctSum / totalExams;
    const targetHit = (hitCount / totalExams) * 100;
    const guessAlpha = guessSum / totalExams;
    const regretRate = (regretCount / totalExams) * 100;
    const objectiveScore = scoreObjective(objective, meanMarks, meanPct, targetHit, regretRate);

    return {
      id,
      riskPolicy: cfg.riskPolicy,
      order: cfg.order,
      bailout: cfg.bailout,
      endgame: cfg.endgame,
      objectiveScore,
      meanMarks,
      meanPct,
      targetHit,
      guessAlpha,
      regretRate,
      deltaVsCurrent: objectiveScore - baselineScore,
    };
  };

  const baseline = evaluateStrat('current', baseStratA, 0);
  baseline.deltaVsCurrent = 0;

  const policies: RiskPolicy[] = ['conservative', 'smart2', 'elim1', 'dynamic', 'yolo'];
  const orders: SubjectOrder[] =
    scope === 'quick' ? ['C,P,M', 'P,C,M', 'M,P,C'] : ['C,P,M', 'P,C,M', 'P,M,C', 'M,P,C', 'C,M,P'];
  const bailouts = scope === 'quick' ? [2.0, 3.0, 4.5] : [2.0, 2.5, 3.0, 4.0];
  const endgames = scope === 'quick' ? [14, 22] : [12, 18, 24];

  const combos: Array<{
    riskPolicy: RiskPolicy;
    order: SubjectOrder;
    bailout: number;
    endgame: number;
  }> = [];
  for (const riskPolicy of policies) {
    for (const order of orders) {
      for (const bailout of bailouts) {
        for (const endgame of endgames) {
          combos.push({ riskPolicy, order, bailout, endgame });
        }
      }
    }
  }

  const allResults: OptimizerCandidate[] = [];
  for (let i = 0; i < combos.length; i++) {
    const combo = combos[i];
    const candidateStrat = cloneStrategy(baseStratA);
    candidateStrat.riskPolicy = combo.riskPolicy;
    candidateStrat.order = combo.order;
    candidateStrat.bailout = combo.bailout;
    candidateStrat.endgame = combo.endgame;

    const id = `${combo.riskPolicy}|${combo.order}|${combo.bailout}|${combo.endgame}`;
    allResults.push(evaluateStrat(id, candidateStrat, baseline.objectiveScore));

    if (onProgress && (i % 4 === 0 || i === combos.length - 1)) {
      onProgress(i + 1, combos.length);
    }
  }

  allResults.sort((a, b) => {
    if (b.objectiveScore !== a.objectiveScore) return b.objectiveScore - a.objectiveScore;
    if (b.meanPct !== a.meanPct) return b.meanPct - a.meanPct;
    return b.meanMarks - a.meanMarks;
  });

  return {
    elapsedMs: Math.max(1, Math.round(performance.now() - t0)),
    combosTested: combos.length,
    trialsPerShift,
    shiftCount: shifts.length,
    objective,
    currentBaseline: baseline,
    leaderboard: allResults.slice(0, 12),
  };
}
