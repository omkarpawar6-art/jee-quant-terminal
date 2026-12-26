import type {
  BacktestPayload,
  BacktestResult,
  OptimizerPayload,
  OptimizerResult,
  ShockPayload,
  ShockRegimeResult,
  WorkerProgress,
} from '../types/sim';
import { runBacktestCore, runOptimizerCore, runShockStressCore } from './backtest';
import SimWorker from './worker?worker&inline';

type JobKind = 'backtest' | 'shock' | 'optimizer';

interface WorkerResponse {
  type: 'progress' | 'done' | 'error';
  jobId: number;
  label?: string;
  done?: number;
  total?: number;
  pct?: number;
  kind?: JobKind;
  result?: BacktestResult | ShockRegimeResult[] | OptimizerResult;
  error?: string;
}

class SimRunner {
  private worker: Worker | null = null;
  private nextJobId = 1;
  private activeJobId: number | null = null;
  private activeReject: ((reason?: unknown) => void) | null = null;
  private workerBroken = false;

  private ensureWorker(): Worker | null {
    if (this.workerBroken) return null;
    if (this.worker) return this.worker;
    try {
      this.worker = new SimWorker();
      return this.worker;
    } catch {
      this.workerBroken = true;
      return null;
    }
  }

  public cancel(): void {
    this.activeJobId = null;
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    if (this.activeReject) {
      const reject = this.activeReject;
      this.activeReject = null;
      reject(new Error('CANCELLED'));
    }
  }

  private runJob<T>(
    kind: JobKind,
    payload: BacktestPayload | ShockPayload | OptimizerPayload,
    onProgress?: (p: WorkerProgress) => void,
    fallback?: (jobId: number) => Promise<T>,
  ): Promise<T> {
    if (this.activeJobId !== null) {
      this.cancel();
    }
    const jobId = this.nextJobId++;
    this.activeJobId = jobId;

    const w = this.ensureWorker();
    if (!w) {
      return fallback
        ? fallback(jobId).finally(() => {
            if (this.activeJobId === jobId) this.activeJobId = null;
          })
        : Promise.reject(new Error('Worker unavailable'));
    }

    return new Promise<T>((resolve, reject) => {
      this.activeReject = reject;

      w.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const msg = e.data;
        if (msg.jobId !== jobId || this.activeJobId !== jobId) return;
        if (msg.type === 'progress') {
          if (onProgress) {
            onProgress({
              jobId,
              label: msg.label ?? 'Running...',
              done: msg.done ?? 0,
              total: msg.total ?? 1,
              pct: msg.pct ?? 0,
            });
          }
        } else if (msg.type === 'done') {
          this.activeJobId = null;
          this.activeReject = null;
          resolve(msg.result as T);
        } else if (msg.type === 'error') {
          this.activeJobId = null;
          this.activeReject = null;
          reject(new Error(msg.error || 'Worker error'));
        }
      };

      w.onerror = () => {
        if (this.activeJobId !== jobId) return;
        this.workerBroken = true;
        w.terminate();
        this.worker = null;
        this.activeReject = null;
        if (fallback) {
          fallback(jobId)
            .then((res) => {
              if (this.activeJobId === jobId) this.activeJobId = null;
              resolve(res);
            })
            .catch((err) => {
              if (this.activeJobId === jobId) this.activeJobId = null;
              reject(err);
            });
        } else {
          this.activeJobId = null;
          reject(new Error('Worker execution failed'));
        }
      };

      try {
        w.postMessage({ jobId, kind, payload });
      } catch {
        this.workerBroken = true;
        this.worker = null;
        this.activeReject = null;
        if (fallback) {
          fallback(jobId).then(resolve).catch(reject);
        } else {
          reject(new Error('Worker postMessage failed'));
        }
      }
    });
  }

  public runBacktest(
    payload: BacktestPayload,
    onProgress?: (p: WorkerProgress) => void,
  ): Promise<BacktestResult> {
    return this.runJob<BacktestResult>('backtest', payload, onProgress, (jobId) =>
      new Promise((resolve) => {
        if (onProgress) onProgress({ jobId, label: 'Simulating...', done: 0, total: payload.shifts.length, pct: 10 });
        setTimeout(() => {
          resolve(
            runBacktestCore(payload, (done, total) => {
              if (onProgress) {
                onProgress({
                  jobId,
                  label: `Simulating shift ${done}/${total}`,
                  done,
                  total,
                  pct: Math.round((done / (total || 1)) * 100),
                });
              }
            }),
          );
        }, 0);
      }),
    );
  }

  public runShock(
    payload: ShockPayload,
    onProgress?: (p: WorkerProgress) => void,
  ): Promise<ShockRegimeResult[]> {
    return this.runJob<ShockRegimeResult[]>('shock', payload, onProgress, (jobId) =>
      new Promise((resolve) => {
        setTimeout(() => {
          resolve(
            runShockStressCore(payload, (done, total) => {
              if (onProgress) {
                onProgress({
                  jobId,
                  label: `Stress-testing regime ${done}/${total}`,
                  done,
                  total,
                  pct: Math.round((done / (total || 1)) * 100),
                });
              }
            }),
          );
        }, 0);
      }),
    );
  }

  public runOptimizer(
    payload: OptimizerPayload,
    onProgress?: (p: WorkerProgress) => void,
  ): Promise<OptimizerResult> {
    return this.runJob<OptimizerResult>('optimizer', payload, onProgress, (jobId) =>
      new Promise((resolve) => {
        setTimeout(() => {
          resolve(
            runOptimizerCore(payload, (done, total) => {
              if (onProgress) {
                onProgress({
                  jobId,
                  label: `Sweeping combo ${done}/${total}`,
                  done,
                  total,
                  pct: Math.round((done / (total || 1)) * 100),
                });
              }
            }),
          );
        }, 0);
      }),
    );
  }
}

export const backtestRunner = new SimRunner();
export const shockRunner = new SimRunner();
export const optimizerRunner = new SimRunner();
