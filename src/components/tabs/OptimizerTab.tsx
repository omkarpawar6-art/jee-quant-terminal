import React, { useMemo } from 'react';
import { RISK_POLICY_LABELS } from '../../data/archetypes';
import type {
  OptimizerCandidate,
  OptimizerObjective,
  OptimizerResult,
  OptimizerScope,
  WorkerProgress,
} from '../../types/sim';
import { CanvasChart, type ChartConfig } from '../CanvasChart';
import { SparkIcon } from '../Icons';

interface OptimizerTabProps {
  objective: OptimizerObjective;
  scope: OptimizerScope;
  sweepTrials: number;
  targetPct: number;
  isRunning: boolean;
  progress: WorkerProgress | null;
  result: OptimizerResult | null;
  onObjectiveChange: (obj: OptimizerObjective) => void;
  onScopeChange: (scope: OptimizerScope) => void;
  onSweepTrialsChange: (t: number) => void;
  onRun: () => void;
  onCancel: () => void;
  onApplyCandidate: (candidate: OptimizerCandidate) => void;
}

const OBJECTIVE_LABELS: Record<OptimizerObjective, { title: string; unit: string }> = {
  targetHit: { title: 'Target %ile Hit-Rate', unit: '%' },
  meanPct: { title: 'Mean Percentile', unit: '%ile' },
  meanMarks: { title: 'Mean EV Marks', unit: 'mks' },
  riskAdjusted: { title: 'Risk-Adjusted (EV − 0.25×Regret)', unit: 'score' },
};

export const OptimizerTab: React.FC<OptimizerTabProps> = ({
  objective,
  scope,
  sweepTrials,
  targetPct,
  isRunning,
  progress,
  result,
  onObjectiveChange,
  onScopeChange,
  onSweepTrialsChange,
  onRun,
  onCancel,
  onApplyCandidate,
}) => {
  const chartConfig = useMemo<ChartConfig | null>(() => {
    if (!result || !result.leaderboard.length) return null;
    const top = result.leaderboard.slice(0, 8);
    const baseVal = result.currentBaseline.objectiveScore;
    const vals = top.map((c) => c.objectiveScore).concat([baseVal]);
    const minVal = Math.floor(Math.min(...vals) - Math.max(1, (Math.max(...vals) - Math.min(...vals)) * 0.3));
    return {
      type: 'bar',
      rotateX: true,
      labels: ['Current A', ...top.map((c, idx) => `#${idx + 1} ${RISK_POLICY_LABELS[c.riskPolicy]}`)],
      yMin: Math.max(0, minVal),
      yFormat: (v) => v.toFixed(1),
      datasets: [
        {
          label: OBJECTIVE_LABELS[result.objective].title,
          data: [baseVal, ...top.map((c) => c.objectiveScore)],
          colors: ['#38BDF8', ...top.map((c, i) => (i === 0 ? '#10B981' : c.deltaVsCurrent >= 0 ? 'rgba(16,185,129,0.65)' : 'rgba(244,63,94,0.65)'))],
        },
      ],
    };
  }, [result]);

  const formatObj = (obj: OptimizerObjective, v: number): string => {
    if (obj === 'meanPct') return `${v.toFixed(2)}%`;
    if (obj === 'targetHit') return `${v.toFixed(1)}%`;
    return v.toFixed(1);
  };

  return (
    <div className="space-y-3-5 tab-fade">
      <div className="panel-card">
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 12 }}>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
              Auto-Optimizer / Execution Strategy Sweep
            </h3>
            <div className="text-11 text-slate-400">
              Holds your student mastery, elimination skills, and trap rates fixed while sweeping Risk Policy, Subject
              Order, Bailout Time, and Endgame Window on paired seeds
            </div>
          </div>
          {isRunning ? (
            <button type="button" className="btn btn-amber font-num" onClick={onCancel}>
              <span>CANCEL SWEEP</span>
            </button>
          ) : (
            <button type="button" className="btn btn-primary font-num" onClick={onRun}>
              <SparkIcon />
              <span>RUN AUTO-OPTIMIZER</span>
            </button>
          )}
        </div>

        <div className="grid-3" style={{ gap: 10, marginBottom: 12 }}>
          <div>
            <label className="text-11 text-slate-400" style={{ display: 'block', marginBottom: 4 }}>
              Optimization Objective
            </label>
            <select
              className="field-select"
              value={objective}
              onChange={(e) => onObjectiveChange(e.target.value as OptimizerObjective)}
            >
              <option value="targetHit">P(Hit {targetPct.toFixed(1)}%ile)</option>
              <option value="meanPct">Mean Percentile</option>
              <option value="meanMarks">Mean EV Marks</option>
              <option value="riskAdjusted">Risk-Adjusted (EV − 0.25×Regret)</option>
            </select>
          </div>
          <div>
            <label className="text-11 text-slate-400" style={{ display: 'block', marginBottom: 4 }}>
              Sweep Grid Scope
            </label>
            <select
              className="field-select font-num"
              value={scope}
              onChange={(e) => onScopeChange(e.target.value as OptimizerScope)}
            >
              <option value="quick">Quick (90 combos)</option>
              <option value="deep">Deep (300 combos)</option>
            </select>
          </div>
          <div>
            <label className="text-11 text-slate-400" style={{ display: 'block', marginBottom: 4 }}>
              Trials / Shift per Combo
            </label>
            <select
              className="field-select font-num"
              value={sweepTrials}
              onChange={(e) => onSweepTrialsChange(Number(e.target.value))}
            >
              <option value={10}>10 (Fastest)</option>
              <option value={15}>15 (Balanced)</option>
              <option value={25}>25 (High Precision)</option>
              <option value={50}>50 (Ultra Heavy)</option>
            </select>
          </div>
        </div>

        {isRunning && progress && (
          <div className="sub-box flex items-center gap-3" style={{ marginBottom: 12 }}>
            <span className="text-11 font-num text-cyan whitespace-nowrap">{progress.label}</span>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${Math.max(4, progress.pct)}%` }} />
            </div>
            <span className="text-11 font-num text-emerald">{progress.pct}%</span>
          </div>
        )}

        {!result ? (
          <div className="sub-box text-xs text-slate-400">
            Click <strong>RUN AUTO-OPTIMIZER</strong> to search execution combinations in the background Web Worker and
            rank the highest-performing strategy for your exact skill profile.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="sub-box flex flex-wrap items-center justify-between gap-2 text-11 font-num">
              <span className="text-slate-300">
                Tested <strong className="text-white">{result.combosTested}</strong> combos × {result.shiftCount} shifts
                × {result.trialsPerShift} trials in <strong className="text-emerald">{result.elapsedMs} ms</strong>
              </span>
              <span className="text-cyan">
                Current A Baseline: <strong>{formatObj(result.objective, result.currentBaseline.objectiveScore)}</strong>{' '}
                ({RISK_POLICY_LABELS[result.currentBaseline.riskPolicy]}, {result.currentBaseline.order},{' '}
                {result.currentBaseline.bailout}m, {result.currentBaseline.endgame}m)
              </span>
            </div>

            {chartConfig && <CanvasChart config={chartConfig} heightClass="h-240" />}

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Risk Policy</th>
                    <th>Order</th>
                    <th>Bailout</th>
                    <th>Endgame</th>
                    <th>{OBJECTIVE_LABELS[result.objective].title}</th>
                    <th>Δ vs A</th>
                    <th>Mean Marks</th>
                    <th>Mean %ile</th>
                    <th>Guess α</th>
                    <th>Regret</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="font-num">
                  {result.leaderboard.map((c, idx) => (
                    <tr key={c.id}>
                      <td className={idx === 0 ? 'text-amber font-bold' : 'text-slate-400'}>#{idx + 1}</td>
                      <td style={{ fontFamily: 'var(--font-sans)' }} className="font-semibold text-slate-200">
                        {RISK_POLICY_LABELS[c.riskPolicy]}
                      </td>
                      <td className="text-cyan">{c.order.replace(/,/g, '→')}</td>
                      <td>{c.bailout.toFixed(1)}m</td>
                      <td>{c.endgame}m</td>
                      <td className="text-emerald font-bold">{formatObj(result.objective, c.objectiveScore)}</td>
                      <td className={c.deltaVsCurrent >= 0 ? 'text-emerald font-bold' : 'text-crimson'}>
                        {c.deltaVsCurrent >= 0 ? '+' : ''}
                        {result.objective === 'meanPct'
                          ? c.deltaVsCurrent.toFixed(2)
                          : c.deltaVsCurrent.toFixed(1)}
                      </td>
                      <td>{c.meanMarks.toFixed(1)}</td>
                      <td>{c.meanPct.toFixed(2)}%</td>
                      <td className={c.guessAlpha >= 0 ? 'text-emerald' : 'text-crimson'}>
                        {c.guessAlpha >= 0 ? '+' : ''}
                        {c.guessAlpha.toFixed(1)}
                      </td>
                      <td className="text-crimson">{c.regretRate.toFixed(1)}%</td>
                      <td className="text-right">
                        <button
                          type="button"
                          className="btn btn-xs btn-cyan font-num"
                          onClick={() => onApplyCandidate(c)}
                        >
                          Apply to A
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
