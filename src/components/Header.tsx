import React from 'react';
import { PORTFOLIO_LABELS } from '../data/archetypes';
import type { PortfolioKey, WorkerProgress } from '../types/sim';
import { ActivityIcon, HelpIcon, LayersIcon, PlayIcon, UploadIcon } from './Icons';

interface HeaderProps {
  selectedShiftCount: number;
  portfolioKey: PortfolioKey;
  trialsPerShift: number;
  targetPct: number;
  isRunning: boolean;
  progress: WorkerProgress | null;
  onOpenPicker: () => void;
  onTrialsChange: (val: number) => void;
  onTargetPctChange: (val: number) => void;
  onOpenCsv: () => void;
  onOpenGuide: () => void;
  onRun: () => void;
  onCancel: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  selectedShiftCount,
  portfolioKey,
  trialsPerShift,
  targetPct,
  isRunning,
  progress,
  onOpenPicker,
  onTrialsChange,
  onTargetPctChange,
  onOpenCsv,
  onOpenGuide,
  onRun,
  onCancel,
}) => {
  return (
    <header className="top-header">
      <div className="container">
        <div className="flex flex-wrap items-center justify-between gap-2-5">
          <div className="flex items-center gap-2-5">
            <div className="brand-icon">
              <ActivityIcon style={{ width: 17, height: 17 }} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white font-num" style={{ margin: 0 }}>
                  JEE <span className="text-emerald">Risk and Score Simulator</span>
                </h1>
                <span className="badge-chip font-num">2016–2026 ARCHIVE</span>
                <span className="badge-chip badge-offline font-num">100% OFFLINE READY</span>
              </div>
              <div className="text-11 text-slate-400">
                Paired Monte Carlo Risk &amp; Elimination Simulator · 171 Historical Shifts · Web Worker Engine
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn" onClick={onOpenPicker}>
              <LayersIcon className="text-cyan" />
              <span className="font-num font-semibold">
                {selectedShiftCount} Shift{selectedShiftCount === 1 ? '' : 's'}
              </span>
              <span className="text-slate-400 text-11">
                {PORTFOLIO_LABELS[portfolioKey] || '(Custom)'}
              </span>
            </button>

            <div className="ctrl-pill">
              <span className="text-slate-400 text-11">Trials/Shift:</span>
              <select
                className="font-num text-emerald"
                value={trialsPerShift}
                onChange={(e) => onTrialsChange(Number(e.target.value))}
                aria-label="Trials per shift"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={200}>200</option>
                <option value={500}>500</option>
                <option value={1000}>1000</option>
              </select>
            </div>

            <div className="ctrl-pill">
              <span className="text-slate-400 text-11">Target:</span>
              <select
                className="font-num text-amber"
                value={targetPct.toFixed(1)}
                onChange={(e) => onTargetPctChange(Number(e.target.value))}
                aria-label="Target percentile"
              >
                <option value="99.5">99.5 %ile</option>
                <option value="99.0">99.0 %ile</option>
                <option value="98.0">98.0 %ile</option>
                <option value="97.5">97.5 %ile</option>
                <option value="95.0">95.0 %ile</option>
                <option value="93.4">93.4 %ile (Adv)</option>
                <option value="90.0">90.0 %ile</option>
              </select>
            </div>

            <button type="button" className="btn" onClick={onOpenCsv} title="Import custom shift CSV or JSON">
              <UploadIcon className="text-amber" />
              <span>CSV/JSON</span>
            </button>

            <button
              type="button"
              className="btn"
              onClick={onOpenGuide}
              title="Open simple guide explaining all metrics and sliders"
            >
              <HelpIcon className="text-cyan" />
              <span>Guide</span>
            </button>

            {isRunning ? (
              <button type="button" className="btn btn-amber font-num" onClick={onCancel}>
                <span>CANCEL</span>
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={onRun}>
                <PlayIcon />
                <span>RUN BACKTEST</span>
              </button>
            )}
          </div>
        </div>

        {isRunning && progress && (
          <div className="progress-strip">
            <span className="text-11 font-num text-cyan whitespace-nowrap">{progress.label}</span>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${Math.min(100, Math.max(4, progress.pct))}%` }} />
            </div>
            <span className="text-11 font-num text-emerald whitespace-nowrap">{progress.pct}%</span>
          </div>
        )}
      </div>
    </header>
  );
};
