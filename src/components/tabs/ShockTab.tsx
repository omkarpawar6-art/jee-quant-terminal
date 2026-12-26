import React, { useMemo } from 'react';
import type { ShockRegimeResult } from '../../types/sim';
import { CanvasChart, type ChartConfig } from '../CanvasChart';
import { ZapIcon } from '../Icons';

interface ShockTabProps {
  results: ShockRegimeResult[] | null;
  targetPct: number;
  isRunning: boolean;
  onRunShock: () => void;
}

export const ShockTab: React.FC<ShockTabProps> = ({ results, targetPct, isRunning, onRunShock }) => {
  const chartConfig = useMemo<ChartConfig | null>(() => {
    if (!results || !results.length) return null;
    const minPct = Math.max(50, Math.floor(Math.min(...results.map((x) => Math.min(x.pctA, x.pctB))) - 4));
    return {
      type: 'groupedBar',
      labels: results.map((x) => x.title),
      yMin: minPct,
      yMax: 100,
      yFormat: (v) => `${v.toFixed(1)}%`,
      datasets: [
        { label: 'Strategy A %ile', data: results.map((x) => x.pctA), color: 'rgba(16,185,129,0.78)' },
        { label: 'Strategy B %ile', data: results.map((x) => x.pctB), color: 'rgba(56,189,248,0.62)' },
      ],
    };
  }, [results]);

  return (
    <div className="space-y-3-5 tab-fade">
      <div className="panel-card">
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
              Paper-Shock Stress Tester: Ultra-Easy vs. Brutal Shift Regimes
            </h3>
            <div className="text-11 text-slate-400">
              Tests Strategy A vs. B across 4 canonical real JEE shifts (200 paired trials each) to measure Percentile
              Swing
            </div>
          </div>
          <button type="button" className="btn btn-amber font-num" disabled={isRunning} onClick={onRunShock}>
            <ZapIcon />
            <span>{isRunning ? 'STRESS TESTING...' : 'RUN STRESS TEST'}</span>
          </button>
        </div>

        {!results ? (
          <div className="sub-box text-xs text-slate-400">Running canonical stress test regimes...</div>
        ) : (
          <>
            <div className="dash-split dash-split-2" style={{ marginBottom: 14 }}>
              {results.map((x) => (
                <div className="sub-box" key={x.id}>
                  <div className="flex items-center justify-between gap-2" style={{ marginBottom: 8 }}>
                    <span className={`text-xs font-bold ${x.col}`}>{x.title}</span>
                    <span className="text-10 font-num text-slate-400">{x.sub}</span>
                  </div>
                  <div className="grid-3 font-num text-xs">
                    <div>
                      <div className="text-10 text-slate-400">Raw Marks</div>
                      <div className="text-emerald font-bold">{x.meanA.toFixed(1)}</div>
                      <div className="text-10 text-cyan">B: {x.meanB.toFixed(1)}</div>
                    </div>
                    <div>
                      <div className="text-10 text-slate-400">Mean %ile</div>
                      <div className="text-white font-bold">{x.pctA.toFixed(2)}%</div>
                      <div className="text-10 text-cyan">B: {x.pctB.toFixed(2)}%</div>
                    </div>
                    <div>
                      <div className="text-10 text-slate-400">Hit {targetPct}%</div>
                      <div className="text-amber font-bold">{x.hitA.toFixed(1)}%</div>
                      <div className="text-10 text-cyan">B: {x.hitB.toFixed(1)}%</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {chartConfig && <CanvasChart config={chartConfig} heightClass="h-260" />}
          </>
        )}
      </div>
    </div>
  );
};
