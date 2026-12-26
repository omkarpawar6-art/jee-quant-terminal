import React from 'react';
import { formatIndianRank, pctToCrlRank } from '../sim/rank';
import type { BacktestResult } from '../types/sim';

interface KpiStripProps {
  lastRun: BacktestResult | null;
  targetPct: number;
  totalCandidates: number;
}

export const KpiStrip: React.FC<KpiStripProps> = ({ lastRun, targetPct, totalCandidates }) => {
  if (!lastRun) {
    return (
      <section className="kpi-grid">
        {['Mean Score EV (A)', 'Mean Percentile', `P(Hit ${targetPct.toFixed(1)}%ile)`, 'Guessing Alpha (A)', 'Gambling Regret'].map(
          (title) => (
            <div className="panel-card" style={{ padding: '11px 12px' }} key={title}>
              <div className="text-10 uppercase tracking-wider text-slate-400 font-semibold">{title}</div>
              <div className="text-xl font-bold font-num text-slate-500" style={{ marginTop: 4 }}>
                --
              </div>
              <div className="text-10 text-slate-500 font-num" style={{ marginTop: 2 }}>
                Simulating...
              </div>
            </div>
          ),
        )}
      </section>
    );
  }

  const dMarks = lastRun.meanA - lastRun.meanB;
  const dPct = lastRun.meanPctA - lastRun.meanPctB;
  const dTarget = lastRun.targetHitA - lastRun.targetHitB;
  const estRankA = pctToCrlRank(lastRun.meanPctA, totalCandidates);

  return (
    <section className="kpi-grid">
      <div className="panel-card glow-emerald" style={{ padding: '11px 12px' }}>
        <div className="text-10 uppercase tracking-wider text-slate-400 font-semibold">Mean Score EV (A)</div>
        <div className="flex items-baseline gap-1-5" style={{ marginTop: 4 }}>
          <span className="text-xl font-bold font-num text-emerald">{lastRun.meanA.toFixed(1)}</span>
          <span className={`text-11 font-num font-semibold ${dMarks >= 0 ? 'text-emerald' : 'text-crimson'}`}>
            {dMarks >= 0 ? '+' : ''}
            {dMarks.toFixed(1)}
          </span>
        </div>
        <div className="text-10 text-slate-400 font-num" style={{ marginTop: 2 }}>
          B: {lastRun.meanB.toFixed(1)} marks
        </div>
      </div>

      <div className="panel-card" style={{ padding: '11px 12px' }}>
        <div className="text-10 uppercase tracking-wider text-slate-400 font-semibold">Mean Percentile</div>
        <div className="flex items-baseline gap-1-5" style={{ marginTop: 4 }}>
          <span className="text-xl font-bold font-num text-white">{lastRun.meanPctA.toFixed(2)}%</span>
          <span className={`text-11 font-num font-semibold ${dPct >= 0 ? 'text-emerald' : 'text-crimson'}`}>
            {dPct >= 0 ? '+' : ''}
            {dPct.toFixed(2)}
          </span>
        </div>
        <div className="text-10 text-slate-400 font-num" style={{ marginTop: 2 }}>
          B: {lastRun.meanPctB.toFixed(2)}% · CRL {formatIndianRank(estRankA)}
        </div>
      </div>

      <div className="panel-card" style={{ padding: '11px 12px' }}>
        <div className="text-10 uppercase tracking-wider text-slate-400 font-semibold">
          P(Hit {targetPct.toFixed(1)}%ile)
        </div>
        <div className="flex items-baseline gap-1-5" style={{ marginTop: 4 }}>
          <span className="text-xl font-bold font-num text-amber">{lastRun.targetHitA.toFixed(1)}%</span>
          <span className={`text-11 font-num font-semibold ${dTarget >= 0 ? 'text-emerald' : 'text-crimson'}`}>
            {dTarget >= 0 ? '+' : ''}
            {dTarget.toFixed(1)}%
          </span>
        </div>
        <div className="text-10 text-slate-400 font-num" style={{ marginTop: 2 }}>
          B: {lastRun.targetHitB.toFixed(1)}%
        </div>
      </div>

      <div className="panel-card" style={{ padding: '11px 12px' }}>
        <div className="text-10 uppercase tracking-wider text-slate-400 font-semibold">Guessing Alpha (A)</div>
        <div className="flex items-baseline gap-1-5" style={{ marginTop: 4 }}>
          <span
            className={`text-xl font-bold font-num ${lastRun.guessAlphaA >= 0 ? 'text-emerald' : 'text-crimson'}`}
          >
            {lastRun.guessAlphaA >= 0 ? '+' : ''}
            {lastRun.guessAlphaA.toFixed(1)}
          </span>
          <span className="text-10 text-slate-400 font-num">marks</span>
        </div>
        <div className="text-10 text-slate-400 font-num" style={{ marginTop: 2 }}>
          Avg {lastRun.guessAttemptsA.toFixed(1)} guesses/paper
        </div>
      </div>

      <div className="panel-card" style={{ padding: '11px 12px' }}>
        <div className="text-10 uppercase tracking-wider text-slate-400 font-semibold">Gambling Regret</div>
        <div className="flex items-baseline gap-1-5" style={{ marginTop: 4 }}>
          <span className="text-xl font-bold font-num text-crimson">{lastRun.regretRateA.toFixed(1)}%</span>
          <span className="text-10 text-slate-400">worse</span>
        </div>
        <div className="text-10 text-slate-400 font-num" style={{ marginTop: 2 }}>
          A beats B: {lastRun.winRateA.toFixed(1)}%
        </div>
      </div>
    </section>
  );
};
