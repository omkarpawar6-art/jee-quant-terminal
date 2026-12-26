import React, { useMemo, useState } from 'react';
import { SUBJ_TRAITS } from '../../data/archetypes';
import type { BacktestResult, Bucket, ShiftBacktestSummary, SubjectKey } from '../../types/sim';
import { CanvasChart, type ChartConfig } from '../CanvasChart';

type HeatMetric = 'alpha' | 'guessAlpha' | 'winRate' | 'targetDelta';

interface CellSummary {
  year: number;
  bucket: Bucket;
  shifts: ShiftBacktestSummary[];
  meanA: number;
  meanB: number;
  alpha: number;
  guessAlphaA: number;
  winRateA: number;
  targetDelta: number;
}

interface HeatmapTabProps {
  lastRun: BacktestResult | null;
}

const BUCKETS: Bucket[] = ['BRUTAL', 'MODERATE', 'EASY'];

function getCellColor(metric: HeatMetric, val: number): string {
  if (metric === 'alpha' || metric === 'guessAlpha') {
    const norm = Math.max(-1, Math.min(1, val / 10));
    if (norm >= 0) return `rgba(16, 185, 129, ${0.14 + norm * 0.56})`;
    return `rgba(244, 63, 94, ${0.14 + Math.abs(norm) * 0.56})`;
  }
  if (metric === 'winRate') {
    const norm = Math.max(-1, Math.min(1, (val - 50) / 35));
    if (norm >= 0) return `rgba(16, 185, 129, ${0.14 + norm * 0.54})`;
    return `rgba(244, 63, 94, ${0.14 + Math.abs(norm) * 0.54})`;
  }
  const norm = Math.max(-1, Math.min(1, val / 12));
  if (norm >= 0) return `rgba(56, 189, 248, ${0.14 + norm * 0.55})`;
  return `rgba(244, 63, 94, ${0.14 + Math.abs(norm) * 0.55})`;
}

function formatMetric(metric: HeatMetric, val: number): string {
  if (metric === 'winRate') return `${val.toFixed(1)}%`;
  if (metric === 'targetDelta') return `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`;
  return `${val >= 0 ? '+' : ''}${val.toFixed(1)}`;
}

export const HeatmapTab: React.FC<HeatmapTabProps> = ({ lastRun }) => {
  const [metric, setMetric] = useState<HeatMetric>('alpha');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const { years, cellMap } = useMemo(() => {
    const map = new Map<string, CellSummary>();
    const yrSet = new Set<number>();
    if (!lastRun) return { years: [] as number[], cellMap: map };

    const groups = new Map<string, ShiftBacktestSummary[]>();
    lastRun.shiftResults.forEach((sr) => {
      yrSet.add(sr.shift.year);
      const k = `${sr.shift.year}-${sr.shift.bucket}`;
      const arr = groups.get(k);
      if (arr) arr.push(sr);
      else groups.set(k, [sr]);
    });

    groups.forEach((list, k) => {
      const n = list.length || 1;
      const first = list[0];
      map.set(k, {
        year: first.shift.year,
        bucket: first.shift.bucket,
        shifts: list,
        meanA: list.reduce((a, b) => a + b.meanA, 0) / n,
        meanB: list.reduce((a, b) => a + b.meanB, 0) / n,
        alpha: list.reduce((a, b) => a + b.delta, 0) / n,
        guessAlphaA: list.reduce((a, b) => a + b.guessAlphaA, 0) / n,
        winRateA: list.reduce((a, b) => a + b.winRateA, 0) / n,
        targetDelta: list.reduce((a, b) => a + (b.targetHitA - b.targetHitB), 0) / n,
      });
    });

    return { years: Array.from(yrSet).sort((a, b) => b - a), cellMap: map };
  }, [lastRun]);

  const subjChartConfig = useMemo<ChartConfig | null>(() => {
    if (!lastRun) return null;
    const keys: SubjectKey[] = ['P', 'C', 'M'];
    return {
      type: 'groupedBar',
      labels: ['Physics', 'Chemistry', 'Mathematics'],
      yFormat: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`,
      datasets: [
        {
          label: 'Solved Marks (A)',
          data: keys.map((k) => lastRun.subjAttributionA[k].solvedMarks),
          color: 'rgba(16,185,129,0.82)',
        },
        {
          label: 'Guess Net (A)',
          data: keys.map((k) => lastRun.subjAttributionA[k].guessAlpha),
          color: 'rgba(56,189,248,0.82)',
        },
        {
          label: 'Trap Loss (A)',
          data: keys.map((k) => -lastRun.subjAttributionA[k].trapLoss),
          color: 'rgba(244,63,94,0.80)',
        },
        {
          label: 'Silly Loss (A)',
          data: keys.map((k) => -lastRun.subjAttributionA[k].sillyLoss),
          color: 'rgba(245,158,11,0.80)',
        },
      ],
    };
  }, [lastRun]);

  if (!lastRun || !subjChartConfig) {
    return <div className="panel-card text-xs text-slate-400">Run a backtest to populate the heatmap.</div>;
  }

  const getVal = (cell: CellSummary): number => {
    if (metric === 'guessAlpha') return cell.guessAlphaA;
    if (metric === 'winRate') return cell.winRateA;
    if (metric === 'targetDelta') return cell.targetDelta;
    return cell.alpha;
  };

  const selectedCell = selectedKey ? cellMap.get(selectedKey) ?? null : null;

  return (
    <div className="space-y-3-5 tab-fade">
      <div className="panel-card">
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
              Era × Difficulty Heatmap (Where Strategy A Wins vs. Loses)
            </h3>
            <div className="text-11 text-slate-400">
              Click any populated cell to inspect individual shifts inside that year and difficulty bucket
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1-5">
            {(
              [
                ['alpha', 'Alpha (A−B)'],
                ['guessAlpha', 'Guess Alpha (A)'],
                ['winRate', 'Win Rate (A)'],
                ['targetDelta', 'Target Hit Δ'],
              ] as Array<[HeatMetric, string]>
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`btn btn-xs font-num ${metric === k ? 'pill-emerald' : ''}`}
                onClick={() => setMetric(k)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="heatmap-grid">
            <thead>
              <tr>
                <th style={{ width: 90 }}>Year</th>
                {BUCKETS.map((b) => (
                  <th key={b} style={{ textAlign: 'center' }}>
                    {b === 'BRUTAL' ? 'Brutal (Low 99%ile)' : b === 'EASY' ? 'Easy (High 99%ile)' : 'Moderate'}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map((yr) => (
                <tr key={yr}>
                  <td className="font-num font-bold text-slate-200">{yr}</td>
                  {BUCKETS.map((bucket) => {
                    const key = `${yr}-${bucket}`;
                    const cell = cellMap.get(key);
                    if (!cell) {
                      return (
                        <td key={bucket}>
                          <div className="heatmap-cell empty font-num text-10">—</div>
                        </td>
                      );
                    }
                    const val = getVal(cell);
                    return (
                      <td key={bucket}>
                        <div
                          role="button"
                          tabIndex={0}
                          className={`heatmap-cell ${selectedKey === key ? 'selected' : ''}`}
                          style={{ background: getCellColor(metric, val) }}
                          onClick={() => setSelectedKey(selectedKey === key ? null : key)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') setSelectedKey(selectedKey === key ? null : key);
                          }}
                        >
                          <div className="font-num font-bold text-sm text-white">{formatMetric(metric, val)}</div>
                          <div className="font-num text-10 text-slate-200">
                            {cell.shifts.length} shift{cell.shifts.length === 1 ? '' : 's'} · A {cell.meanA.toFixed(0)}
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedCell && (
          <div className="sub-box" style={{ marginTop: 12 }}>
            <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 8 }}>
              <div className="text-xs font-bold text-white font-num">
                {selectedCell.year} · {selectedCell.bucket} ({selectedCell.shifts.length} shift
                {selectedCell.shifts.length === 1 ? '' : 's'})
              </div>
              <div className="flex flex-wrap items-center gap-3 text-11 font-num">
                <span className="text-emerald">Mean A: {selectedCell.meanA.toFixed(1)}</span>
                <span className="text-cyan">Mean B: {selectedCell.meanB.toFixed(1)}</span>
                <span className={selectedCell.alpha >= 0 ? 'text-emerald' : 'text-crimson'}>
                  Alpha: {selectedCell.alpha >= 0 ? '+' : ''}
                  {selectedCell.alpha.toFixed(2)}
                </span>
                <span className="text-amber">Win Rate: {selectedCell.winRateA.toFixed(1)}%</span>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Shift</th>
                    <th>99%ile</th>
                    <th>Mean A</th>
                    <th>Mean B</th>
                    <th>Delta</th>
                    <th>Guess α (A)</th>
                    <th className="text-right">Win % (A)</th>
                  </tr>
                </thead>
                <tbody className="font-num">
                  {selectedCell.shifts.map((s) => (
                    <tr key={s.shift.id}>
                      <td style={{ fontFamily: 'var(--font-sans)' }} className="text-slate-200">
                        {s.shift.label}
                      </td>
                      <td className="text-amber">{s.shift.m99}</td>
                      <td className="text-emerald">{s.meanA.toFixed(1)}</td>
                      <td className="text-cyan">{s.meanB.toFixed(1)}</td>
                      <td className={s.delta >= 0 ? 'text-emerald font-bold' : 'text-crimson font-bold'}>
                        {s.delta >= 0 ? '+' : ''}
                        {s.delta.toFixed(1)}
                      </td>
                      <td className={s.guessAlphaA >= 0 ? 'text-emerald' : 'text-crimson'}>
                        {s.guessAlphaA >= 0 ? '+' : ''}
                        {s.guessAlphaA.toFixed(1)}
                      </td>
                      <td className="text-right text-slate-300">{s.winRateA.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="panel-card">
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 10 }}>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
              Per-Subject Marks &amp; Risk Breakdown (P / C / M · Strategy A)
            </h3>
            <div className="text-11 text-slate-400">
              Average marks contributed or lost per paper across the selected shift portfolio
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-10 font-num">
            <span className="text-emerald">■ Solved</span>
            <span className="text-cyan">■ Guess Net</span>
            <span className="text-crimson">■ Trap Loss</span>
            <span className="text-amber">■ Silly Loss</span>
          </div>
        </div>

        <div className="dash-split dash-split-3" style={{ marginBottom: 14 }}>
          {(['P', 'C', 'M'] as SubjectKey[]).map((k) => {
            const st = lastRun.subjAttributionA[k];
            const stB = lastRun.subjAttributionB[k];
            const diff = st.totalMarks - stB.totalMarks;
            return (
              <div className="sub-box" key={k}>
                <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
                  <span
                    className={`text-xs font-bold ${
                      k === 'P' ? 'text-cyan' : k === 'C' ? 'text-emerald' : 'text-amber'
                    }`}
                  >
                    {SUBJ_TRAITS[k].name}
                  </span>
                  <span className="font-num font-bold text-white">
                    {st.totalMarks.toFixed(1)}{' '}
                    <span className={`text-10 ${diff >= 0 ? 'text-emerald' : 'text-crimson'}`}>
                      ({diff >= 0 ? '+' : ''}
                      {diff.toFixed(1)} vs B)
                    </span>
                  </span>
                </div>
                <div className="grid-2 text-11 font-num">
                  <div className="text-slate-400">
                    Solved: <span className="text-emerald">{st.solvedMarks.toFixed(1)}</span>
                  </div>
                  <div className="text-slate-400">
                    Guess Net:{' '}
                    <span className={st.guessAlpha >= 0 ? 'text-cyan' : 'text-crimson'}>
                      {st.guessAlpha >= 0 ? '+' : ''}
                      {st.guessAlpha.toFixed(1)}
                    </span>
                  </div>
                  <div className="text-slate-400">
                    Trap Loss: <span className="text-crimson">-{st.trapLoss.toFixed(1)}</span>
                  </div>
                  <div className="text-slate-400">
                    Silly Loss: <span className="text-amber">-{st.sillyLoss.toFixed(1)}</span>
                  </div>
                  <div className="text-slate-400">
                    Guesses: <span className="text-slate-200">{st.guessAttempts.toFixed(1)}</span>
                  </div>
                  <div className="text-slate-400">
                    Timeouts: <span className="text-slate-200">{st.timedOutCount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <CanvasChart config={subjChartConfig} heightClass="h-240" />
      </div>
    </div>
  );
};
