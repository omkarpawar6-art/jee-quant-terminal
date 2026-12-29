import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const mode = process.argv[2] || 'offline';
const targetArg = process.argv[3];
const targetUrl =
  mode === 'offline'
    ? pathToFileURL(resolve(targetArg || 'release/jee-risk-and-score-simulator.html')).href
    : targetArg || 'https://omkarpawar6-art.github.io/jee-risk-and-score-simulator/';

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED [${mode}]: ${msg}`);
}

async function canvasHasInk(page, index = 0) {
  return page.evaluate((idx) => {
    const canvases = document.querySelectorAll('canvas');
    const c = canvases[idx];
    if (!c || c.width === 0 || c.height === 0) return false;
    const ctx = c.getContext('2d');
    if (!ctx) return false;
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    let nonZero = 0;
    for (let i = 3; i < data.length; i += 16) {
      if (data[i] > 10) nonZero++;
      if (nonZero > 40) return true;
    }
    return false;
  }, index);
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const externalRequests = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('request', (req) => {
    const url = req.url();
    if (mode === 'offline' && /^https?:\/\//i.test(url)) {
      externalRequests.push(url);
    }
  });

  const resp = await page.goto(targetUrl, { waitUntil: 'load', timeout: 30000 });
  if (mode === 'live') {
    assert(resp && resp.status() === 200, `Expected HTTP 200, got ${resp ? resp.status() : 'null'}`);
  }

  // Wait for initial Web Worker / fallback backtest to populate KPIs
  await page.waitForFunction(
    () => {
      const txt = document.body.innerText;
      return txt.includes('CRL #') && !txt.includes('Simulating...');
    },
    null,
    { timeout: 25000 },
  );

  const headerText = await page.locator('header').innerText();
  assert(headerText.includes('JEE Risk and Score Simulator'), `Missing header title, got: ${headerText.slice(0, 120)}`);
  assert(headerText.includes('100 Shifts'), `Expected "100 Shifts", got: ${headerText.slice(0, 200)}`);
  assert(headerText.includes('(Modern 2022–26)'), 'Missing "(Modern 2022–26)" preset label');

  const kpiTexts = await page.locator('.kpi-grid .panel-card').allInnerTexts();
  assert(kpiTexts.length === 5, `Expected 5 KPI cards, got ${kpiTexts.length}`);
  assert(kpiTexts.every((t) => /\d/.test(t)), 'One or more KPI cards lack numeric values');

  const meanEvLine = kpiTexts[0].replace(/\s+/g, ' ').trim();
  const meanPctLine = kpiTexts[1].replace(/\s+/g, ' ').trim();
  const targetHitLine = kpiTexts[2].replace(/\s+/g, ' ').trim();
  const guessAlphaLine = kpiTexts[3].replace(/\s+/g, ' ').trim();
  const regretLine = kpiTexts[4].replace(/\s+/g, ' ').trim();

  // Check Overview charts have drawn pixels
  await page.waitForTimeout(250);
  const overviewCanvasCount = await page.locator('canvas').count();
  assert(overviewCanvasCount >= 2, `Expected >=2 canvases on Overview, got ${overviewCanvasCount}`);
  assert(await canvasHasInk(page, 0), 'Overview Score Distribution canvas is blank');
  assert(await canvasHasInk(page, 1), 'Overview Marks Attribution canvas is blank');

  // Red-Line EV Matrix
  await page.getByRole('button', { name: 'Red-Line EV Matrix' }).click();
  await page.waitForSelector('text=Break-Even Sensitivity Curve');
  await page.waitForTimeout(200);
  const redlineRows = await page.locator('tbody tr').count();
  assert(redlineRows === 9, `Expected 9 Red-Line matrix rows, got ${redlineRows}`);
  assert(await canvasHasInk(page, 0), 'Red-Line Sensitivity canvas is blank');

  // Backtest Arena
  await page.getByRole('button', { name: 'Backtest Arena' }).click();
  await page.waitForSelector('text=Head-to-Head Verdict');
  await page.waitForTimeout(200);
  assert(await canvasHasInk(page, 0), 'Arena delta canvas is blank');
  assert(await canvasHasInk(page, 1), 'Arena histogram canvas is blank');

  // Era & Subject Heatmap + drill-down click
  await page.getByRole('button', { name: 'Era & Subject Heatmap' }).click();
  await page.waitForSelector('text=Era × Difficulty Heatmap');
  await page.waitForTimeout(200);
  const firstHeatCell = page.locator('.heatmap-cell:not(.empty)').first();
  await firstHeatCell.click();
  await page.waitForSelector('text=Guess α (A)');
  const drillRows = await page.locator('.sub-box table tbody tr').count();
  assert(drillRows >= 1, 'Heatmap drill-down table did not populate');
  assert(await canvasHasInk(page, 0), 'Heatmap Per-Subject chart is blank');
  const heatCellSample = (await firstHeatCell.innerText()).replace(/\s+/g, ' ').trim();

  // Rank & Cutoff (GEN vs OBC-NCL)
  await page.getByRole('button', { name: 'Rank & Cutoff' }).click();
  await page.waitForSelector('text=Institute Tier Probability');
  await page.waitForTimeout(200);
  const advGen = (await page.locator('.grid-4 .sub-box').nth(2).innerText()).replace(/\s+/g, ' ').trim();
  await page.selectOption('select[aria-label="Category selector"]', 'OBC-NCL');
  await page.waitForTimeout(150);
  const advObc = (await page.locator('.grid-4 .sub-box').nth(2).innerText()).replace(/\s+/g, ' ').trim();
  assert(advGen !== advObc, `Expected Adv qualify % to update for OBC-NCL (GEN=${advGen}, OBC=${advObc})`);
  assert(await canvasHasInk(page, 0), 'Rank curve canvas is blank');

  // Paper-Shock Stress
  await page.getByRole('button', { name: 'Paper-Shock Stress' }).click();
  await page.waitForSelector('text=Ultra-Easy Outlier', { timeout: 20000 });
  await page.waitForTimeout(250);
  assert(await canvasHasInk(page, 0), 'Paper-Shock chart is blank');

  // Exam Tape & Ledger
  await page.getByRole('button', { name: 'Exam Tape & Ledger' }).click();
  await page.waitForSelector('text=Single-Shift Exam Tape:');
  await page.waitForTimeout(200);
  const ledgerRows = await page.locator('.tape-scroll tbody tr').count();
  assert(ledgerRows >= 50, `Expected >=50 ledger rows, got ${ledgerRows}`);
  assert(await canvasHasInk(page, 0), 'Exam Tape equity canvas is blank');

  // Auto-Optimizer Quick sweep + verify leaderboard + Apply to A
  await page.getByRole('button', { name: 'Auto-Optimizer' }).click();
  await page.waitForSelector('text=RUN AUTO-OPTIMIZER');
  await page.getByRole('button', { name: 'RUN AUTO-OPTIMIZER' }).click();
  await page.waitForSelector('text=Apply to A', { timeout: 45000 });
  await page.waitForTimeout(250);
  const optRows = await page.locator('table tbody tr').count();
  assert(optRows === 12, `Expected 12 optimizer leaderboard rows, got ${optRows}`);
  const optWinner = (await page.locator('table tbody tr').first().innerText()).replace(/\s+/g, ' ').trim();
  assert(await canvasHasInk(page, 0), 'Optimizer bar chart is blank');
  await page.getByRole('button', { name: 'Apply to A' }).first().click();
  await page.waitForTimeout(400);

  // Info & Simple Guide
  await page.getByRole('button', { name: 'Info & Simple Guide' }).click();
  await page.waitForSelector('text=Download Offline HTML (GitHub Releases)');
  const dlHref = await page.locator('a:has-text("Download Offline HTML")').getAttribute('href');
  assert(dlHref && dlHref.includes('/releases/latest'), `Unexpected download href: ${dlHref}`);

  assert(externalRequests.length === 0, `Offline build made external requests: ${externalRequests.join(', ')}`);
  assert(pageErrors.length === 0, `Uncaught page errors: ${pageErrors.join(' | ')}`);
  assert(consoleErrors.length === 0, `Console errors: ${consoleErrors.join(' | ')}`);

  await browser.close();

  const summary = [
    `PASS [${mode}]`,
    `EV=${meanEvLine}`,
    `Pct=${meanPctLine}`,
    `Target=${targetHitLine}`,
    `Alpha=${guessAlphaLine}`,
    `Regret=${regretLine}`,
    `Heat=${heatCellSample}`,
    `AdvGEN=${advGen}`,
    `AdvOBC=${advObc}`,
    `Opt#1=${optWinner}`,
    `Ledger=${ledgerRows}rows`,
    `ExtReqs=${externalRequests.length}`,
    `Errors=0`,
  ].join(' | ');

  console.log(summary);
  console.log(`::notice title=E2E Verification (${mode})::${summary}`);
}

run().catch((err) => {
  console.error(err);
  console.log(`::error title=E2E Verification (${mode}) Failed::${err.message}`);
  process.exit(1);
});
