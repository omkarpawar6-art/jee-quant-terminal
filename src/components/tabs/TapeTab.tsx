import React, { useMemo } from 'react';
import { generatePaperDeck, getEffectiveMarking, simulateExamOnDeck } from '../../sim/engine';
import { mulberry32 } from '../../sim/prng';
import type { OutcomeType, RuleOptions, ShiftEntry, StrategyConfig } from '../../types/sim';
import { CanvasChart, type ChartConfig } from '../CanvasChart';
import { RefreshIcon } from '../Icons';

interface TapeTabProps {
  shifts: ShiftEntry[];
  tapeShiftId: string;
  tapeSeed: number;
  tapeFilter: 'ALL' | OutcomeType;
  rulesOpt: RuleOptions;
  stratA: StrategyConfig;
  stratB: StrategyConfig;
  onShiftChange: (id: string) => void;
  onNewSeed: () => void;
  onFilterChange: (f: 'ALL' | OutcomeType) => void;
}

const FILTER_OPTIONS: Array<{ key: 'ALL' | OutcomeType; label: string }> = [
  { key: 'ALL', label: 'ALL' },
  { key: 'SOLVED', label: 'SOLVED' },
  { key: 'LUCKY_GUESS', label: 'LUCKY GUESS' },
  { key: 'TRAP_KILLED', label: 'TRAP KILLED' },
  { key: 'WRONG_GUESS', label: 'WRONG GUESS' },
  { key: 'SILLY_ERR', label: 'SILLY ERR' },
  { key: 'TIMED_OUT', label: 'TIMED OUT' },
];

const PILL_MAP: Record<OutcomeType, string> = {
  SOLVED: 'pill-emerald',
  LUCKY_GUESS: 'pill-cyan',
  TRAP_KILLED: 'pill-crimson',
  WRONG_GUESS: 'pill-crimson',
  SILLY_ERR: 'pill-amber',
  SKIPPED: 'pill-muted',
  TIMED_OUT: 'pill-muted',
};

export const TapeTab: React.FC<TapeTabProps> = ({
  shifts,
  tapeShiftId,
  tapeSeed,
  tapeFilter,
  rulesOpt,
  stratA,
  stratB,
  onShiftChange,
  onNewSeed,
  onFilterChange,
}) => {
  const tape = useMemo(() => {
    const shift = shifts.find((s) => s.id === tapeShiftId) || shifts[0];
    if (!shift) return null;
    const rules = getEffectiveMarking(shift, rulesOpt);
    const rng = mulberry32(tapeSeed);
    const deck = generatePaperDeck(shift, rules, rng);
    const resA = simulateExamOnDeck(deck, shift, rules, stratA, true);
    const resB = simulateExamOnDeck(deck, shift, rules, stratB, true);
    return { shift, resA, resB };
  }, [shifts, tapeShiftId, tapeSeed, rulesOpt, stratA, stratB]);

  const equityConfig = useMemo<ChartConfig | null>(() => {
    if (!tape) return null;
    const curveA = tape.resA.equityCurve ?? [];
    const curveB = tape.resB.equityCurve ?? [];
    const timeLabels: string[] = [];
    const eqA: number[] = [];
    const eqB: number[] = [];
    for (let t = 0; t <= 180; t += 5) {
      timeLabels.push(`${t}m`);
      let sA = 0;
      let sB = 0;
      for (const pt of curveA) {
        if (pt.t <= t) sA = pt.score;
        else break;
      }
      for (const pt of curveB) {
        if (pt.t <= t) sB = pt.score;
        else break;
      }
      eqA.push(sA);
      eqB.push(sB);
    }
    return {
      type: 'line',
      labels: timeLabels,
      yFormat: (v) => `${v.toFixed(0)} mks`,
      datasets: [
        { label: 'Strategy A', data: eqA, color: '#10B981', width: 2.2, fill: true, fillColor: 'rgba(16,185,129,0.12)' },
        { label: 'Strategy B', data: eqB, color: '#38BDF8', width: 2.0, dash: [4, 4] },
      ],
    };
  }, [tape]);

  if (!tape || !equityConfig) {
    return <div className="panel-card text-xs text-slate-400">Select at least one shift to view exam tape.</div>;
  }

  const allLedger = tape.resA.ledger ?? [];
  const rows = allLedger.filter((x) => tapeFilter === 'ALL' || x.outcome === tapeFilter);

  return (
    <div className="space-y-3-5 tab-fade">
      <div className="panel-card">
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 12 }}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
              Single-Shift Exam Tape:
            </h3>
            <select
              className="field-select font-num text-cyan"
              style={{ width: 'auto', maxWidth: 260, padding: '4px 8px' }}
              value={tape.shift.id}
              onChange={(e) => onShiftChange(e.target.value)}
            >
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} (99%ile={s.m99})
                </option>
              ))}
            </select>
            <button type="button" className="btn font-num text-emerald" onClick={onNewSeed}>
              <RefreshIcon />
              <span>New Seed</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-num">
            <span className="text-emerald font-bold">
              A: {tape.resA.marks} ({tape.resA.pct.toFixed(2)}%ile)
            </span>
            <span className="text-cyan font-bold">
              B: {tape.resB.marks} ({tape.resB.pct.toFixed(2)}%ile)
            </span>
            <span className="text-slate-400">Seed #{tapeSeed}</span>
          </div>
        </div>

        <div style={{ marginBottom: 12 }}>
          <CanvasChart config={equityConfig} heightClass="h-240" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 8 }}>
          <div className="flex flex-wrap items-center gap-1-5">
            {FILTER_OPTIONS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`btn btn-xs font-num ${tapeFilter === f.key ? 'pill-emerald' : ''}`}
                onClick={() => onFilterChange(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="text-11 text-slate-400 font-num">
            Showing {rows.length} of {allLedger.length} questions
          </div>
        </div>

        <div className="tape-scroll">
          <table>
            <thead>
              <tr>
                <th>Q#</th>
                <th>Subj</th>
                <th>Type</th>
                <th>Diff</th>
                <th>Clock</th>
                <th>Phase</th>
                <th>Elim</th>
                <th>Outcome (Strat A)</th>
                <th className="text-right">Time</th>
                <th className="text-right">Delta</th>
              </tr>
            </thead>
            <tbody className="font-num">
              {rows.map((r) => (
                <tr key={r.qNum}>
                  <td className="text-slate-400">Q{r.qNum}</td>
                  <td
                    className={`font-bold ${
                      r.subj === 'P' ? 'text-cyan' : r.subj === 'C' ? 'text-emerald' : 'text-amber'
                    }`}
                  >
                    {r.subj}
                  </td>
                  <td className="text-slate-300">{r.type}</td>
                  <td className={r.diff === 'T' ? 'text-crimson' : r.diff === 'M' ? 'text-amber' : 'text-emerald'}>
                    {r.diff}
                  </td>
                  <td className="text-slate-300">{r.clock.toFixed(1)}m</td>
                  <td className="text-10 text-slate-400">{r.phase}</td>
                  <td className="text-slate-300">{r.elim > 0 ? `${r.elim} opt` : '—'}</td>
                  <td>
                    <span className={`pill ${PILL_MAP[r.outcome] || 'pill-muted'}`}>
                      {r.outcome.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="text-right text-slate-400">{r.timeSpent.toFixed(1)}m</td>
                  <td
                    className={`text-right font-bold ${
                      r.delta > 0 ? 'text-emerald' : r.delta < 0 ? 'text-crimson' : 'text-slate-500'
                    }`}
                  >
                    {r.delta > 0 ? `+${r.delta}` : r.delta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
