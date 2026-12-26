import React, { useMemo, useState } from 'react';
import type { ShiftEntry } from '../types/sim';
import { downloadSampleCsv, parseCustomShifts } from '../utils/csv';

interface ShiftPickerModalProps {
  open: boolean;
  archive: ShiftEntry[];
  selectedIds: Set<string>;
  onToggleShift: (id: string) => void;
  onSelectIds: (ids: string[]) => void;
  onClearAll: () => void;
  onClose: () => void;
  onApply: () => void;
}

export const ShiftPickerModal: React.FC<ShiftPickerModalProps> = ({
  open,
  archive,
  selectedIds,
  onToggleShift,
  onSelectIds,
  onClearAll,
  onClose,
  onApply,
}) => {
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('ALL');

  const years = useMemo(() => {
    const counts = new Map<number, number>();
    archive.forEach((s) => counts.set(s.year, (counts.get(s.year) ?? 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => b[0] - a[0]);
  }, [archive]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return archive.filter((s) => {
      if (year !== 'ALL' && String(s.year) !== year) return false;
      if (q && !`${s.label} ${s.era} ${s.bucket} ${s.tag}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [archive, search, year]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Exact Shift Archive Picker">
      <div className="panel-card modal-box">
        <div className="modal-head">
          <div>
            <h3 className="text-sm font-bold text-white font-num" style={{ margin: 0 }}>
              EXACT SHIFT ARCHIVE PICKER (2016–2026 · {archive.length} SHIFTS)
            </h3>
            <div className="text-11 text-slate-400">
              Select any combination of exact dates, shifts, or eras to build your backtest portfolio
            </div>
          </div>
          <button type="button" className="btn btn-xs" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div
          style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', background: 'rgba(7,11,18,0.6)' }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search date, year, e.g. 27 Jan, 2026, brutal..."
            className="field-input flex-1"
            style={{ minWidth: 180 }}
          />
          <select
            className="field-select font-num"
            style={{ width: 'auto' }}
            value={year}
            onChange={(e) => setYear(e.target.value)}
          >
            <option value="ALL">All Years (2016–26)</option>
            {years.map(([yr, cnt]) => (
              <option key={yr} value={String(yr)}>
                {yr} ({cnt})
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-xs font-num pill-emerald"
            onClick={() => onSelectIds(filtered.map((s) => s.id))}
          >
            Select Filtered
          </button>
          <button type="button" className="btn btn-xs font-num pill-crimson" onClick={onClearAll}>
            Clear All
          </button>
        </div>

        <div className="modal-body">
          <div className="picker-grid">
            {filtered.map((s) => {
              const checked = selectedIds.has(s.id);
              const bCol = s.bucket === 'BRUTAL' ? 'text-crimson' : s.bucket === 'EASY' ? 'text-amber' : 'text-slate-400';
              return (
                <label
                  key={s.id}
                  className="flex items-start gap-2"
                  style={{
                    padding: 8,
                    borderRadius: 8,
                    border: `1px solid ${checked ? 'rgba(16,185,129,0.5)' : 'var(--border)'}`,
                    background: checked ? 'rgba(16,185,129,0.09)' : 'rgba(7,11,18,0.7)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleShift(s.id)}
                    style={{ marginTop: 2 }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-num font-bold text-slate-100 truncate">{s.label}</span>
                      <span className={`text-10 font-num ${bCol}`}>99%={s.m99}</span>
                    </div>
                    <div className="text-10 text-slate-400 truncate">
                      {s.era} · Max {s.maxMarks}
                      {s.tag ? ` · ${s.tag}` : ''}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        <div className="modal-foot">
          <span className="text-xs font-num text-slate-300">
            Selected: <strong className="text-emerald">{selectedIds.size}</strong> shifts
          </span>
          <button type="button" className="btn btn-primary" onClick={onApply}>
            APPLY &amp; RUN BACKTEST
          </button>
        </div>
      </div>
    </div>
  );
};

interface CsvUploadModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (shifts: ShiftEntry[]) => void;
}

export const CsvUploadModal: React.FC<CsvUploadModalProps> = ({ open, onClose, onImport }) => {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');

  if (!open) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setText(String(ev.target?.result ?? ''));
      setStatus(`Loaded file: ${file.name}`);
    };
    reader.readAsText(file);
  };

  const handleImport = () => {
    try {
      const parsed = parseCustomShifts(text);
      setStatus('');
      setText('');
      onImport(parsed);
    } catch (err) {
      setStatus(`Parse error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Custom CSV or JSON Uploader">
      <div className="panel-card modal-box modal-box-sm">
        <div className="modal-head">
          <div>
            <h3 className="text-sm font-bold text-white font-num" style={{ margin: 0 }}>
              CUSTOM SHIFT / ANSWER-KEY UPLOADER (CSV / JSON)
            </h3>
            <div className="text-11 text-slate-400">
              Import your own NTA shift metadata or custom mock test profiles offline
            </div>
          </div>
          <button type="button" className="btn btn-xs" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="modal-body space-y-3 text-xs">
          <div className="sub-box text-slate-300">
            <div className="font-semibold text-amber" style={{ marginBottom: 4 }}>
              Supported CSV Columns (Shift Metadata):
            </div>
            <code className="text-11 text-cyan font-num" style={{ display: 'block', wordBreak: 'break-all' }}>
              id,year,label,maxMarks,mcqPerSubj,numOffered,numAttempt,numNeg,m99,diffP,diffC,diffM
            </code>
            <div className="text-11 text-slate-400" style={{ marginTop: 4 }}>
              Or paste/upload a JSON array of shift objects with the same keys.
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="btn" style={{ cursor: 'pointer' }}>
              <span>Choose CSV / JSON File</span>
              <input type="file" accept=".csv,.json,.txt" className="hidden" onChange={handleFile} />
            </label>
            <button type="button" className="btn text-emerald" onClick={downloadSampleCsv}>
              Download Sample CSV
            </button>
          </div>

          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Or paste CSV / JSON directly here..."
            className="field-textarea font-num text-11"
          />
          {status && <div className="text-11 font-num text-slate-300">{status}</div>}
        </div>

        <div className="modal-foot justify-end">
          <button type="button" className="btn btn-primary" onClick={handleImport}>
            IMPORT &amp; SELECT SHIFTS
          </button>
        </div>
      </div>
    </div>
  );
};
