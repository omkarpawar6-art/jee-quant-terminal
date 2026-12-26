import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface ChartDataset {
  label: string;
  data: number[];
  color?: string;
  colors?: string[];
  width?: number;
  dash?: number[];
  fill?: boolean;
  fillColor?: string;
  points?: boolean;
}

export interface VerticalMarker {
  index: number;
  label: string;
  color: string;
}

export interface ChartConfig {
  type: 'bar' | 'groupedBar' | 'line';
  labels: string[];
  datasets: ChartDataset[];
  yMin?: number;
  yMax?: number;
  yFormat?: (val: number) => string;
  rotateX?: boolean;
  vMarkers?: VerticalMarker[];
  leftPad?: number;
}

interface CanvasChartProps {
  config: ChartConfig;
  heightClass?: string;
}

interface TooltipState {
  visible: boolean;
  x: number;
  label: string;
  rows: Array<{ label: string; value: string; color: string }>;
}

export const CanvasChart: React.FC<CanvasChartProps> = ({ config, heightClass = 'h-240' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const geomRef = useRef<{ w: number; plotW: number; padLeft: number; padRight: number; slotW: number; n: number } | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState>({ visible: false, x: 0, label: '', rows: [] });

  const draw = useCallback(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(140, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = {
      top: 16,
      right: 14,
      bottom: config.rotateX ? 48 : 30,
      left: config.leftPad ?? 48,
    };
    const plotW = Math.max(40, w - pad.left - pad.right);
    const plotH = Math.max(40, h - pad.top - pad.bottom);

    ctx.clearRect(0, 0, w, h);

    const allVals: number[] = [];
    config.datasets.forEach((ds) =>
      ds.data.forEach((v) => {
        if (Number.isFinite(v)) allVals.push(v);
      }),
    );
    let yMin = config.yMin !== undefined ? config.yMin : Math.min(0, ...allVals);
    let yMax = config.yMax !== undefined ? config.yMax : Math.max(1, ...allVals);
    if (yMax <= yMin) yMax = yMin + 1;
    const yRange = yMax - yMin;
    const yToPx = (v: number) => pad.top + plotH - ((v - yMin) / yRange) * plotH;

    const ticks = 5;
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= ticks; i++) {
      const val = yMin + (yRange * i) / ticks;
      const py = yToPx(val);
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(w - pad.right, py);
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      const lbl = config.yFormat
        ? config.yFormat(val)
        : Math.abs(val) >= 10
          ? val.toFixed(0)
          : val.toFixed(1);
      ctx.fillText(lbl, pad.left - 6, py);
    }

    if (yMin < 0 && yMax > 0) {
      const zy = yToPx(0);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pad.left, zy);
      ctx.lineTo(w - pad.right, zy);
      ctx.stroke();
    }

    const labels = config.labels || [];
    const n = labels.length || 1;
    const slotW = plotW / n;
    geomRef.current = { w, plotW, padLeft: pad.left, padRight: pad.right, slotW, n };

    if (config.type === 'bar' || config.type === 'groupedBar') {
      const dsCount = config.datasets.length;
      const groupPad = Math.max(2, slotW * 0.16);
      const barW = Math.max(2, (slotW - groupPad) / dsCount);
      const zeroY = yToPx(Math.max(yMin, Math.min(yMax, 0)));

      config.datasets.forEach((ds, dIdx) => {
        ds.data.forEach((val, i) => {
          const x = pad.left + i * slotW + groupPad / 2 + dIdx * barW;
          const yVal = yToPx(val);
          const topY = Math.min(yVal, zeroY);
          const barH = Math.max(1, Math.abs(zeroY - yVal));
          ctx.fillStyle = ds.colors ? ds.colors[i] : ds.color || '#10B981';
          ctx.fillRect(x, topY, Math.max(1.5, barW - 1), barH);
        });
      });
    } else if (config.type === 'line') {
      const xToPx = (i: number) => (n <= 1 ? pad.left + plotW / 2 : pad.left + (i / (n - 1)) * plotW);
      config.datasets.forEach((ds) => {
        if (ds.fill && ds.data.length > 0) {
          ctx.beginPath();
          ds.data.forEach((val, i) => {
            const x = xToPx(i);
            const y = yToPx(val);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.lineTo(xToPx(ds.data.length - 1), yToPx(Math.max(yMin, 0)));
          ctx.lineTo(xToPx(0), yToPx(Math.max(yMin, 0)));
          ctx.closePath();
          ctx.fillStyle = ds.fillColor || 'rgba(16,185,129,0.12)';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.strokeStyle = ds.color || '#10B981';
        ctx.lineWidth = ds.width || 2;
        ctx.setLineDash(ds.dash || []);
        ds.data.forEach((val, i) => {
          const x = xToPx(i);
          const y = yToPx(val);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
        if (ds.points) {
          ctx.fillStyle = ds.color || '#10B981';
          ds.data.forEach((val, i) => {
            ctx.beginPath();
            ctx.arc(xToPx(i), yToPx(val), 2.6, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      });

      if (config.vMarkers && config.vMarkers.length > 0) {
        config.vMarkers.forEach((m) => {
          const mx = xToPx(Math.min(n - 1, Math.max(0, m.index)));
          ctx.save();
          ctx.strokeStyle = m.color;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(mx, pad.top);
          ctx.lineTo(mx, h - pad.bottom);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = m.color;
          ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = mx > w - 70 ? 'right' : 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(m.label, mx > w - 70 ? mx - 4 : mx + 4, pad.top + 2);
          ctx.restore();
        });
      }
    }

    const maxLabels = Math.max(4, Math.floor(plotW / (config.rotateX ? 30 : 48)));
    const step = Math.max(1, Math.ceil(n / maxLabels));
    ctx.fillStyle = '#94A3B8';
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';

    for (let i = 0; i < n; i += step) {
      const cx =
        config.type === 'line'
          ? n <= 1
            ? pad.left + plotW / 2
            : pad.left + (i / (n - 1)) * plotW
          : pad.left + (i + 0.5) * slotW;
      if (config.rotateX) {
        ctx.save();
        ctx.translate(cx, h - pad.bottom + 8);
        ctx.rotate(-Math.PI / 4);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(String(labels[i]), 0, 0);
        ctx.restore();
      } else {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(String(labels[i]), cx, h - pad.bottom + 7);
      }
    }
  }, [config]);

  useEffect(() => {
    draw();
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => draw());
    ro.observe(container);
    window.addEventListener('resize', draw);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', draw);
    };
  }, [draw]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const geom = geomRef.current;
    const canvas = canvasRef.current;
    if (!geom || !canvas || !config.labels.length) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    if (mx < geom.padLeft || mx > geom.w - geom.padRight) {
      setTooltip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const idx =
      config.type === 'line'
        ? Math.min(geom.n - 1, Math.max(0, Math.round(((mx - geom.padLeft) / geom.plotW) * (geom.n - 1))))
        : Math.min(geom.n - 1, Math.max(0, Math.floor((mx - geom.padLeft) / geom.slotW)));

    const rows = config.datasets.map((ds) => {
      const raw = ds.data[idx] ?? 0;
      const color = ds.colors ? ds.colors[idx] : ds.color || '#10B981';
      const value = config.yFormat ? config.yFormat(raw) : Number(raw).toFixed(2);
      return { label: ds.label, value, color };
    });

    const tx = mx > geom.w - 170 ? Math.max(8, mx - 150) : mx + 12;
    setTooltip({ visible: true, x: tx, label: String(config.labels[idx]), rows });
  };

  const handleMouseLeave = () => {
    setTooltip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  };

  return (
    <div ref={containerRef} className={`chart-box ${heightClass}`}>
      <canvas ref={canvasRef} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} />
      {tooltip.visible && (
        <div className="chart-tooltip" style={{ left: tooltip.x, top: 10 }}>
          <div style={{ color: '#94A3B8', marginBottom: 2 }}>{tooltip.label}</div>
          {tooltip.rows.map((row) => (
            <div key={row.label} style={{ color: row.color }}>
              {row.label}: <strong>{row.value}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
