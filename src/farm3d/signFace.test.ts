import { describe, it, expect } from 'vitest';
import { signFace } from './signFace';

describe('signFace', () => {
  it('a plot you can buy shows its price on a fresh board', () => {
    expect(signFace({ cost: 84, level: 2, playerLevel: 5, playerCoins: 100 })).toEqual({ price: '84', note: null, tone: 'buy' });
  });
  it('not enough coins: the price stays, the board is plain', () => {
    expect(signFace({ cost: 3327, level: 2, playerLevel: 5, playerCoins: 100 })).toEqual({ price: '3327', note: null, tone: 'wait' });
  });
  it('level too low: says which level opens it', () => {
    expect(signFace({ cost: 84, level: 7, playerLevel: 5, playerCoins: 9999 })).toEqual({ price: '84', note: 'рівень 7', tone: 'wait' });
  });
  it('nothing known about the plot: just a lock', () => {
    expect(signFace(undefined)).toEqual({ price: null, note: null, tone: 'wait' });
  });
});
