import React from 'react';
import { SUBJ_TRAITS } from '../data/archetypes';
import type {
  MarkingMode,
  PortfolioKey,
  RiskPolicy,
  StrategyConfig,
  SubjectConfig,
  SubjectKey,
  SubjectOrder,
} from '../types/sim';
import { DatabaseIcon, SlidersIcon } from './Icons';

interface SidebarProps {
  className?: string;
  portfolioKey: PortfolioKey;
  forceModernRules: boolean;
  markingMode: MarkingMode;
  activeEditStrat: 'A' | 'B';
  activeSubjTab: SubjectKey;
  archetypeKey: string;
  strat: StrategyConfig;
  onPortfolioPreset: (key: PortfolioKey) => void;
  onOpenPicker: () => void;
  onForceModernChange: (checked: boolean) => void;
  onMarkingModeChange: (mode: MarkingMode) => void;
  onEditStratChange: (which: 'A' | 'B') => void;
  onCloneAToB: () => void;
  onResetBBaseline: () => void;
  onArchetypeChange: (key: string) => void;
  onUpdateStrat: (patch: Partial<StrategyConfig>) => void;
  onSubjTabChange: (subj: SubjectKey) => void;
  onUpdateSubj: (subj: SubjectKey, patch: Partial<SubjectConfig>) => void;
}

const PORTFOLIO_BUTTONS: Array<{ key: PortfolioKey; title: string; sub: string; titleClass?: string }> = [
  { key: 'modern100', title: '100 Modern', sub: '2022–2026' },
  { key: 'era2526', title: '2025–2026', sub: '38 Compulsory' },
  { key: 'all171', title: 'All 171', sub: '2016–2026' },
  { key: 'brutal', title: 'Brutal Shifts', sub: 'Low 99%ile', titleClass: 'text-crimson' },
  { key: 'easy', title: 'High-Cutoff', sub: '27 Jan S1 etc.', titleClass: 'text-amber' },
  { key: 'y2026', title: '2026 Only', sub: '19 Shifts' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  className = '',
  portfolioKey,
  forceModernRules,
  markingMode,
  activeEditStrat,
  activeSubjTab,
  archetypeKey,
  strat,
  onPortfolioPreset,
  onOpenPicker,
  onForceModernChange,
  onMarkingModeChange,
  onEditStratChange,
  onCloneAToB,
  onResetBBaseline,
  onArchetypeChange,
  onUpdateStrat,
  onSubjTabChange,
  onUpdateSubj,
}) => {
  const isB = activeEditStrat === 'B';
  const sCfg = strat.subjects[activeSubjTab];

  return (
    <aside className={`flex flex-col gap-3 sidebar-sticky ${className}`}>
      {/* 1. SHIFT PORTFOLIO & RULEBOOK */}
      <section className="panel-card">
        <div className="flex items-center justify-between gap-2" style={{ marginBottom: 10 }}>
          <div className="flex items-center gap-1-5">
            <DatabaseIcon className="text-cyan" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
              1. Shift Portfolio &amp; Rulebook
            </h2>
          </div>
          <button type="button" className="btn-link font-num whitespace-nowrap shrink-0" onClick={onOpenPicker}>
            Exact Picker →
          </button>
        </div>

        <div className="grid-3" style={{ marginBottom: 10 }}>
          {PORTFOLIO_BUTTONS.map((b) => (
            <button
              key={b.key}
              type="button"
              className={`portfolio-btn ${portfolioKey === b.key ? 'active' : ''}`}
              onClick={() => onPortfolioPreset(b.key)}
            >
              <div className={`font-num font-bold text-11 ${b.titleClass ?? ''}`}>{b.title}</div>
              <div className="text-10 text-slate-400">{b.sub}</div>
            </button>
          ))}
        </div>

        <div className="border-t-line flex flex-col gap-2 text-11">
          <label className="flex items-center gap-2 text-slate-300" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={forceModernRules}
              onChange={(e) => onForceModernChange(e.target.checked)}
            />
            <span>Override all shifts to 2025–26 rules (75 Qs, +4/-1)</span>
          </label>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Marking Scheme:</span>
            <select
              className="field-select font-num"
              style={{ width: 'auto', padding: '3px 8px', fontSize: 11 }}
              value={markingMode}
              onChange={(e) => onMarkingModeChange(e.target.value as MarkingMode)}
              aria-label="Marking scheme"
            >
              <option value="era">Official Era Rule</option>
              <option value="4_-1">Force +4 / -1</option>
              <option value="4_-2">Strict +4 / -2</option>
              <option value="4_0">No Neg +4 / 0</option>
            </select>
          </div>
        </div>
      </section>

      {/* 2. STRATEGY DESK (PAIRED A vs B) */}
      <section className="panel-card">
        <div className="flex items-center justify-between gap-2" style={{ marginBottom: 10 }}>
          <div className="flex items-center gap-1-5">
            <SlidersIcon className={isB ? 'text-cyan' : 'text-emerald'} />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: 0 }}>
              2. Strategy Desk (A vs B)
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="btn btn-xs font-num"
              title="Copy Strategy A settings to Strategy B"
              onClick={onCloneAToB}
            >
              A→B
            </button>
            <button
              type="button"
              className="btn btn-xs font-num text-cyan"
              title="Set Strategy B to same student with Zero Guessing"
              onClick={onResetBBaseline}
            >
              B=NoGuess
            </button>
          </div>
        </div>

        <div className="strat-pill-wrap">
          <button
            type="button"
            className={`strat-pill font-num ${!isB ? 'active-a' : ''}`}
            onClick={() => onEditStratChange('A')}
          >
            {!isB ? '● STRATEGY A (Editing)' : '○ STRATEGY A (Primary)'}
          </button>
          <button
            type="button"
            className={`strat-pill font-num ${isB ? 'active-b' : ''}`}
            onClick={() => onEditStratChange('B')}
          >
            {isB ? '● STRATEGY B (Editing)' : '○ STRATEGY B (Benchmark)'}
          </button>
        </div>

        <div style={{ marginBottom: 11 }}>
          <div className="text-11 text-slate-400" style={{ marginBottom: 4 }}>
            Load Archetype into{' '}
            <span className={`font-num font-bold ${isB ? 'text-cyan' : 'text-emerald'}`}>
              {isB ? 'Strategy B' : 'Strategy A'}
            </span>
            :
          </div>
          <select
            className="field-select"
            value={archetypeKey}
            onChange={(e) => onArchetypeChange(e.target.value)}
            aria-label="Load strategy archetype"
          >
            <option value="custom">— Custom Tuned Profile —</option>
            <option value="grinder99">99%ile Grinder (Balanced PCM + Smart 2-Elim)</option>
            <option value="pure1elim">Pure 1-Option Eliminator (Gambles 3-Opt MCQs)</option>
            <option value="chemHeavy">Chem-Heavy Strategist (80% C, Weak M, C→P→M)</option>
            <option value="egoMaths">Ego-Trapped Maths Lover (6m Bailout, M→P→C)</option>
            <option value="conservative">Conservative Zero-Guess (Solve-or-Skip Only)</option>
            <option value="dynamicQuant">Dynamic EV-Positive Quant (Auto Red-Line)</option>
          </select>
        </div>

        <div className="grid-2" style={{ marginBottom: 11 }}>
          <div>
            <label className="text-11 text-slate-400" style={{ display: 'block', marginBottom: 3 }}>
              Guessing Risk Policy
            </label>
            <select
              className="field-select"
              style={{ fontSize: 11.5 }}
              value={strat.riskPolicy}
              onChange={(e) => onUpdateStrat({ riskPolicy: e.target.value as RiskPolicy })}
              aria-label="Guessing risk policy"
            >
              <option value="conservative">Conservative (No Guess)</option>
              <option value="smart2">Smart 2-Elim Only (50-50)</option>
              <option value="elim1">1-Elim Gambler (2 &amp; 3 Opts)</option>
              <option value="dynamic">Dynamic EV-Positive (Auto)</option>
              <option value="yolo">Full YOLO (All Remaining)</option>
            </select>
          </div>
          <div>
            <label className="text-11 text-slate-400" style={{ display: 'block', marginBottom: 3 }}>
              Subject Attempt Order
            </label>
            <select
              className="field-select font-num"
              style={{ fontSize: 11.5 }}
              value={strat.order}
              onChange={(e) => onUpdateStrat({ order: e.target.value as SubjectOrder })}
              aria-label="Subject attempt order"
            >
              <option value="C,P,M">Chem → Phys → Maths</option>
              <option value="P,C,M">Phys → Chem → Maths</option>
              <option value="P,M,C">Phys → Maths → Chem</option>
              <option value="M,P,C">Maths → Phys → Chem</option>
              <option value="C,M,P">Chem → Maths → Phys</option>
            </select>
          </div>
        </div>

        <div className="sub-box space-y-2" style={{ marginBottom: 12 }}>
          <div className="flex items-center justify-between text-10 font-bold uppercase tracking-wider text-slate-400">
            <span>TCS iON Hall Psychology &amp; Flow</span>
            <span className="font-num text-amber">180 MIN CLOCK</span>
          </div>

          <div>
            <div className="flex justify-between text-11">
              <span className="text-slate-300">Bailout Discipline (Stuck Q Drop)</span>
              <span className="font-num font-semibold text-emerald">{Number(strat.bailout).toFixed(1)} min</span>
            </div>
            <input
              type="range"
              className={isB ? 'slider-b' : ''}
              min={1.5}
              max={6.5}
              step={0.5}
              value={strat.bailout}
              onChange={(e) => onUpdateStrat({ bailout: Number(e.target.value) })}
            />
          </div>

          <div>
            <div className="flex justify-between text-11">
              <span className="text-slate-300">Hour-3 Fatigue Drift (Final 35m)</span>
              <span className="font-num font-semibold text-amber">{strat.fatigue}%</span>
            </div>
            <input
              type="range"
              className={isB ? 'slider-b' : ''}
              min={0}
              max={18}
              step={1}
              value={strat.fatigue}
              onChange={(e) => onUpdateStrat({ fatigue: Number(e.target.value) })}
            />
          </div>

          <div className="grid-2">
            <div>
              <div className="flex justify-between text-11">
                <span className="text-slate-300">Endgame Window</span>
                <span className="font-num font-semibold text-slate-200">{strat.endgame}m</span>
              </div>
              <input
                type="range"
                className={isB ? 'slider-b' : ''}
                min={8}
                max={30}
                step={2}
                value={strat.endgame}
                onChange={(e) => onUpdateStrat({ endgame: Number(e.target.value) })}
              />
            </div>
            <div>
              <div className="flex justify-between text-11">
                <span className="text-slate-300">Sec-B Cherry-Pick</span>
                <span className="font-num font-semibold text-slate-200">{strat.cherryPick}%</span>
              </div>
              <input
                type="range"
                className={isB ? 'slider-b' : ''}
                min={30}
                max={100}
                step={5}
                value={strat.cherryPick}
                onChange={(e) => onUpdateStrat({ cherryPick: Number(e.target.value) })}
              />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between" style={{ marginBottom: 7 }}>
            <span className="text-11 font-bold uppercase tracking-wider text-slate-300">
              Per-Subject Tuning (P / C / M)
            </span>
            <span className="text-10 text-slate-400 font-num">{SUBJ_TRAITS[activeSubjTab].badge}</span>
          </div>

          <div className="grid-3" style={{ marginBottom: 9 }}>
            {(['P', 'C', 'M'] as SubjectKey[]).map((key) => {
              const active = activeSubjTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`subj-tab ${active ? (isB ? 'active-b' : 'active-a') : ''}`}
                  onClick={() => onSubjTabChange(key)}
                >
                  {SUBJ_TRAITS[key].name === 'Mathematics' ? 'Maths' : SUBJ_TRAITS[key].name}
                </button>
              );
            })}
          </div>

          <div className="sub-box space-y-2">
            <div>
              <div className="flex justify-between text-11">
                <span className="text-slate-300">Syllabus Mastery (Base Solve %)</span>
                <span className="font-num font-semibold text-white">{sCfg.mastery}%</span>
              </div>
              <input
                type="range"
                className={isB ? 'slider-b' : ''}
                min={10}
                max={95}
                step={1}
                value={sCfg.mastery}
                onChange={(e) => onUpdateSubj(activeSubjTab, { mastery: Number(e.target.value) })}
              />
            </div>

            <div className="grid-2">
              <div>
                <div className="flex justify-between text-11">
                  <span className="text-slate-300">1-Opt Elim Skill</span>
                  <span className="font-num font-semibold text-cyan">{sCfg.elim1}%</span>
                </div>
                <input
                  type="range"
                  className={isB ? 'slider-b' : ''}
                  min={0}
                  max={95}
                  step={1}
                  value={sCfg.elim1}
                  onChange={(e) => onUpdateSubj(activeSubjTab, { elim1: Number(e.target.value) })}
                />
              </div>
              <div>
                <div className="flex justify-between text-11">
                  <span className="text-slate-300">2-Opt Elim Skill</span>
                  <span className="font-num font-semibold text-emerald">{sCfg.elim2}%</span>
                </div>
                <input
                  type="range"
                  className={isB ? 'slider-b' : ''}
                  min={0}
                  max={85}
                  step={1}
                  value={sCfg.elim2}
                  onChange={(e) => onUpdateSubj(activeSubjTab, { elim2: Number(e.target.value) })}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-11">
                <span className="text-slate-300">Distractor Gravity (False Elim %)</span>
                <span className="font-num font-semibold text-crimson">{sCfg.trap}%</span>
              </div>
              <input
                type="range"
                className={isB ? 'slider-b' : ''}
                min={0}
                max={55}
                step={1}
                value={sCfg.trap}
                onChange={(e) => onUpdateSubj(activeSubjTab, { trap: Number(e.target.value) })}
              />
            </div>

            <div className="grid-2">
              <div>
                <div className="flex justify-between text-11">
                  <span className="text-slate-300">Avg Speed (min/Q)</span>
                  <span className="font-num font-semibold text-slate-200">{Number(sCfg.speed).toFixed(1)}m</span>
                </div>
                <input
                  type="range"
                  className={isB ? 'slider-b' : ''}
                  min={0.8}
                  max={4.8}
                  step={0.1}
                  value={sCfg.speed}
                  onChange={(e) => onUpdateSubj(activeSubjTab, { speed: Number(e.target.value) })}
                />
              </div>
              <div>
                <div className="flex justify-between text-11">
                  <span className="text-slate-300">Silly Mistake %</span>
                  <span className="font-num font-semibold text-amber">{sCfg.silly}%</span>
                </div>
                <input
                  type="range"
                  className={isB ? 'slider-b' : ''}
                  min={1}
                  max={25}
                  step={1}
                  value={sCfg.silly}
                  onChange={(e) => onUpdateSubj(activeSubjTab, { silly: Number(e.target.value) })}
                />
              </div>
            </div>

            <label className="border-t-line flex items-center justify-between gap-2 text-11" style={{ cursor: 'pointer' }}>
              <span className="text-slate-300">{SUBJ_TRAITS[activeSubjTab].trait}</span>
              <input
                type="checkbox"
                checked={!!sCfg.trait}
                onChange={(e) => onUpdateSubj(activeSubjTab, { trait: e.target.checked })}
              />
            </label>
          </div>
        </div>
      </section>
    </aside>
  );
};
