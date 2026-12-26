import { marksToPercentile } from '../data/shifts';
import type {
  EffectiveRules,
  EquityPoint,
  LedgerEntry,
  QuestionCard,
  RuleOptions,
  ShiftEntry,
  SimResult,
  StrategyConfig,
  SubjectConfig,
  SubjectKey,
  SubjectSimStats,
} from '../types/sim';

export function getEffectiveMarking(shift: ShiftEntry | undefined, opts: RuleOptions): EffectiveRules {
  let mcqPos = shift ? shift.mcqPos : 4;
  let mcqNeg = shift ? shift.mcqNeg : 1;
  let numPos = shift ? shift.numPos : 4;
  let numNeg = shift ? shift.numNeg : 1;
  let mcqPerSubj = shift ? shift.mcqPerSubj : 20;
  let numOffered = shift ? shift.numOffered : 5;
  let numAttempt = shift ? shift.numAttempt : 5;
  let maxMarks = shift ? shift.maxMarks : 300;

  if (opts.forceModernRules) {
    mcqPerSubj = 20;
    numOffered = 5;
    numAttempt = 5;
    mcqPos = 4;
    mcqNeg = 1;
    numPos = 4;
    numNeg = 1;
    maxMarks = 300;
  }
  if (opts.markingMode === '4_-1') {
    mcqPos = 4;
    mcqNeg = 1;
    numPos = 4;
    numNeg = 1;
  } else if (opts.markingMode === '4_-2') {
    mcqPos = 4;
    mcqNeg = 2;
    numPos = 4;
    numNeg = 2;
  } else if (opts.markingMode === '4_0') {
    mcqPos = 4;
    mcqNeg = 0;
    numPos = 4;
    numNeg = 0;
  }
  return { mcqPos, mcqNeg, numPos, numNeg, mcqPerSubj, numOffered, numAttempt, maxMarks };
}

export function getEffectiveTrapRate(
  subjKey: SubjectKey,
  subjCfg: SubjectConfig,
  diffMultiplier = 1.0,
): number {
  let baseTrap = subjCfg.trap / 100;
  if (subjCfg.trait) {
    if (subjKey === 'P') baseTrap *= 0.88;
    if (subjKey === 'C') baseTrap *= 0.9;
    if (subjKey === 'M') baseTrap *= 0.92;
  }
  return Math.min(0.8, Math.max(0.0, baseTrap * diffMultiplier));
}

export function calcMcqGuessEV(kElim: number, falseElimProb: number, pos = 4, neg = 1): number {
  const remaining = 4 - kElim;
  const f = Math.min(1, Math.max(0, falseElimProb));
  const evIfSurvives = pos / remaining - ((remaining - 1) / remaining) * neg;
  return (1 - f) * evIfSurvives - f * neg;
}

export function calcBreakEvenTrap(kElim: number, pos = 4, neg = 1): number {
  const remaining = 4 - kElim;
  const evIfSurvives = pos / remaining - ((remaining - 1) / remaining) * neg;
  if (evIfSurvives <= 0) return 0;
  return evIfSurvives / (evIfSurvives + neg);
}

export function generatePaperDeck(
  shift: ShiftEntry,
  rules: EffectiveRules,
  rng: () => number,
): QuestionCard[] {
  const questions: QuestionCard[] = [];
  const subjects: SubjectKey[] = ['P', 'C', 'M'];
  let qNum = 1;
  for (const subj of subjects) {
    const sDiff = subj === 'P' ? shift.diffP : subj === 'C' ? shift.diffC : shift.diffM;
    const pTough = Math.min(0.6, Math.max(0.1, sDiff - 0.18));
    const pEasy = Math.min(0.55, Math.max(0.12, 0.72 - sDiff));
    const totalQ = rules.mcqPerSubj + rules.numOffered;
    for (let i = 0; i < totalQ; i++) {
      const isMcq = i < rules.mcqPerSubj;
      const r = rng();
      const diff: 'E' | 'M' | 'T' = r < pEasy ? 'E' : r < pEasy + (1 - pEasy - pTough) ? 'M' : 'T';
      questions.push({
        qNum: qNum++,
        subj,
        type: isMcq ? 'MCQ' : 'NUM',
        diff,
        diffMult: diff === 'E' ? 0.55 : diff === 'M' ? 1.0 : 1.55,
        uSolve: rng(),
        uSilly: rng(),
        uElim: rng(),
        uTrap: rng(),
        uGuess: rng(),
        uTimeVar: 0.72 + rng() * 0.56,
        uCherry: rng(),
      });
    }
  }
  return questions;
}

export function emptySubjStats(): SubjectSimStats {
  return {
    solvedMarks: 0,
    guessAlpha: 0,
    trapLoss: 0,
    sillyLoss: 0,
    guessAttempts: 0,
    luckyGuesses: 0,
    timedOutCount: 0,
    totalMarks: 0,
  };
}

export function simulateExamOnDeck(
  deck: QuestionCard[],
  shift: ShiftEntry,
  rules: EffectiveRules,
  strat: StrategyConfig,
  recordLedger = false,
): SimResult {
  const order = strat.order.split(',') as SubjectKey[];
  const endgameStart = 180 - strat.endgame;
  let clock = 0;

  let totalMarks = 0;
  let solvedMarks = 0;
  let guessAlpha = 0;
  let trapLoss = 0;
  let sillyLoss = 0;
  let timedOutCount = 0;
  let guessAttempts = 0;
  let luckyGuesses = 0;

  const subjStats: Record<SubjectKey, SubjectSimStats> = {
    P: emptySubjStats(),
    C: emptySubjStats(),
    M: emptySubjStats(),
  };

  const ledger: LedgerEntry[] | null = recordLedger ? [] : null;
  const equityCurve: EquityPoint[] | null = recordLedger ? [{ t: 0, score: 0 }] : null;

  const activeSet = new Set<number>();
  for (const subj of order) {
    deck
      .filter((q) => q.subj === subj && q.type === 'MCQ')
      .forEach((q) => activeSet.add(q.qNum));
    const nums = deck.filter((q) => q.subj === subj && q.type === 'NUM');
    if (rules.numAttempt > 0 && nums.length > 0) {
      if (rules.numOffered <= rules.numAttempt) {
        nums.forEach((q) => activeSet.add(q.qNum));
      } else {
        const cherrySkill = strat.cherryPick / 100;
        nums
          .map((q) => ({
            q,
            rank:
              cherrySkill * (q.diff === 'E' ? 1.0 : q.diff === 'M' ? 0.55 : 0.15) +
              (1 - cherrySkill) * q.uCherry,
          }))
          .sort((a, b) => b.rank - a.rank)
          .slice(0, rules.numAttempt)
          .forEach((x) => activeSet.add(x.q.qNum));
      }
    }
  }

  function getSolveProb(q: QuestionCard, sCfg: SubjectConfig): number {
    const m = sCfg.mastery / 100;
    if (q.diff === 'E') return Math.min(0.96, m * 1.28 + 0.1);
    if (q.diff === 'M') return Math.min(0.88, m * 0.92);
    return Math.min(0.72, m * 0.48);
  }

  function getElimCount(q: QuestionCard, sCfg: SubjectConfig): number {
    let p2 = sCfg.elim2 / 100;
    let p1 = sCfg.elim1 / 100;
    if (sCfg.trait) {
      if (q.subj === 'C') {
        p2 = Math.min(0.92, p2 + 0.08);
        p1 = Math.min(0.95, p1 + 0.08);
      }
      if (q.subj === 'P') {
        p2 = Math.min(0.9, p2 + 0.05);
        p1 = Math.min(0.95, p1 + 0.07);
      }
      if (q.subj === 'M') {
        p2 = Math.min(0.85, p2 + 0.03);
        p1 = Math.min(0.9, p1 + 0.04);
      }
    }
    const diffAdj = q.diff === 'E' ? 1.15 : q.diff === 'M' ? 1.0 : 0.78;
    p2 = Math.min(0.9, p2 * diffAdj);
    p1 = Math.min(0.95, p1 * diffAdj);
    if (q.uElim < p2) return 2;
    if (q.uElim < p2 + p1 * (1 - p2)) return 1;
    return 0;
  }

  const round2Queue: Array<{ q: QuestionCard; estTime: number }> = [];
  const endgameMcqQueue: Array<{ q: QuestionCard; elim: number; deferred: boolean }> = [];

  function pushLedger(
    q: QuestionCard,
    phase: LedgerEntry['phase'],
    outcome: LedgerEntry['outcome'],
    elim: number,
    timeSpent: number,
    delta: number,
  ): void {
    if (!recordLedger || !ledger || !equityCurve) return;
    ledger.push({
      qNum: q.qNum,
      subj: q.subj,
      type: q.type,
      diff: q.diff,
      clock: Math.min(180, clock),
      phase,
      outcome,
      elim,
      timeSpent,
      delta,
    });
    equityCurve.push({ t: Math.min(180, clock), score: totalMarks });
  }

  for (const subj of order) {
    const sCfg = strat.subjects[subj];
    const qs = deck.filter((q) => q.subj === subj && activeSet.has(q.qNum));
    for (const q of qs) {
      if (clock >= endgameStart) {
        if (q.type === 'MCQ') {
          endgameMcqQueue.push({ q, elim: getElimCount(q, sCfg), deferred: true });
        } else {
          timedOutCount++;
          subjStats[q.subj].timedOutCount++;
          pushLedger(q, 'TIMEOUT', 'TIMED_OUT', 0, 0, 0);
        }
        continue;
      }
      const canSolve = q.uSolve < getSolveProb(q, sCfg);
      const fatigueMult = clock > 145 ? 1 + strat.fatigue / 100 : 1.0;

      if (canSolve) {
        const estTime =
          sCfg.speed * (q.diff === 'E' ? 0.68 : q.diff === 'M' ? 1.05 : 1.55) * q.uTimeVar;
        if (q.diff === 'T' && estTime > strat.bailout * 0.95 && strat.bailout <= 3.5) {
          clock += 0.35;
          round2Queue.push({ q, estTime });
          continue;
        }
        if (clock + estTime > 180) {
          timedOutCount++;
          subjStats[q.subj].timedOutCount++;
          pushLedger(q, 'TIMEOUT', 'TIMED_OUT', 0, 0, 0);
          continue;
        }
        clock += estTime;
        const sillyProb = Math.min(
          0.45,
          (sCfg.silly / 100) * fatigueMult * (q.type === 'NUM' ? 1.15 : 1.0),
        );
        const pos = q.type === 'MCQ' ? rules.mcqPos : rules.numPos;
        const neg = q.type === 'MCQ' ? rules.mcqNeg : rules.numNeg;
        if (q.uSilly < sillyProb) {
          totalMarks -= neg;
          sillyLoss += neg;
          subjStats[q.subj].sillyLoss += neg;
          subjStats[q.subj].totalMarks -= neg;
          pushLedger(q, 'ROUND 1', 'SILLY_ERR', 0, estTime, -neg);
        } else {
          totalMarks += pos;
          solvedMarks += pos;
          subjStats[q.subj].solvedMarks += pos;
          subjStats[q.subj].totalMarks += pos;
          pushLedger(q, 'ROUND 1', 'SOLVED', 0, estTime, pos);
        }
      } else {
        const stuckChance = q.diff === 'T' ? 0.32 : q.diff === 'M' ? 0.22 : 0.1;
        const scanTime =
          q.uCherry < stuckChance
            ? Math.min(strat.bailout, 180 - clock)
            : Math.min(0.55, 180 - clock);
        clock += scanTime;
        if (q.type === 'MCQ') {
          endgameMcqQueue.push({ q, elim: getElimCount(q, sCfg), deferred: false });
        } else {
          if (rules.numNeg === 0 && clock < 179.5 && q.uGuess < 0.04) {
            totalMarks += rules.numPos;
            guessAlpha += rules.numPos;
            subjStats[q.subj].guessAlpha += rules.numPos;
            subjStats[q.subj].totalMarks += rules.numPos;
            subjStats[q.subj].luckyGuesses++;
            pushLedger(q, 'ROUND 1', 'LUCKY_GUESS', 0, scanTime, rules.numPos);
          } else {
            pushLedger(q, 'ROUND 1', 'SKIPPED', 0, scanTime, 0);
          }
        }
      }
    }
  }

  for (const { q, estTime } of round2Queue) {
    const sCfg = strat.subjects[q.subj];
    if (clock + estTime > 180 - Math.min(8, strat.endgame * 0.5)) {
      if (q.type === 'MCQ') {
        endgameMcqQueue.push({ q, elim: Math.max(1, getElimCount(q, sCfg)), deferred: true });
      } else {
        timedOutCount++;
        subjStats[q.subj].timedOutCount++;
        pushLedger(q, 'TIMEOUT', 'TIMED_OUT', 0, 0, 0);
      }
      continue;
    }
    clock += estTime;
    const fatigueMult = clock > 145 ? 1 + strat.fatigue / 100 : 1.0;
    const sillyProb = Math.min(0.48, (sCfg.silly / 100) * fatigueMult);
    const pos = q.type === 'MCQ' ? rules.mcqPos : rules.numPos;
    const neg = q.type === 'MCQ' ? rules.mcqNeg : rules.numNeg;
    if (q.uSilly < sillyProb) {
      totalMarks -= neg;
      sillyLoss += neg;
      subjStats[q.subj].sillyLoss += neg;
      subjStats[q.subj].totalMarks -= neg;
      pushLedger(q, 'ROUND 2', 'SILLY_ERR', 0, estTime, -neg);
    } else {
      totalMarks += pos;
      solvedMarks += pos;
      subjStats[q.subj].solvedMarks += pos;
      subjStats[q.subj].totalMarks += pos;
      pushLedger(q, 'ROUND 2', 'SOLVED', 0, estTime, pos);
    }
  }

  endgameMcqQueue.sort((a, b) => b.elim - a.elim);
  for (const item of endgameMcqQueue) {
    const { q, elim } = item;
    const sCfg = strat.subjects[q.subj];
    const fatigueMult = clock > 145 ? 1 + strat.fatigue / 100 : 1.0;
    const effTrap = getEffectiveTrapRate(q.subj, sCfg, q.diffMult * fatigueMult);

    let shouldGuess = false;
    if (strat.riskPolicy === 'smart2') shouldGuess = elim >= 2;
    else if (strat.riskPolicy === 'elim1') shouldGuess = elim >= 1;
    else if (strat.riskPolicy === 'dynamic') {
      shouldGuess = elim >= 1 && calcMcqGuessEV(elim, effTrap, rules.mcqPos, rules.mcqNeg) > 0.08;
    } else if (strat.riskPolicy === 'yolo') shouldGuess = true;

    if (!shouldGuess) {
      pushLedger(q, 'ENDGAME', 'SKIPPED', elim, 0, 0);
      continue;
    }
    const guessTime = item.deferred ? 0.65 : 0.35;
    if (clock + guessTime > 180) {
      timedOutCount++;
      subjStats[q.subj].timedOutCount++;
      pushLedger(q, 'TIMEOUT', 'TIMED_OUT', elim, 0, 0);
      continue;
    }
    clock += guessTime;
    guessAttempts++;
    subjStats[q.subj].guessAttempts++;

    if (elim >= 1 && q.uTrap < effTrap) {
      totalMarks -= rules.mcqNeg;
      guessAlpha -= rules.mcqNeg;
      trapLoss += rules.mcqNeg;
      subjStats[q.subj].guessAlpha -= rules.mcqNeg;
      subjStats[q.subj].trapLoss += rules.mcqNeg;
      subjStats[q.subj].totalMarks -= rules.mcqNeg;
      pushLedger(q, 'ENDGAME', 'TRAP_KILLED', elim, guessTime, -rules.mcqNeg);
    } else if (q.uGuess < 1 / (4 - elim)) {
      totalMarks += rules.mcqPos;
      guessAlpha += rules.mcqPos;
      luckyGuesses++;
      subjStats[q.subj].guessAlpha += rules.mcqPos;
      subjStats[q.subj].luckyGuesses++;
      subjStats[q.subj].totalMarks += rules.mcqPos;
      pushLedger(q, 'ENDGAME', 'LUCKY_GUESS', elim, guessTime, rules.mcqPos);
    } else {
      totalMarks -= rules.mcqNeg;
      guessAlpha -= rules.mcqNeg;
      subjStats[q.subj].guessAlpha -= rules.mcqNeg;
      subjStats[q.subj].totalMarks -= rules.mcqNeg;
      pushLedger(q, 'ENDGAME', 'WRONG_GUESS', elim, guessTime, -rules.mcqNeg);
    }
  }

  return {
    marks: totalMarks,
    pct: marksToPercentile(totalMarks, shift, rules.maxMarks),
    solvedMarks,
    guessAlpha,
    trapLoss,
    sillyLoss,
    timedOutCount,
    guessAttempts,
    luckyGuesses,
    subjStats,
    ledger,
    equityCurve,
  };
}
