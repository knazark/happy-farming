import { Coin } from './Coin';
import { ItemIcon } from './ItemIcon';
import { useGame } from '../state/GameContext';
import { showToast } from './Toast';
import { getItemEmoji, getItemName } from '../utils/items';
import type { ItemId } from '../types';

export function OrdersPanel() {
  const { state, dispatch } = useGame();

  if (state.orders.length === 0) {
    return (
      <div className="panel">
        <h2 className="panel-title"><ItemIcon id="menu-orders" fallback="📜" size="1.4em" /> Замовлення</h2>
        <p className="panel-empty">Немає замовлень</p>
      </div>
    );
  }

  const canFulfill = (orderId: string): boolean => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return false;
    for (const [itemId, needed] of Object.entries(order.items)) {
      if ((state.inventory[itemId as ItemId] ?? 0) < (needed ?? 0)) return false;
    }
    return true;
  };

  const streak = state.orderStreak ?? 0;
  const streakBonus = Math.min(streak, 10) * 10;

  const handleFulfill = (orderId: string) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;

    const isExpired = !!order.expired;
    const bonus = isExpired ? 0 : (1 + streak * 0.1);
    const finalReward = isExpired ? Math.round(order.reward * 0.25) : Math.round(order.reward * bonus);

    dispatch({ type: 'FULFILL_ORDER', orderId });

    if (isExpired) {
      showToast(`💀 Протухле! Лише 25% нагороди: +${finalReward}💰`, 'spend');
    } else if (streak >= 2) {
      showToast(`🔥 Серія ${streak + 1}! +${finalReward}💰 (+${streakBonus + 10}%)`, 'earn');
    } else {
      showToast(`✅ Замовлення виконано! +${finalReward}💰`, 'earn');
    }
  };

  return (
    <div className="panel ord">
      <h2 className="panel-title">
        <ItemIcon id="menu-orders" fallback="📜" size="1.4em" /> Замовлення
        {streak > 0 && <span className="ord-streak">Серія {streak} · +{streakBonus}%</span>}
      </h2>
      <ul className="ord-list">
        {state.orders.map((order) => {
          const isExpired = !!order.expired;
          const timeLeft = Math.max(0, Math.ceil((order.expiresAt - Date.now()) / 1000));
          const minutes = Math.floor(timeLeft / 60);
          const seconds = timeLeft % 60;
          const ready = canFulfill(order.id);
          const pays = isExpired ? Math.round(order.reward * 0.25) : Math.round(order.reward * (1 + streak * 0.1));

          return (
            <li key={order.id} className={`ord-card ${isExpired ? 'ord-card--late' : ''} ${ready ? 'ord-card--ready' : ''}`}>
              <div className="ord-who">
                <span className="ord-face">{order.customerEmoji}</span>
                <b>{order.customerName}</b>
                <span className={`ord-time ${isExpired ? 'ord-time--late' : ''}`}>
                  {isExpired ? 'запізно' : `${minutes}:${seconds.toString().padStart(2, '0')}`}
                </span>
              </div>

              <div className="ord-wants">
                {Object.entries(order.items).map(([itemId, qty]) => {
                  const have = state.inventory[itemId as ItemId] ?? 0;
                  const enough = have >= (qty ?? 0);
                  return (
                    <span key={itemId} className={`ord-item ${enough ? 'ord-item--ok' : ''}`} title={getItemName(itemId)}>
                      <span className="ord-item-pic"><ItemIcon id={itemId} fallback={getItemEmoji(itemId)} size="100%" /></span>
                      <span className="ord-item-text">
                        <b>{getItemName(itemId)}</b>
                        <small>{Math.min(have, qty ?? 0)} із {qty}</small>
                      </span>
                    </span>
                  );
                })}
              </div>

              <div className="ord-pay">
                <span className="ord-reward">
                  {isExpired && <s>{order.reward}</s>}
                  <b>{pays}</b><Coin />
                  <small>+{order.xpReward} XP{isExpired ? ' · лише чверть' : ''}</small>
                </span>
                <button className="btn btn-buy" disabled={!ready} onClick={() => handleFulfill(order.id)}>
                  {ready ? 'Віддати' : 'Ще не все є'}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
