import type { BacktestPayload, OptimizerPayload, ShockPayload } from '../types/sim';
import { runBacktestCore, runOptimizerCore, runShockStressCore } from './backtest';

type WorkerRequest =
  | { jobId: number; kind: 'backtest'; payload: BacktestPayload }
  | { jobId: number; kind: 'shock'; payload: ShockPayload }
  | { jobId: number; kind: 'optimizer'; payload: OptimizerPayload };

const workerScope = self as unknown as DedicatedWorkerGlobalScope;

workerScope.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;
  const onProgress = (done: number, total: number) => {
    const label =
      msg.kind === 'backtest'
        ? `Simulating shift ${done}/${total}`
        : msg.kind === 'shock'
          ? `Stress-testing regime ${done}/${total}`
          : `Sweeping combo ${done}/${total}`;
    workerScope.postMessage({
      type: 'progress',
      jobId: msg.jobId,
      label,
      done,
      total,
      pct: Math.round((done / (total || 1)) * 100),
    });
  };

  try {
    if (msg.kind === 'backtest') {
      const result = runBacktestCore(msg.payload, onProgress);
      workerScope.postMessage({ type: 'done', jobId: msg.jobId, kind: 'backtest', result });
    } else if (msg.kind === 'shock') {
      const result = runShockStressCore(msg.payload, onProgress);
      workerScope.postMessage({ type: 'done', jobId: msg.jobId, kind: 'shock', result });
    } else if (msg.kind === 'optimizer') {
      const result = runOptimizerCore(msg.payload, onProgress);
      workerScope.postMessage({ type: 'done', jobId: msg.jobId, kind: 'optimizer', result });
    }
  } catch (err) {
    workerScope.postMessage({
      type: 'error',
      jobId: msg.jobId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
