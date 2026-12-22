import { describe, it, expect } from 'vitest';
import { growthStage, plotVisual, formatTime, needsClock } from './plotVisual';

describe('plotVisual', () => {
  it('stage thresholds', () => {
    expect([0, 0.19, 0.2, 0.39, 0.4, 0.64, 0.65, 0.84, 0.85, 0.99, 1].map(growthStage))
      .toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5]);
  });
  it('growing plot', () => {
    const v = plotVisual({ status: 'growing', cropId: 'carrot', plantedAt: 0, growthTime: 100 }, 50_000);
    expect(v).toEqual({ kind: 'growing', cropId: 'carrot', progress: 0.5, stage: 2, remaining: 50 });
  });
  it('plantedAt in the future clamps to zero', () => {
    const v = plotVisual({ status: 'growing', cropId: 'carrot', plantedAt: 10_000, growthTime: 100 }, 0);
    expect(v).toMatchObject({ progress: 0, stage: 0, remaining: 100 });
  });
  it('wood phases', () => {
    expect(plotVisual({ status: 'gathering_wood', startedAt: 0, gatherTime: 100 }, 49_000)).toMatchObject({ kind: 'wood', phase: 'chopping' });
    expect(plotVisual({ status: 'gathering_wood', startedAt: 0, gatherTime: 100 }, 50_000)).toMatchObject({ kind: 'wood', phase: 'logs' });
  });
  it('simple states', () => {
    expect(plotVisual({ status: 'locked' }, 0)).toEqual({ kind: 'locked' });
    expect(plotVisual({ status: 'empty' }, 0)).toEqual({ kind: 'empty' });
    expect(plotVisual({ status: 'ready', cropId: 'wheat' }, 0)).toEqual({ kind: 'ready', cropId: 'wheat' });
    expect(plotVisual({ status: 'wood_ready' }, 0)).toEqual({ kind: 'wood_ready' });
  });
  it('formats time like the 2D view', () => {
    expect(formatTime(75)).toBe('⏱1:15');
    expect(formatTime(9.7)).toBe('⏱9с');
  });
  it('only plots with a running timer need the clock', () => {
    expect(needsClock({ status: 'growing', cropId: 'carrot', plantedAt: 0, growthTime: 100 })).toBe(true);
    expect(needsClock({ status: 'gathering_wood', startedAt: 0, gatherTime: 100 })).toBe(true);
    expect(needsClock({ status: 'locked' })).toBe(false);
    expect(needsClock({ status: 'empty' })).toBe(false);
    expect(needsClock({ status: 'ready', cropId: 'wheat' })).toBe(false);
    expect(needsClock({ status: 'wood_ready' })).toBe(false);
  });
});
