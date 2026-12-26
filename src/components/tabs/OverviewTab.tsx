import React, { useMemo } from 'react';
import type { BacktestResult } from '../../types/sim';
import { CanvasChart, type ChartConfig } from '../CanvasChart';

interface OverviewTabProps {
  lastRun: BacktestResult | null;
  targetPct: number;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ lastRun, targetPct }) => {
  const histConfig = useMemo<ChartConfig | null>(() => {
    if (!lastRun || !lastRun.scoresA.length) return null;
    const allScores = lastRun.scoresA.concat(lastRun.scoresB);
    const minS = Math.floor(Math.min(...allScores) / 10) * 10;
    const maxS = Math.ceil(Math.max(...allScores) / 10) * 10;
    const binSize = Math.max(5, Math.round((maxS - minS) / 22 / 5) * 5) || 10;
    const bins: number[] = [];
    for (let x = minS; x <= maxS; x += binSize) bins.push(x);
    if (bins.length < 4) bins.push(minS + binSize, minS + 2 * binSize, minS + 3 * binSize);

    const cntA = new Array<number>(bins.length).fill(0);
    const cntB = new Array<number>(bins.length).fill(0);
    lastRun.scoresA.forEach((s) => {
      cntA[Math.min(bins.length - 1, Math.max(0, Math.floor((s - minS) / binSize)))]++;
    });
    lastRun.scoresB.forEach((s) => {
      cntB[Math.min(bins.length - 1, Math.max(0, Math.floor((s - minS) / binSize)))]++;
    });

    return {
      type: 'groupedBar',
      labels: bins.map((b) => `${b}`),
      yFormat: (v) => `${v.toFixed(1)}%`,
      datasets: [
        { label: 'Strategy A', data: cntA.map((c) => (c / lastRun.totalExams) * 100), color: 'rgba(16, 185, 129, 0.80)' },
        { label: 'Strategy B', data: cntB.map((c) => (c / lastRun.totalExams) * 100), color: 'rgba(56, 189, 248, 0.55)' },
      ],
    };
  }, [lastRun]);

  const attrConfig = useMemo<ChartConfig | null>(() => {
    if (!lastRun) return null;
    const att = lastRun.attributionA;
    return {
      type: 'bar',
      labels: ['Solved', 'Guess Net', 'Trap Loss', 'Silly Loss'],
      yFormat: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`,
      datasets: [
        {
          label: 'Marks',
          data: [att.solved, att.guessNet, -att.trapLoss, -att.sillyLoss],
          colors: ['#10B981', att.guessNet >= 0 ? '#38BDF8' : '#F43F5E', '#F43F5E', '#F59E0B'],
        },
      ],
    };
  }, [lastRun]);

  if (!lastRun || !histConfig || !attrConfig) {
    return <div className="panel-card text-xs text-slate-400">Running initial Monte Carlo simulation...</div>;
  }

  const tDiff = lastRun.targetHitA - lastRun.targetHitB;
  const rows: Array<[string, string, string, number, boolean]> = [
    ['5th %ile (Worst-Case Marks)', lastRun.qA.p05.toFixed(1), lastRun.qB.p05.toFixed(1), lastRun.qA.p05 - lastRun.qB.p05, false],
    ['Median Score (50th %ile)', lastRun.qA.p50.toFixed(1), lastRun.qB.p50.toFixed(1), lastRun.qA.p50 - lastRun.qB.p50, false],
    ['Mean Expected Value (EV)', lastRun.meanA.toFixed(1), lastRun.meanB.toFixed(1), lastRun.meanA - lastRun.meanB, false],
    ['95th %ile (Upside Marks)', lastRun.qA.p95.toFixed(1), lastRun.qB.p95.toFixed(1), lastRun.qA.p95 - lastRun.qB.p95, false],
    ['5th %ile (Worst Percentile)', `${lastRun.qPctA.p05.toFixed(2)}%`, `${lastRun.qPctB.p05.toFixed(2)}%`, lastRun.qPctA.p05 - lastRun.qPctB.p05, true],
    ['95th %ile (Upside Percentile)', `${lastRun.qPctA.p95.toFixed(2)}%`, `${lastRun.qPctB.p95.toFixed(2)}%`, lastRun.qPctA.p95 - lastRun.qPctB.p95, true],
  ];

  return (
    <div className="space-y-3-5 tab-fade">
      <div className="dash-split dash-split-7-5">
        <div className="panel-card">
          <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 8 }}>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
                Paired Score Distribution (A vs B)
              </h3>
              <div className="text-11 text-slate-400">
                {lastRun.totalExams.toLocaleString()} paired exams ({lastRun.shiftCount} shifts × {lastRun.trialsPerShift}{' '}
                trials) in {lastRun.elapsedMs} ms
              </div>
            </div>
            <div className="flex items-center gap-3 text-11 font-num">
              <span className="flex items-center gap-1 text-emerald">
                <span style={{ width: 9, height: 9, borderRadius: 2, background: '#10B981', display: 'inline-block' }} />
                Strat A
              </span>
              <span className="flex items-center gap-1 text-cyan">
                <span style={{ width: 9, height: 9, borderRadius: 2, background: '#38BDF8', display: 'inline-block' }} />
                Strat B
              </span>
            </div>
          </div>
          <CanvasChart config={histConfig} heightClass="h-260" />
        </div>

        <div className="panel-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2" style={{ marginBottom: 6 }}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
                Target Percentile Hit-Rate Engine
              </h3>
              <span className="pill pill-amber font-num whitespace-nowrap shrink-0">FEATURE A</span>
            </div>
            <div className="text-11 text-slate-400" style={{ marginBottom: 10 }}>
              Probability of clearing key NTA cutoffs across selected shifts:
            </div>
            <div className="space-y-2">
              {lastRun.cutoffs.map((c) => {
                const diff = c.pA - c.pB;
                const isSelected = Math.abs(c.cutoff - targetPct) < 0.05;
                return (
                  <div
                    key={c.cutoff}
                    style={{
                      padding: '7px 9px',
                      borderRadius: 7,
                      border: `1px solid ${isSelected ? 'rgba(245,158,11,0.45)' : 'rgba(30,41,59,0.75)'}`,
                      background: isSelected ? 'rgba(245,158,11,0.09)' : 'rgba(7,11,18,0.6)',
                    }}
                  >
                    <div className="flex items-center justify-between text-11 font-num" style={{ marginBottom: 5 }}>
                      <span className={isSelected ? 'text-amber font-bold' : 'text-slate-300'}>
                        {c.cutoff.toFixed(1)}%ile {c.cutoff === 93.4 ? '(Adv)' : ''}
                      </span>
                      <span>
                        <strong className="text-emerald">{c.pA.toFixed(1)}%</strong>
                        <span className="text-slate-500"> vs </span>
                        <span className="text-cyan">{c.pB.toFixed(1)}%</span>
                        <span className={diff >= 0 ? 'text-emerald' : 'text-crimson'}>
                          {' '}
                          ({diff >= 0 ? '+' : ''}
                          {diff.toFixed(1)}%)
                        </span>
                      </span>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${Math.min(100, c.pA)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t-line text-11 text-slate-300">
            {tDiff > 1.5 ? (
              <>
                <strong className="text-emerald">Edge Detected:</strong> Strategy A boosts your odds of clearing{' '}
                <strong>{targetPct.toFixed(1)}%ile</strong> by <strong className="font-num">+{tDiff.toFixed(1)}%</strong>{' '}
                over Strategy B.
              </>
            ) : tDiff < -1.5 ? (
              <>
                <strong className="text-crimson">Risk Warning:</strong> Strategy A reduces your{' '}
                <strong>{targetPct.toFixed(1)}%ile</strong> hit-rate by{' '}
                <strong className="font-num">{tDiff.toFixed(1)}%</strong>. Tighten elimination or lower trap rates.
              </>
            ) : (
              <>
                <strong className="text-cyan">Near Parity:</strong> Both strategies clear{' '}
                <strong>{targetPct.toFixed(1)}%ile</strong> at similar rates ({lastRun.targetHitA.toFixed(1)}% vs{' '}
                {lastRun.targetHitB.toFixed(1)}%).
              </>
            )}
          </div>
        </div>
      </div>

      <div className="dash-split dash-split-7-5">
        <div className="panel-card table-wrap">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: '0 0 8px' }}>
            Distribution &amp; Tail-Risk Quantiles
          </h3>
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th className="text-emerald">Strategy A</th>
                <th className="text-cyan">Strategy B</th>
                <th className="text-right">Net Edge (A−B)</th>
              </tr>
            </thead>
            <tbody className="font-num">
              {rows.map(([lbl, vA, vB, d, isPct]) => (
                <tr key={lbl}>
                  <td style={{ fontFamily: 'var(--font-sans)' }} className="text-slate-300">
                    {lbl}
                  </td>
                  <td className="text-emerald font-semibold">{vA}</td>
                  <td className="text-cyan">{vB}</td>
                  <td className={`text-right font-semibold ${d >= 0 ? 'text-emerald' : 'text-crimson'}`}>
                    {d >= 0 ? '+' : ''}
                    {d.toFixed(isPct ? 2 : 1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel-card">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: '0 0 8px' }}>
            Marks Attribution (Strategy A)
          </h3>
          <CanvasChart config={attrConfig} heightClass="h-210" />
        </div>
      </div>
    </div>
  );
};
