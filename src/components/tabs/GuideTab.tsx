import React from 'react';
import { DownloadIcon } from '../Icons';

interface GuideTabProps {
  onResetSavedSettings: () => void;
}

export const GuideTab: React.FC<GuideTabProps> = ({ onResetSavedSettings }) => {
  return (
    <div className="space-y-3-5 tab-fade">
      <section className="panel-card glow-emerald">
        <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 8 }}>
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald" style={{ margin: 0 }}>
            Runs Locally on Any Device (Zero Internet Required)
          </h3>
          <span className="pill pill-emerald font-num">STANDALONE SOFTWARE</span>
        </div>
        <p className="text-xs text-slate-300" style={{ margin: '0 0 10px', lineHeight: 1.55 }}>
          This simulator is a <strong>100% self-contained single-file app</strong> with zero external servers, zero CDN
          downloads, and zero installation. Save <code>jee-risk-and-score-simulator.html</code> onto any Windows PC, Mac, Linux
          laptop, Chromebook, iPad, or phone and double-click it to open in any browser—it runs completely offline with
          a non-blocking Web Worker (and automatic main-thread fallback) and saves your Strategy A &amp; B settings
          locally on your device.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <a
            className="btn btn-xs btn-cyan font-num"
            href="https://github.com/omkarpawar6-art/jee-risk-and-score-simulator/releases/latest"
            target="_blank"
            rel="noreferrer"
          >
            <DownloadIcon />
            <span>Download Offline HTML (GitHub Releases)</span>
          </a>
          <button type="button" className="btn btn-xs font-num text-amber" onClick={onResetSavedSettings}>
            Reset Saved Local Settings
          </button>
          <span className="text-11 text-slate-400 font-num">Local storage auto-save is active.</span>
        </div>
      </section>

      <section className="panel-card">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: '0 0 10px' }}>
          1. What Every Top Metric Means (In Simple Words)
        </h3>
        <div className="guide-grid">
          <div className="guide-item">
            <h4 className="text-emerald">Mean Score EV (Expected Value)</h4>
            <p>
              Your average raw score across thousands of simulated JEE papers. The small <strong>+ / −</strong> number
              next to it shows how many extra marks Strategy A gains (or loses) compared to Strategy B on the exact
              same papers.
            </p>
          </div>
          <div className="guide-item">
            <h4 className="text-white">Mean Percentile</h4>
            <p>
              Because easy shifts need ~200+ marks for 99%ile while tough shifts need ~148–160, raw marks alone can
              mislead. Mean Percentile converts every simulated paper using that shift&apos;s actual difficulty curve.
            </p>
          </div>
          <div className="guide-item">
            <h4 className="text-amber">P(Hit Target %ile)</h4>
            <p>
              Your percentage chance of crossing the goal you picked in the top bar (e.g., <strong>99.0%ile</strong> or
              the <strong>93.4%ile</strong> JEE Advanced cutoff). If Strategy A raises this number over Strategy B, your
              risk-taking is actually helping your goal.
            </p>
          </div>
          <div className="guide-item">
            <h4 className="text-cyan">Guessing Alpha (Marks)</h4>
            <p>
              Pure profit or loss strictly from your guessed MCQs—ignoring questions you solved normally. Positive
              Guessing Alpha means your option-elimination guessing is adding real marks; negative means traps are
              eating your score.
            </p>
          </div>
          <div className="guide-item">
            <h4 className="text-crimson">Gambling Regret (%)</h4>
            <p>
              The percentage of papers where guessing ended up scoring <strong>lower</strong> than leaving those same
              questions blank. Even a positive-EV strategy has some regret—this tells you how often bad luck will sting
              on exam day.
            </p>
          </div>
          <div className="guide-item">
            <h4 className="text-emerald">A Beats B (Win Rate %)</h4>
            <p>
              Because Strategy A and B take the <strong>exact same papers with identical random rolls</strong> (paired
              Monte Carlo), Win Rate tells you what percentage of exams Strategy A finishes strictly ahead of Strategy B.
            </p>
          </div>
        </div>
      </section>

      <section className="panel-card">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: '0 0 10px' }}>
          2. How Every Tuning Control Works
        </h3>
        <div className="guide-grid">
          <div className="guide-item">
            <h4>Syllabus Mastery (Base Solve %)</h4>
            <p>
              How much of that subject you can genuinely solve without guessing. Easy questions get a natural boost
              above this number, while Tough questions are harder to solve than your base mastery.
            </p>
          </div>
          <div className="guide-item">
            <h4>1-Opt &amp; 2-Opt Elimination Skill</h4>
            <p>
              When you <em>cannot</em> solve an MCQ, how often you can cross out 1 wrong option (leaving 3) or 2 wrong
              options (leaving a 50–50 choice). Set these higher in subjects like Chemistry where you can spot wrong
              facts fast.
            </p>
          </div>
          <div className="guide-item">
            <h4 className="text-crimson">Distractor Gravity (False Elim %)</h4>
            <p>
              <strong>The most important realism slider.</strong> When you think you eliminated a wrong option, this is
              the chance you accidentally crossed out the <em>correct</em> answer because of an NTA trap (sign error,
              missing factor of 2, NCERT exception). On +4/−1 MCQs, 1-option elimination turns negative EV above{' '}
              <strong>40%</strong> trap rate, and 2-option elimination turns negative above <strong>60%</strong>.
            </p>
          </div>
          <div className="guide-item">
            <h4>Bailout Discipline (Stuck Q Drop)</h4>
            <p>
              How many minutes you waste on a stubborn question before letting it go. Disciplined toppers bail out in{' '}
              <strong>2.0–3.0 min</strong>; getting ego-trapped for <strong>5–6 min</strong> starves easy questions
              later in the paper and causes timeouts.
            </p>
          </div>
          <div className="guide-item">
            <h4>Hour-3 Fatigue Drift (Final 35m)</h4>
            <p>
              Realistic mental tiredness in the last 35 minutes of the 3-hour exam—slightly increases silly calculation
              slips and false eliminations when you&apos;re rushing against the clock.
            </p>
          </div>
          <div className="guide-item">
            <h4>Endgame Window &amp; Sec-B Cherry-Pick</h4>
            <p>
              <strong>Endgame Window</strong> reserves the final 10–30 minutes to revisit marked MCQs and execute your
              guessing policy. <strong>Sec-B Cherry-Pick</strong> controls how well you pick the easiest 5 out of 10
              numericals in 2021–2024 pattern shifts.
            </p>
          </div>
        </div>
      </section>

      <section className="panel-card">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200" style={{ margin: '0 0 10px' }}>
          3. Guessing Policies &amp; Dashboard Tabs
        </h3>
        <div className="guide-grid">
          <div className="guide-item">
            <h4>The 5 Risk Policies</h4>
            <p>
              <strong>Conservative:</strong> Never guesses MCQs (best baseline for Strategy B).
              <br />
              <strong>Smart 2-Elim Only:</strong> Only gambles on 50–50 questions.
              <br />
              <strong>1-Elim Gambler:</strong> Gambles whenever ≥1 option is ruled out (3-way &amp; 2-way).
              <br />
              <strong>Dynamic EV-Positive:</strong> Checks the live math per question and only guesses when EV &gt;
              +0.08.
              <br />
              <strong>Full YOLO:</strong> Attempts every remaining MCQ before time runs out.
            </p>
          </div>
          <div className="guide-item">
            <h4>What Each Tab Shows</h4>
            <p>
              <strong>Overview &amp; Target:</strong> Score bell curves &amp; cutoff hit probabilities.
              <br />
              <strong>Red-Line EV Matrix:</strong> Exact math table telling you TAKE / BORDERLINE / SKIP per subject.
              <br />
              <strong>Backtest Arena:</strong> Shift-by-shift head-to-head bars showing A minus B.
              <br />
              <strong>Paper-Shock Stress:</strong> Tests your plan on extreme shifts (27 Jan 2024 S1 vs 28 Jan 2025 S1).
              <br />
              <strong>Exam Tape &amp; Ledger:</strong> Question-by-question replay of a single 180-min exam.
              <br />
              <strong>Era &amp; Subject Heatmap:</strong> Year × difficulty win/loss map &amp; P/C/M marks breakdown.
              <br />
              <strong>Auto-Optimizer:</strong> Sweeps policy, order, bailout &amp; endgame to tune Strategy A.
              <br />
              <strong>Rank &amp; Cutoff:</strong> CRL rank estimates, JEE Adv odds &amp; NIT/IIIT tier bands.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
