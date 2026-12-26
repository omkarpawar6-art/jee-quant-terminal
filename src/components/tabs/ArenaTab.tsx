import React, { useMemo } from 'react';
import type { BacktestResult } from '../../types/sim';
import { CanvasChart, type ChartConfig } from '../CanvasChart';

interface ArenaTabProps {
  lastRun: BacktestResult | null;
}

export const ArenaTab: React.FC<ArenaTabProps> = ({ lastRun }) => {
  const arenaDeltaConfig = useMemo<ChartConfig | null>(() => {
    if (!lastRun) return null;
    const sr = lastRun.shiftResults;
    const displaySr = sr.length > 45 ? sr.filter((_, idx) => idx % Math.ceil(sr.length / 45) === 0) : sr;
    return {
      type: 'bar',
      rotateX: true,
      labels: displaySr.map((x) => x.shift.shortLabel),
      yFormat: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`,
      datasets: [
        {
          label: 'Delta (A−B)',
          data: displaySr.map((x) => x.delta),
          colors: displaySr.map((x) => (x.delta >= 0 ? 'rgba(16,185,129,0.78)' : 'rgba(244,63,94,0.78)')),
        },
      ],
    };
  }, [lastRun]);

  const deltaHistConfig = useMemo<ChartConfig | null>(() => {
    if (!lastRun) return null;
    const minD = Math.floor(lastRun.maxRegret / 5) * 5;
    const maxD = Math.ceil(lastRun.maxUpside / 5) * 5;
    const step = Math.max(2, Math.round((maxD - minD) / 18) || 5);
    const dBins: number[] = [];
    for (let x = minD; x <= maxD; x += step) dBins.push(x);
    if (dBins.length < 3) dBins.push(minD - 5, minD, minD + 5);
    const dCnt = new Array<number>(dBins.length).fill(0);
    lastRun.deltas.forEach((d) => {
      dCnt[Math.min(dBins.length - 1, Math.max(0, Math.floor((d - minD) / step)))]++;
    });

    return {
      type: 'bar',
      labels: dBins.map((v) => `${v >= 0 ? '+' : ''}${v}`),
      yFormat: (v) => `${v.toFixed(1)}%`,
      datasets: [
        {
          label: 'Trials',
          data: dCnt.map((c) => (c / lastRun.totalExams) * 100),
          colors: dBins.map((v) => (v >= 0 ? 'rgba(16,185,129,0.72)' : 'rgba(244,63,94,0.72)')),
        },
      ],
    };
  }, [lastRun]);

  if (!lastRun || !arenaDeltaConfig || !deltaHistConfig) {
    return <div className="panel-card text-xs text-slate-400">Run a backtest to compare Strategy A vs B.</div>;
  }

  const netDelta = lastRun.meanA - lastRun.meanB;
  const pctAlpha = lastRun.meanPctA - lastRun.meanPctB;

  return (
    <div className="space-y-3-5 tab-fade">
      <div className="panel-card">
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 8 }}>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
              Shift-by-Shift Paired Alpha: Strategy A minus Strategy B (Marks)
            </h3>
            <div className="text-11 text-slate-400">
              Green bars = Strategy A outperformed on that exact shift &amp; random seed; Crimson = Strategy B won
            </div>
          </div>
          <div className={`text-xs font-num font-bold ${netDelta >= 0 ? 'text-emerald' : 'text-crimson'}`}>
            NET EDGE: {netDelta >= 0 ? '+' : ''}
            {netDelta.toFixed(2)} MARKS
          </div>
        </div>
        <CanvasChart config={arenaDeltaConfig} heightClass="h-290" />
      </div>

      <div className="dash-split dash-split-2">
        <div className="panel-card">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: '0 0 8px' }}>
            Regret vs. Upside Distribution (A − B)
          </h3>
          <CanvasChart config={deltaHistConfig} heightClass="h-240" />
        </div>

        <div className="panel-card flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: '0 0 10px' }}>
              Head-to-Head Quant Verdict
            </h3>
            <div className="text-xs">
              <div className="flex justify-between" style={{ padding: '6px 0', borderBottom: '1px solid rgba(30,41,59,0.6)' }}>
                <span className="text-slate-400">Strategy A Win Rate (Paired)</span>
                <span className="font-num font-bold text-emerald">{lastRun.winRateA.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between" style={{ padding: '6px 0', borderBottom: '1px solid rgba(30,41,59,0.6)' }}>
                <span className="text-slate-400">Strategy B Win Rate / Ties</span>
                <span className="font-num font-semibold text-cyan">
                  {lastRun.winRateB.toFixed(1)}% / {lastRun.tieRate.toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between" style={{ padding: '6px 0', borderBottom: '1px solid rgba(30,41,59,0.6)' }}>
                <span className="text-slate-400">Max Single-Paper Upside (A − B)</span>
                <span className="font-num font-bold text-emerald">+{lastRun.maxUpside.toFixed(0)} marks</span>
              </div>
              <div className="flex justify-between" style={{ padding: '6px 0', borderBottom: '1px solid rgba(30,41,59,0.6)' }}>
                <span className="text-slate-400">Max Single-Paper Regret (A − B)</span>
                <span className="font-num font-bold text-crimson">{lastRun.maxRegret.toFixed(0)} marks</span>
              </div>
              <div className="flex justify-between" style={{ padding: '6px 0' }}>
                <span className="text-slate-400">Percentile Alpha (A − B)</span>
                <span className={`font-num font-bold ${pctAlpha >= 0 ? 'text-emerald' : 'text-crimson'}`}>
                  {pctAlpha >= 0 ? '+' : ''}
                  {pctAlpha.toFixed(2)}%ile
                </span>
              </div>
            </div>
          </div>

          <div className="sub-box text-11 text-slate-300" style={{ marginTop: 12 }}>
            {netDelta > 1.0 ? (
              <>
                Across <strong>{lastRun.totalExams.toLocaleString()}</strong> paired exam runs,{' '}
                <strong className="text-emerald">Strategy A</strong> generates{' '}
                <strong className="font-num">+{netDelta.toFixed(1)} marks</strong> of net alpha and wins{' '}
                <strong className="font-num">{lastRun.winRateA.toFixed(1)}%</strong> of head-to-head papers.
              </>
            ) : netDelta < -1.0 ? (
              <>
                <strong className="text-cyan">Strategy B</strong> outperforms Strategy A by{' '}
                <strong className="font-num">+{Math.abs(netDelta).toFixed(1)} marks</strong>. Strategy A&apos;s extra
                guesses or slower time management are leaking EV under current trap rates.
              </>
            ) : (
              <>
                Strategies A and B are nearly dead-even (
                <strong className="font-num">
                  {netDelta >= 0 ? '+' : ''}
                  {netDelta.toFixed(1)} marks
                </strong>
                ). Pick whichever yields the higher Target Percentile Hit-Rate.
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
