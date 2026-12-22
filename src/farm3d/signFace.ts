export type SignInfo = { cost: number; level: number; playerLevel: number; playerCoins: number };
export type SignFace = { price: string | null; note: string | null; tone: 'buy' | 'wait' };

/** What the wooden sign on a locked plot says. */
export function signFace(unlock: SignInfo | undefined): SignFace {
  if (!unlock) return { price: null, note: null, tone: 'wait' };
  const levelOk = unlock.playerLevel >= unlock.level;
  return {
    price: String(unlock.cost),
    note: levelOk ? null : `рівень ${unlock.level}`,
    tone: levelOk && unlock.playerCoins >= unlock.cost ? 'buy' : 'wait',
  };
}
