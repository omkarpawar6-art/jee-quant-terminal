import type { ShiftEntry } from '../types/sim';

export function buildSampleCsv(): string {
  return [
    'id,year,label,maxMarks,mcqPerSubj,numOffered,numAttempt,numNeg,m99,diffP,diffC,diffM',
    'CUSTOM-MOCK-1,2026,Custom Mock 1 (Tough),300,20,5,5,1,152,0.62,0.52,0.78',
    'CUSTOM-MOCK-2,2026,Custom Mock 2 (Easy),300,20,5,5,1,205,0.32,0.34,0.55',
  ].join('\n');
}

export function downloadSampleCsv(): void {
  const blob = new Blob([buildSampleCsv()], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'jee_risk_score_simulator_sample_shifts.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export function parseCustomShifts(rawText: string): ShiftEntry[] {
  const trimmed = rawText.trim();
  if (!trimmed) throw new Error('Paste CSV/JSON or upload a file first.');

  let imported: Array<Record<string, unknown>> = [];
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as unknown;
    imported = (Array.isArray(parsed) ? parsed : [parsed]) as Array<Record<string, unknown>>;
  } else {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) throw new Error('CSV must include a header row and at least one data row.');
    const headers = lines[0].split(',').map((h) => h.trim());
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      if (cols.length < 3) continue;
      const obj: Record<string, unknown> = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx];
      });
      imported.push(obj);
    }
  }

  const results: ShiftEntry[] = [];
  imported.forEach((row, idx) => {
    const year = Number(row.year) || 2026;
    const m99 = Number(row.m99) || 175;
    const maxMarks = Number(row.maxMarks) || 300;
    const id = String(row.id || `CUSTOM-${Date.now()}-${idx}`);
    results.push({
      id,
      year,
      session: 'Custom',
      label: String(row.label || id),
      shortLabel: String(row.label || id).slice(0, 14),
      era: 'Custom Import',
      maxMarks,
      mcqPerSubj: Number(row.mcqPerSubj) || 20,
      numOffered: Number(row.numOffered) || 5,
      numAttempt: Number(row.numAttempt) || 5,
      mcqPos: 4,
      mcqNeg: 1,
      numPos: 4,
      numNeg: row.numNeg !== undefined ? Number(row.numNeg) : 1,
      m99,
      m999: Math.min(maxMarks - 8, m99 + 55),
      m95: Math.max(45, m99 - 52),
      m90: Math.max(30, m99 - 80),
      diffP: Number(row.diffP) || 0.48,
      diffC: Number(row.diffC) || 0.45,
      diffM: Number(row.diffM) || 0.68,
      bucket: m99 <= 165 ? 'BRUTAL' : m99 >= 198 ? 'EASY' : 'MODERATE',
      tag: 'Custom',
    });
  });

  if (!results.length) throw new Error('No valid rows parsed.');
  return results;
}
