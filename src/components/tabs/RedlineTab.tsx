import React, { useMemo } from 'react';
import {
  calcBreakEvenTrap,
  calcMcqGuessEV,
  getEffectiveMarking,
  getEffectiveTrapRate,
} from '../../sim/engine';
import type { RuleOptions, ShiftEntry, StrategyConfig, SubjectKey } from '../../types/sim';
import { CanvasChart, type ChartConfig } from '../CanvasChart';

interface RedlineTabProps {
  stratA: StrategyConfig;
  sampleShift: ShiftEntry;
  rulesOpt: RuleOptions;
}

export const RedlineTab: React.FC<RedlineTabProps> = ({ stratA, sampleShift, rulesOpt }) => {
  const rules = getEffectiveMarking(sampleShift, rulesOpt);

  const subjs: Array<{ key: SubjectKey; name: string }> = [
    { key: 'P', name: 'Physics' },
    { key: 'C', name: 'Chemistry' },
    { key: 'M', name: 'Mathematics' },
  ];
  const tiers = [
    { k: 2, label: '2-Option Elim (50-50)' },
    { k: 1, label: '1-Option Elim (3-Way)' },
    { k: 0, label: 'Blind Guess (4-Way)' },
  ];

  const sensitivityConfig = useMemo<ChartConfig>(() => {
    const xs: string[] = [];
    const ev2: number[] = [];
    const ev1: number[] = [];
    const ev0: number[] = [];
    const zeroLine: number[] = [];
    for (let f = 0; f <= 65; f += 5) {
      xs.push(`${f}%`);
      ev2.push(calcMcqGuessEV(2, f / 100, rules.mcqPos, rules.mcqNeg));
      ev1.push(calcMcqGuessEV(1, f / 100, rules.mcqPos, rules.mcqNeg));
      ev0.push(calcMcqGuessEV(0, 0, rules.mcqPos, rules.mcqNeg));
      zeroLine.push(0);
    }
    return {
      type: 'line',
      labels: xs,
      yFormat: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`,
      datasets: [
        { label: '2-Opt Elim EV', data: ev2, color: '#10B981', width: 2.5, points: true },
        { label: '1-Opt Elim EV', data: ev1, color: '#38BDF8', width: 2.5, points: true },
        { label: 'Blind 4-Opt EV', data: ev0, color: '#F59E0B', width: 1.6, dash: [5, 5] },
        { label: 'Zero-EV Line', data: zeroLine, color: '#F43F5E', width: 1.4, dash: [3, 3] },
      ],
    };
  }, [rules.mcqPos, rules.mcqNeg]);

  return (
    <div className="space-y-3-5 tab-fade">
      <div className="panel-card table-wrap">
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 10 }}>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
              Live &ldquo;Red-Line&rdquo; Break-Even EV Matrix (Strategy A)
            </h3>
            <div className="text-11 text-slate-400">
              Exact analytical Expected Value per guessed MCQ after Distractor Gravity &amp; PCM subject modifiers
            </div>
          </div>
          <span className="pill pill-emerald font-num">
            MCQ Rule: +{rules.mcqPos} / -{rules.mcqNeg}
          </span>
        </div>

        <table>
          <thead>
            <tr>
              <th>Subject</th>
              <th>Elimination Tier</th>
              <th>Eff. Trap Rate</th>
              <th>Break-Even FE*</th>
              <th>EV / Question</th>
              <th className="text-right">Verdict</th>
            </tr>
          </thead>
          <tbody className="font-num">
            {subjs.flatMap((s) => {
              const cfg = stratA.subjects[s.key];
              const effTrap = getEffectiveTrapRate(s.key, cfg, 1.0);
              return tiers.map((t) => {
                const trapUsed = t.k === 0 ? 0 : effTrap;
                const ev = calcMcqGuessEV(t.k, trapUsed, rules.mcqPos, rules.mcqNeg);
                const be = calcBreakEvenTrap(t.k, rules.mcqPos, rules.mcqNeg);
                const verdictClass = ev > 0.25 ? 'pill-emerald' : ev >= -0.05 ? 'pill-amber' : 'pill-crimson';
                const verdictLabel = ev > 0.25 ? 'TAKE' : ev >= -0.05 ? 'BORDERLINE' : 'SKIP';
                return (
                  <tr key={`${s.key}-${t.k}`}>
                    <td style={{ fontFamily: 'var(--font-sans)' }} className="font-semibold text-slate-200">
                      {s.name}
                    </td>
                    <td className="text-slate-300">{t.label}</td>
                    <td className={trapUsed > be ? 'text-crimson' : 'text-slate-300'}>
                      {t.k === 0 ? 'N/A' : `${(trapUsed * 100).toFixed(1)}%`}
                    </td>
                    <td className="text-amber">{t.k === 0 ? '—' : `${(be * 100).toFixed(1)}%`}</td>
                    <td className={`font-bold ${ev >= 0 ? 'text-emerald' : 'text-crimson'}`}>
                      {ev >= 0 ? '+' : ''}
                      {ev.toFixed(2)}
                    </td>
                    <td className="text-right">
                      <span className={`pill ${verdictClass}`}>{verdictLabel}</span>
                    </td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </div>

      <div className="panel-card">
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 8 }}>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
              Break-Even Sensitivity Curve: EV/Question vs. False-Elimination Rate
            </h3>
            <div className="text-11 text-slate-400">
              Shows the exact trap-rate threshold where 1-option or 2-option guessing flips negative EV
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-10 font-num">
            <span className="text-emerald">― 2-Opt Elim</span>
            <span className="text-cyan">― 1-Opt Elim</span>
            <span className="text-amber">┄ Blind 4-Opt</span>
            <span className="text-crimson">┄ Zero-EV Line</span>
          </div>
        </div>
        <CanvasChart config={sensitivityConfig} heightClass="h-290" />
      </div>
    </div>
  );
};
