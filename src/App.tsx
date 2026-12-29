import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ARCHETYPES, cloneStrategy, getPresetShiftIds } from './data/archetypes';
import { INITIAL_SHIFT_ARCHIVE } from './data/shifts';
import { backtestRunner, optimizerRunner, shockRunner } from './sim/workerClient';
import type {
  BacktestResult,
  CategoryCode,
  DashTab,
  MarkingMode,
  OptimizerCandidate,
  OptimizerObjective,
  OptimizerResult,
  OptimizerScope,
  OutcomeType,
  PortfolioKey,
  RuleOptions,
  ShiftEntry,
  ShockRegimeResult,
  StrategyConfig,
  SubjectConfig,
  SubjectKey,
  WorkerProgress,
} from './types/sim';
import { clearLocalState, loadLocalState, saveLocalState } from './utils/storage';
import { Header } from './components/Header';
import { KpiStrip } from './components/KpiStrip';
import { Sidebar } from './components/Sidebar';
import { CsvUploadModal, ShiftPickerModal } from './components/Modals';
import { Toast } from './components/Toast';
import {
  AwardIcon,
  BarChartIcon,
  CrosshairIcon,
  FileTextIcon,
  GitCompareIcon,
  GridIcon,
  InfoIcon,
  SlidersIcon,
  SparkIcon,
  ZapIcon,
} from './components/Icons';
import { OverviewTab } from './components/tabs/OverviewTab';
import { RedlineTab } from './components/tabs/RedlineTab';
import { ArenaTab } from './components/tabs/ArenaTab';
import { ShockTab } from './components/tabs/ShockTab';
import { TapeTab } from './components/tabs/TapeTab';
import { HeatmapTab } from './components/tabs/HeatmapTab';
import { OptimizerTab } from './components/tabs/OptimizerTab';
import { RankTab } from './components/tabs/RankTab';
import { GuideTab } from './components/tabs/GuideTab';

const NAV_TABS: Array<{ key: DashTab; label: string; icon: React.ReactNode }> = [
  { key: 'overview', label: 'Overview & Target', icon: <BarChartIcon /> },
  { key: 'redline', label: 'Red-Line EV Matrix', icon: <CrosshairIcon /> },
  { key: 'arena', label: 'Backtest Arena', icon: <GitCompareIcon /> },
  { key: 'heatmap', label: 'Era & Subject Heatmap', icon: <GridIcon /> },
  { key: 'optimizer', label: 'Auto-Optimizer', icon: <SparkIcon /> },
  { key: 'rank', label: 'Rank & Cutoff', icon: <AwardIcon /> },
  { key: 'shock', label: 'Paper-Shock Stress', icon: <ZapIcon /> },
  { key: 'tape', label: 'Exam Tape & Ledger', icon: <FileTextIcon /> },
  { key: 'guide', label: 'Info & Simple Guide', icon: <InfoIcon className="text-cyan" /> },
];

export const App: React.FC = () => {
  const initialSaved = useMemo(() => loadLocalState(), []);

  const [archive, setArchive] = useState<ShiftEntry[]>(INITIAL_SHIFT_ARCHIVE);
  const [portfolioKey, setPortfolioKey] = useState<PortfolioKey>('modern100');
  const [selectedShiftIds, setSelectedShiftIds] = useState<Set<string>>(
    () => new Set(getPresetShiftIds(INITIAL_SHIFT_ARCHIVE, 'modern100')),
  );
  const [trialsPerShift, setTrialsPerShift] = useState<number>(initialSaved?.trialsPerShift || 50);
  const [targetPct, setTargetPct] = useState<number>(initialSaved?.targetPct || 99.0);
  const [forceModernRules, setForceModernRules] = useState<boolean>(false);
  const [markingMode, setMarkingMode] = useState<MarkingMode>('era');

  const [activeEditStrat, setActiveEditStrat] = useState<'A' | 'B'>('A');
  const [activeSubjTab, setActiveSubjTab] = useState<SubjectKey>('P');
  const [archetypeKey, setArchetypeKey] = useState<string>('custom');
  const [stratA, setStratA] = useState<StrategyConfig>(() =>
    initialSaved?.stratA?.subjects ? initialSaved.stratA : cloneStrategy(ARCHETYPES.grinder99),
  );
  const [stratB, setStratB] = useState<StrategyConfig>(() =>
    initialSaved?.stratB?.subjects ? initialSaved.stratB : cloneStrategy(ARCHETYPES.conservative),
  );

  const [activeDashTab, setActiveDashTab] = useState<DashTab>('overview');
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState<boolean>(false);

  const [lastRun, setLastRun] = useState<BacktestResult | null>(null);
  const [isRunningBt, setIsRunningBt] = useState<boolean>(false);
  const [btProgress, setBtProgress] = useState<WorkerProgress | null>(null);

  const [shockResults, setShockResults] = useState<ShockRegimeResult[] | null>(null);
  const [isRunningShock, setIsRunningShock] = useState<boolean>(false);

  const [optObjective, setOptObjective] = useState<OptimizerObjective>('targetHit');
  const [optScope, setOptScope] = useState<OptimizerScope>('quick');
  const [optTrials, setOptTrials] = useState<number>(15);
  const [optResult, setOptResult] = useState<OptimizerResult | null>(null);
  const [isRunningOpt, setIsRunningOpt] = useState<boolean>(false);
  const [optProgress, setOptProgress] = useState<WorkerProgress | null>(null);

  const [totalCandidates, setTotalCandidates] = useState<number>(1475000);
  const [category, setCategory] = useState<CategoryCode>('GEN');

  const [tapeShiftId, setTapeShiftId] = useState<string>('');
  const [tapeSeed, setTapeSeed] = useState<number>(4242);
  const [tapeFilter, setTapeFilter] = useState<'ALL' | OutcomeType>('ALL');

  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [csvOpen, setCsvOpen] = useState<boolean>(false);

  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const mountedRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const rulesOpt = useMemo<RuleOptions>(
    () => ({ forceModernRules, markingMode }),
    [forceModernRules, markingMode],
  );

  const selectedShifts = useMemo(
    () => archive.filter((s) => selectedShiftIds.has(s.id)),
    [archive, selectedShiftIds],
  );

  useEffect(() => {
    if (!selectedShifts.length) return;
    if (!tapeShiftId || !selectedShifts.some((s) => s.id === tapeShiftId)) {
      setTapeShiftId(selectedShifts[0].id);
    }
  }, [selectedShifts, tapeShiftId]);

  const executeBacktest = useCallback(
    (
      shiftsArg: ShiftEntry[],
      trialsArg: number,
      targetArg: number,
      rulesArg: RuleOptions,
      sA: StrategyConfig,
      sB: StrategyConfig,
      notify = false,
    ) => {
      if (!shiftsArg.length) {
        showToast('Select at least 1 shift in the Shift Picker.', true);
        return;
      }
      setIsRunningBt(true);
      setBtProgress({ jobId: 0, label: 'Starting simulation...', done: 0, total: shiftsArg.length, pct: 0 });
      backtestRunner
        .runBacktest(
          {
            shifts: shiftsArg,
            trialsPerShift: trialsArg,
            targetPct: targetArg,
            rulesOpt: rulesArg,
            stratA: sA,
            stratB: sB,
          },
          (p) => setBtProgress(p),
        )
        .then((res) => {
          setLastRun(res);
          setIsRunningBt(false);
          setBtProgress(null);
          saveLocalState({ stratA: sA, stratB: sB, trialsPerShift: trialsArg, targetPct: targetArg });
          if (notify) {
            showToast(`Backtest complete (${res.totalExams.toLocaleString()} exams in ${res.elapsedMs}ms)`);
          }
        })
        .catch((err) => {
          if (err instanceof Error && err.message === 'CANCELLED') return;
          setIsRunningBt(false);
          setBtProgress(null);
          showToast(`Simulation error: ${err instanceof Error ? err.message : String(err)}`, true);
        });
    },
    [showToast],
  );

  // Initial backtest run
  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    executeBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, stratA, stratB, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scheduleBacktest = useCallback(
    (
      nextShifts = selectedShifts,
      nextTrials = trialsPerShift,
      nextTarget = targetPct,
      nextRules = rulesOpt,
      nextA = stratA,
      nextB = stratB,
    ) => {
      if (debounceTimerRef.current !== null) window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = window.setTimeout(() => {
        executeBacktest(nextShifts, nextTrials, nextTarget, nextRules, nextA, nextB, false);
      }, 150);
    },
    [executeBacktest, selectedShifts, trialsPerShift, targetPct, rulesOpt, stratA, stratB],
  );

  const runShock = useCallback(
    (notify = false) => {
      setIsRunningShock(true);
      shockRunner
        .runShock({ archive, targetPct, rulesOpt, stratA, stratB })
        .then((res) => {
          setShockResults(res);
          setIsRunningShock(false);
          if (notify) showToast('Stress test complete across 4 canonical regimes');
        })
        .catch((err) => {
          if (err instanceof Error && err.message === 'CANCELLED') return;
          setIsRunningShock(false);
          showToast(`Stress test error: ${err instanceof Error ? err.message : String(err)}`, true);
        });
    },
    [archive, targetPct, rulesOpt, stratA, stratB, showToast],
  );

  const runOptimizer = useCallback(() => {
    if (!selectedShifts.length) {
      showToast('Select at least 1 shift before optimizing.', true);
      return;
    }
    setIsRunningOpt(true);
    setOptProgress({ jobId: 0, label: 'Preparing paired paper decks...', done: 0, total: 100, pct: 0 });
    optimizerRunner
      .runOptimizer(
        {
          shifts: selectedShifts,
          trialsPerShift: optTrials,
          targetPct,
          rulesOpt,
          baseStratA: stratA,
          objective: optObjective,
          scope: optScope,
        },
        (p) => setOptProgress(p),
      )
      .then((res) => {
        setOptResult(res);
        setIsRunningOpt(false);
        setOptProgress(null);
        showToast(`Swept ${res.combosTested} combos in ${res.elapsedMs}ms`);
      })
      .catch((err) => {
        if (err instanceof Error && err.message === 'CANCELLED') return;
        setIsRunningOpt(false);
        setOptProgress(null);
        showToast(`Optimizer error: ${err instanceof Error ? err.message : String(err)}`, true);
      });
  }, [selectedShifts, optTrials, targetPct, rulesOpt, stratA, optObjective, optScope, showToast]);

  const handleCancelBacktest = () => {
    backtestRunner.cancel();
    setIsRunningBt(false);
    setBtProgress(null);
    showToast('Backtest cancelled');
  };

  const handleCancelOptimizer = () => {
    optimizerRunner.cancel();
    setIsRunningOpt(false);
    setOptProgress(null);
    showToast('Optimizer sweep cancelled');
  };

  const handlePortfolioPreset = (key: PortfolioKey) => {
    setPortfolioKey(key);
    const ids = new Set(getPresetShiftIds(archive, key));
    setSelectedShiftIds(ids);
    const nextShifts = archive.filter((s) => ids.has(s.id));
    executeBacktest(nextShifts, trialsPerShift, targetPct, rulesOpt, stratA, stratB, false);
  };

  const handleTrialsChange = (val: number) => {
    setTrialsPerShift(val);
    executeBacktest(selectedShifts, val, targetPct, rulesOpt, stratA, stratB, false);
  };

  const handleTargetPctChange = (val: number) => {
    setTargetPct(val);
    executeBacktest(selectedShifts, trialsPerShift, val, rulesOpt, stratA, stratB, false);
  };

  const handleForceModernChange = (checked: boolean) => {
    setForceModernRules(checked);
    const nextRules: RuleOptions = { forceModernRules: checked, markingMode };
    executeBacktest(selectedShifts, trialsPerShift, targetPct, nextRules, stratA, stratB, false);
  };

  const handleMarkingModeChange = (mode: MarkingMode) => {
    setMarkingMode(mode);
    const nextRules: RuleOptions = { forceModernRules, markingMode: mode };
    executeBacktest(selectedShifts, trialsPerShift, targetPct, nextRules, stratA, stratB, false);
  };

  const handleUpdateStrat = (patch: Partial<StrategyConfig>) => {
    if (activeEditStrat === 'A') {
      const nextA = { ...stratA, ...patch };
      setStratA(nextA);
      scheduleBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, nextA, stratB);
    } else {
      const nextB = { ...stratB, ...patch };
      setStratB(nextB);
      scheduleBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, stratA, nextB);
    }
  };

  const handleUpdateSubj = (subj: SubjectKey, patch: Partial<SubjectConfig>) => {
    if (activeEditStrat === 'A') {
      const nextA: StrategyConfig = {
        ...stratA,
        subjects: { ...stratA.subjects, [subj]: { ...stratA.subjects[subj], ...patch } },
      };
      setStratA(nextA);
      scheduleBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, nextA, stratB);
    } else {
      const nextB: StrategyConfig = {
        ...stratB,
        subjects: { ...stratB.subjects, [subj]: { ...stratB.subjects[subj], ...patch } },
      };
      setStratB(nextB);
      scheduleBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, stratA, nextB);
    }
  };

  const handleArchetypeChange = (key: string) => {
    setArchetypeKey(key);
    if (key === 'custom' || !ARCHETYPES[key]) return;
    const cloned = cloneStrategy(ARCHETYPES[key]);
    if (activeEditStrat === 'A') {
      setStratA(cloned);
      executeBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, cloned, stratB, false);
    } else {
      setStratB(cloned);
      executeBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, stratA, cloned, false);
    }
    showToast(`Loaded archetype into Strategy ${activeEditStrat}`);
  };

  const handleCloneAToB = () => {
    const nextB = cloneStrategy(stratA);
    setStratB(nextB);
    executeBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, stratA, nextB, false);
    showToast('Cloned Strategy A → Strategy B');
  };

  const handleResetBBaseline = () => {
    const nextB = cloneStrategy(stratA);
    nextB.riskPolicy = 'conservative';
    setStratB(nextB);
    executeBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, stratA, nextB, false);
    showToast('Strategy B set to Conservative (No-Guess) Baseline');
  };

  const handleApplyOptimized = (candidate: OptimizerCandidate) => {
    const nextA = cloneStrategy(stratA);
    nextA.riskPolicy = candidate.riskPolicy;
    nextA.order = candidate.order;
    nextA.bailout = candidate.bailout;
    nextA.endgame = candidate.endgame;
    setStratA(nextA);
    setArchetypeKey('custom');
    executeBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, nextA, stratB, true);
    showToast(`Applied #1 config (${candidate.riskPolicy}, ${candidate.order}) to Strategy A`);
  };

  const handleResetSavedSettings = () => {
    clearLocalState();
    const defA = cloneStrategy(ARCHETYPES.grinder99);
    const defB = cloneStrategy(ARCHETYPES.conservative);
    setStratA(defA);
    setStratB(defB);
    setTrialsPerShift(50);
    setTargetPct(99.0);
    setArchetypeKey('custom');
    executeBacktest(selectedShifts, 50, 99.0, rulesOpt, defA, defB, false);
    showToast('Reset local settings to default');
  };

  const handleTabSwitch = (tab: DashTab) => {
    setActiveDashTab(tab);
    if (tab === 'shock') {
      runShock(false);
    }
  };

  const handleImportCsv = (imported: ShiftEntry[]) => {
    const nextArchive = [...imported, ...archive];
    const ids = new Set(imported.map((s) => s.id));
    setArchive(nextArchive);
    setSelectedShiftIds(ids);
    setPortfolioKey('custom');
    setCsvOpen(false);
    executeBacktest(imported, trialsPerShift, targetPct, rulesOpt, stratA, stratB, false);
    showToast(`Imported & selected ${imported.length} custom shift(s)!`);
  };

  const sampleShift = selectedShifts[0] || archive[0];

  return (
    <>
      <Header
        selectedShiftCount={selectedShiftIds.size}
        portfolioKey={portfolioKey}
        trialsPerShift={trialsPerShift}
        targetPct={targetPct}
        isRunning={isRunningBt}
        progress={btProgress}
        onOpenPicker={() => setPickerOpen(true)}
        onTrialsChange={handleTrialsChange}
        onTargetPctChange={handleTargetPctChange}
        onOpenCsv={() => setCsvOpen(true)}
        onOpenGuide={() => handleTabSwitch('guide')}
        onRun={() => executeBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, stratA, stratB, true)}
        onCancel={handleCancelBacktest}
      />

      <button
        type="button"
        className="btn mobile-controls-toggle font-num"
        onClick={() => setSidebarOpenMobile((prev) => !prev)}
      >
        <SlidersIcon className="text-emerald" />
        <span>{sidebarOpenMobile ? 'Hide Strategy Controls' : 'Show Strategy & Portfolio Controls'}</span>
      </button>

      <div className="container workspace-grid flex-1">
        <Sidebar
          className={sidebarOpenMobile ? '' : 'sidebar-hidden-mobile'}
          portfolioKey={portfolioKey}
          forceModernRules={forceModernRules}
          markingMode={markingMode}
          activeEditStrat={activeEditStrat}
          activeSubjTab={activeSubjTab}
          archetypeKey={archetypeKey}
          strat={activeEditStrat === 'A' ? stratA : stratB}
          onPortfolioPreset={handlePortfolioPreset}
          onOpenPicker={() => setPickerOpen(true)}
          onForceModernChange={handleForceModernChange}
          onMarkingModeChange={handleMarkingModeChange}
          onEditStratChange={(which) => {
            setActiveEditStrat(which);
            setArchetypeKey('custom');
          }}
          onCloneAToB={handleCloneAToB}
          onResetBBaseline={handleResetBBaseline}
          onArchetypeChange={handleArchetypeChange}
          onUpdateStrat={handleUpdateStrat}
          onSubjTabChange={setActiveSubjTab}
          onUpdateSubj={handleUpdateSubj}
        />

        <main className="flex flex-col gap-3-5 min-w-0">
          <KpiStrip lastRun={lastRun} targetPct={targetPct} totalCandidates={totalCandidates} />

          <nav className="dash-nav" aria-label="Dashboard tabs">
            {NAV_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                className={`dash-tab ${activeDashTab === t.key ? 'active' : ''}`}
                onClick={() => handleTabSwitch(t.key)}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </nav>

          {activeDashTab === 'overview' && <OverviewTab lastRun={lastRun} targetPct={targetPct} />}
          {activeDashTab === 'redline' && (
            <RedlineTab stratA={stratA} sampleShift={sampleShift} rulesOpt={rulesOpt} />
          )}
          {activeDashTab === 'arena' && <ArenaTab lastRun={lastRun} />}
          {activeDashTab === 'heatmap' && <HeatmapTab lastRun={lastRun} />}
          {activeDashTab === 'optimizer' && (
            <OptimizerTab
              objective={optObjective}
              scope={optScope}
              sweepTrials={optTrials}
              targetPct={targetPct}
              isRunning={isRunningOpt}
              progress={optProgress}
              result={optResult}
              onObjectiveChange={setOptObjective}
              onScopeChange={setOptScope}
              onSweepTrialsChange={setOptTrials}
              onRun={runOptimizer}
              onCancel={handleCancelOptimizer}
              onApplyCandidate={handleApplyOptimized}
            />
          )}
          {activeDashTab === 'rank' && (
            <RankTab
              lastRun={lastRun}
              totalCandidates={totalCandidates}
              category={category}
              onCandidatesChange={setTotalCandidates}
              onCategoryChange={setCategory}
            />
          )}
          {activeDashTab === 'shock' && (
            <ShockTab
              results={shockResults}
              targetPct={targetPct}
              isRunning={isRunningShock}
              onRunShock={() => runShock(true)}
            />
          )}
          {activeDashTab === 'tape' && (
            <TapeTab
              shifts={selectedShifts}
              tapeShiftId={tapeShiftId}
              tapeSeed={tapeSeed}
              tapeFilter={tapeFilter}
              rulesOpt={rulesOpt}
              stratA={stratA}
              stratB={stratB}
              onShiftChange={setTapeShiftId}
              onNewSeed={() => setTapeSeed(Math.floor(Math.random() * 90000) + 10000)}
              onFilterChange={setTapeFilter}
            />
          )}
          {activeDashTab === 'guide' && <GuideTab onResetSavedSettings={handleResetSavedSettings} />}
        </main>
      </div>

      <footer className="terminal-footer">
        <div className="container flex flex-wrap items-center justify-between gap-2 font-num">
          <span>JEE Risk and Score Simulator · MIT License · 100% Client-Side &amp; Offline Ready</span>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://github.com/omkarpawar6-art/jee-risk-and-score-simulator"
              target="_blank"
              rel="noreferrer"
            >
              GitHub Repo
            </a>
            <a
              href="https://github.com/omkarpawar6-art/jee-risk-and-score-simulator/releases/latest"
              target="_blank"
              rel="noreferrer"
            >
              Download Standalone HTML
            </a>
          </div>
        </div>
      </footer>

      <ShiftPickerModal
        open={pickerOpen}
        archive={archive}
        selectedIds={selectedShiftIds}
        onToggleShift={(id) => {
          const next = new Set(selectedShiftIds);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          setSelectedShiftIds(next);
          setPortfolioKey('custom');
        }}
        onSelectIds={(ids) => {
          const next = new Set(selectedShiftIds);
          ids.forEach((id) => next.add(id));
          setSelectedShiftIds(next);
          setPortfolioKey('custom');
        }}
        onClearAll={() => {
          setSelectedShiftIds(new Set());
          setPortfolioKey('custom');
        }}
        onClose={() => setPickerOpen(false)}
        onApply={() => {
          if (!selectedShiftIds.size) {
            showToast('Pick at least 1 shift before applying.', true);
            return;
          }
          setPickerOpen(false);
          executeBacktest(selectedShifts, trialsPerShift, targetPct, rulesOpt, stratA, stratB, false);
        }}
      />

      <CsvUploadModal open={csvOpen} onClose={() => setCsvOpen(false)} onImport={handleImportCsv} />

      <Toast message={toast?.msg ?? null} isError={toast?.isError ?? false} />
    </>
  );
};

export default App;
