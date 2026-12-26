import React, { useMemo } from 'react';
import { CANDIDATE_PRESETS, CATEGORY_CUTOFFS } from '../../data/archetypes';
import {
  computeTierDistribution,
  formatIndianRank,
  getTierLabel,
  pctToCrlRank,
  probAtLeastPct,
} from '../../sim/rank';
import type { BacktestResult, CategoryCode } from '../../types/sim';
import { CanvasChart, type ChartConfig } from '../CanvasChart';

interface RankTabProps {
  lastRun: BacktestResult | null;
  totalCandidates: number;
  category: CategoryCode;
  onCandidatesChange: (val: number) => void;
  onCategoryChange: (cat: CategoryCode) => void;
}

export const RankTab: React.FC<RankTabProps> = ({
  lastRun,
  totalCandidates,
  category,
  onCandidatesChange,
  onCategoryChange,
}) => {
  const catSpec = CATEGORY_CUTOFFS[category];

  const rankCurveConfig = useMemo<ChartConfig | null>(() => {
    if (!lastRun) return null;
    const minP = Math.max(10, Math.min(85, Math.floor(Math.min(lastRun.meanPctA, lastRun.meanPctB) / 5) * 5));
    const step = minP >= 80 ? 0.5 : minP >= 50 ? 1.0 : 2.0;
    const pctGrid: number[] = [];
    for (let p = minP; p <= 99.9; p += step) pctGrid.push(Number(p.toFixed(1)));
    if (pctGrid[pctGrid.length - 1] !== 99.9) pctGrid.push(99.9);

    const findIdx = (target: number) => {
      let best = 0;
      let minDiff = Infinity;
      pctGrid.forEach((p, idx) => {
        const d = Math.abs(p - target);
        if (d < minDiff) {
          minDiff = d;
          best = idx;
        }
      });
      return best;
    };

    return {
      type: 'line',
      leftPad: 62,
      labels: pctGrid.map((p) => `${p.toFixed(1)}%`),
      yFormat: (v) => `#${Math.round(v).toLocaleString('en-IN')}`,
      vMarkers: [
        { index: findIdx(lastRun.meanPctA), label: `A ${lastRun.meanPctA.toFixed(1)}%`, color: '#10B981' },
        { index: findIdx(lastRun.meanPctB), label: `B ${lastRun.meanPctB.toFixed(1)}%`, color: '#38BDF8' },
      ],
      datasets: [
        {
          label: 'Approx CRL Rank',
          data: pctGrid.map((p) => pctToCrlRank(p, totalCandidates)),
          color: '#F59E0B',
          width: 2.4,
          fill: true,
          fillColor: 'rgba(245, 158, 11, 0.08)',
        },
      ],
    };
  }, [lastRun, totalCandidates]);

  if (!lastRun || !rankCurveConfig) {
    return <div className="panel-card text-xs text-slate-400">Run a backtest to compute rank and cutoff bands.</div>;
  }

  const crlMeanA = pctToCrlRank(lastRun.meanPctA, totalCandidates);
  const crlMeanB = pctToCrlRank(lastRun.meanPctB, totalCandidates);
  const crlP05A = pctToCrlRank(lastRun.qPctA.p05, totalCandidates);
  const crlP95A = pctToCrlRank(lastRun.qPctA.p95, totalCandidates);

  const advProbA = probAtLeastPct(lastRun.pctBinsA, lastRun.totalExams, catSpec.advCutoffPct);
  const advProbB = probAtLeastPct(lastRun.pctBinsB, lastRun.totalExams, catSpec.advCutoffPct);
  const tierA = getTierLabel(lastRun.meanPctA, category);
  const tierBands = computeTierDistribution(lastRun.pctBinsA, lastRun.pctBinsB, lastRun.totalExams, category);

  return (
    <div className="space-y-3-5 tab-fade">
      <div className="panel-card">
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
              Rank &amp; Institute Cutoff Estimator
            </h3>
            <div className="text-11 text-slate-400">
              Converts Strategy A &amp; B simulated percentiles into approximate CRL rank, JEE Advanced qualification
              odds, and NIT/IIIT tier bands
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="field-select font-num text-amber"
              style={{ width: 'auto' }}
              value={category}
              onChange={(e) => onCategoryChange(e.target.value as CategoryCode)}
              aria-label="Category selector"
            >
              {(Object.keys(CATEGORY_CUTOFFS) as CategoryCode[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_CUTOFFS[c].label} (Adv {CATEGORY_CUTOFFS[c].advCutoffPct}%)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sub-box flex flex-wrap items-center justify-between gap-3" style={{ marginBottom: 14 }}>
          <div className="flex-1" style={{ minWidth: 220 }}>
            <div className="flex justify-between text-11" style={{ marginBottom: 3 }}>
              <span className="text-slate-300">Unique JEE Main Candidates</span>
              <span className="font-num font-bold text-emerald">
                {(totalCandidates / 100000).toFixed(2)} Lakh ({totalCandidates.toLocaleString('en-IN')})
              </span>
            </div>
            <input
              type="range"
              min={900000}
              max={1800000}
              step={25000}
              value={totalCandidates}
              onChange={(e) => onCandidatesChange(Number(e.target.value))}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1-5">
            {CANDIDATE_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                className={`btn btn-xs font-num ${totalCandidates === p.value ? 'pill-emerald' : ''}`}
                onClick={() => onCandidatesChange(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid-4" style={{ marginBottom: 14 }}>
          <div className="sub-box">
            <div className="text-10 uppercase tracking-wider text-slate-400">Expected CRL Rank (A)</div>
            <div className="text-lg font-bold font-num text-emerald" style={{ marginTop: 4 }}>
              {formatIndianRank(crlMeanA)}
            </div>
            <div className="text-10 font-num text-cyan">B: {formatIndianRank(crlMeanB)}</div>
          </div>

          <div className="sub-box">
            <div className="text-10 uppercase tracking-wider text-slate-400">90% Rank Band (P5–P95)</div>
            <div className="text-xs font-bold font-num text-white" style={{ marginTop: 6 }}>
              {formatIndianRank(crlP95A)} – {formatIndianRank(crlP05A)}
            </div>
            <div className="text-10 font-num text-slate-400">Best 5% to Worst 5%</div>
          </div>

          <div className="sub-box">
            <div className="text-10 uppercase tracking-wider text-slate-400">
              JEE Adv Qualify ({catSpec.advCutoffPct}%)
            </div>
            <div className="text-lg font-bold font-num text-amber" style={{ marginTop: 4 }}>
              {advProbA.toFixed(1)}%
            </div>
            <div className="text-10 font-num text-cyan">
              B: {advProbB.toFixed(1)}% ({advProbA - advProbB >= 0 ? '+' : ''}
              {(advProbA - advProbB).toFixed(1)}%)
            </div>
          </div>

          <div className="sub-box">
            <div className="text-10 uppercase tracking-wider text-slate-400">Mean Tier ({category})</div>
            <div className={`text-xs font-bold ${tierA.colorClass}`} style={{ marginTop: 6 }}>
              {tierA.label}
            </div>
            <div className="text-10 font-num text-slate-400">At {lastRun.meanPctA.toFixed(2)}%ile</div>
          </div>
        </div>

        <div className="dash-split dash-split-7-5">
          <div className="sub-box">
            <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
                Percentile → CRL Rank Curve ({rankCurveConfig.labels[0]}–99.9%)
              </h4>
              <span className="text-10 font-num text-slate-400">
                <span className="text-emerald">┆ Strat A</span> · <span className="text-cyan">┆ Strat B</span>
              </span>
            </div>
            <CanvasChart config={rankCurveConfig} heightClass="h-240" />
          </div>

          <div className="sub-box">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: '0 0 10px' }}>
              Institute Tier Probability ({category})
            </h4>
            <div className="space-y-2">
              {tierBands.map((band) => (
                <div key={band.key}>
                  <div className="flex justify-between text-11 font-num" style={{ marginBottom: 3 }}>
                    <span className="text-slate-300" style={{ fontFamily: 'var(--font-sans)' }}>
                      {band.label}
                    </span>
                    <span>
                      <strong className="text-emerald">{band.probA.toFixed(1)}%</strong>
                      <span className="text-slate-500"> vs </span>
                      <span className="text-cyan">{band.probB.toFixed(1)}%</span>
                    </span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${Math.min(100, band.probA)}%`, background: band.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
