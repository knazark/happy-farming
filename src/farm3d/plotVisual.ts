import type { CropId, PlotState } from '../types';

export type GrowthStage = 0 | 1 | 2 | 3 | 4 | 5;

export type PlotVisual =
  | { kind: 'locked' }
  | { kind: 'empty' }
  | { kind: 'growing'; cropId: CropId; progress: number; stage: GrowthStage; remaining: number }
  | { kind: 'ready'; cropId: CropId }
  | { kind: 'wood'; progress: number; remaining: number; phase: 'chopping' | 'logs' }
  | { kind: 'wood_ready' };

export function growthStage(progress: number): GrowthStage {
  if (progress < 0.2) return 0;
  if (progress < 0.4) return 1;
  if (progress < 0.65) return 2;
  if (progress < 0.85) return 3;
  if (progress < 1.0) return 4;
  return 5;
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return mins > 0 ? `⏱${mins}:${String(secs).padStart(2, '0')}` : `⏱${secs}с`;
}

/** Progress in [0, 1] and seconds left in [0, total], safe against clock skew. */
function timing(startedAt: number, total: number, now: number): { progress: number; remaining: number } {
  const elapsed = Math.max(0, (now - startedAt) / 1000);
  const progress = total > 0 ? Math.min(1, elapsed / total) : 1;
  return { progress, remaining: Math.max(0, total - elapsed) };
}

/** Whether a plot's look changes with time; the rest can skip clock-driven re-renders. */
export function needsClock(plot: PlotState): boolean {
  return plot.status === 'growing' || plot.status === 'gathering_wood';
}

export function plotVisual(plot: PlotState, now: number): PlotVisual {
  switch (plot.status) {
    case 'locked':
      return { kind: 'locked' };
    case 'empty':
      return { kind: 'empty' };
    case 'growing': {
      const { progress, remaining } = timing(plot.plantedAt, plot.growthTime, now);
      return { kind: 'growing', cropId: plot.cropId, progress, stage: growthStage(progress), remaining };
    }
    case 'ready':
      return { kind: 'ready', cropId: plot.cropId };
    case 'gathering_wood': {
      const { progress, remaining } = timing(plot.startedAt, plot.gatherTime, now);
      return { kind: 'wood', progress, remaining, phase: progress < 0.5 ? 'chopping' : 'logs' };
    }
    case 'wood_ready':
      return { kind: 'wood_ready' };
  }
}
