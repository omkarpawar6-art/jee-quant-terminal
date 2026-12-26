import { CATEGORY_CUTOFFS } from '../data/archetypes';
import type { CategoryCode } from '../types/sim';

export const PCT_BINS = 1000;

export function pctToBin(pct: number): number {
  const clamped = Math.min(99.999, Math.max(0, pct));
  return Math.min(PCT_BINS - 1, Math.floor(clamped * 10));
}

export function pctToCrlRank(pct: number, totalCandidates: number): number {
  const safeTotal = Math.max(1000, totalCandidates);
  const clamped = Math.min(100, Math.max(0.001, pct));
  return Math.max(1, Math.round(((100 - clamped) / 100) * safeTotal));
}

export function formatIndianRank(rank: number): string {
  return `#${Math.round(rank).toLocaleString('en-IN')}`;
}

export function probAtLeastPct(bins: number[], totalExams: number, cutoffPct: number): number {
  if (!totalExams || !bins.length) return 0;
  const startBin = pctToBin(cutoffPct);
  let count = 0;
  for (let i = startBin; i < bins.length; i++) {
    count += bins[i];
  }
  return (count / totalExams) * 100;
}

export interface TierBand {
  key: string;
  label: string;
  minPct: number;
  maxPct: number;
  color: string;
  probA: number;
  probB: number;
}

export function getTierLabel(pct: number, category: CategoryCode): { label: string; colorClass: string } {
  const spec = CATEGORY_CUTOFFS[category];
  if (pct >= spec.topNitCsePct) return { label: 'Top 5 NIT CSE / IIIT-H Tier', colorClass: 'text-emerald' };
  if (pct >= spec.topNitCorePct) return { label: 'Top NITs / IIIT-A/B Tier', colorClass: 'text-cyan' };
  if (pct >= spec.midNitPct) return { label: 'Mid NITs / Core Branches', colorClass: 'text-amber' };
  if (pct >= spec.lowerNitGftiPct) return { label: 'Lower NITs / GFTIs / Adv Qual.', colorClass: 'text-slate-200' };
  if (pct >= spec.advCutoffPct) return { label: 'JEE Adv Qualified / State Tier', colorClass: 'text-slate-300' };
  return { label: 'Below JEE Adv Cutoff', colorClass: 'text-crimson' };
}

export function computeTierDistribution(
  binsA: number[],
  binsB: number[],
  totalExams: number,
  category: CategoryCode,
): TierBand[] {
  const spec = CATEGORY_CUTOFFS[category];
  const bands: Array<{ key: string; label: string; minPct: number; maxPct: number; color: string }> = [
    { key: 'top5', label: `Top 5 NIT CSE (≥${spec.topNitCsePct}%)`, minPct: spec.topNitCsePct, maxPct: 100.1, color: '#10B981' },
    { key: 'topNit', label: `Top NITs / IIITs (${spec.topNitCorePct}–${spec.topNitCsePct}%)`, minPct: spec.topNitCorePct, maxPct: spec.topNitCsePct, color: '#38BDF8' },
    { key: 'midNit', label: `Mid NITs / Core (${spec.midNitPct}–${spec.topNitCorePct}%)`, minPct: spec.midNitPct, maxPct: spec.topNitCorePct, color: '#F59E0B' },
    { key: 'lowerNit', label: `Lower NITs / GFTIs (${spec.lowerNitGftiPct}–${spec.midNitPct}%)`, minPct: spec.lowerNitGftiPct, maxPct: spec.midNitPct, color: '#94A3B8' },
    { key: 'below', label: `Below ${spec.lowerNitGftiPct}%ile`, minPct: 0, maxPct: spec.lowerNitGftiPct, color: '#F43F5E' },
  ];

  const probInRange = (bins: number[], minP: number, maxP: number): number => {
    if (!totalExams || !bins.length) return 0;
    const lo = pctToBin(minP);
    const hi = maxP >= 100 ? bins.length : pctToBin(maxP);
    let cnt = 0;
    for (let i = lo; i < hi; i++) cnt += bins[i];
    return (cnt / totalExams) * 100;
  };

  return bands.map((b) => ({
    ...b,
    probA: probInRange(binsA, b.minPct, b.maxPct),
    probB: probInRange(binsB, b.minPct, b.maxPct),
  }));
}
