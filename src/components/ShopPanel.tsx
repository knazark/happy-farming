import { useState, type ReactNode } from 'react';
import { Coin } from './Coin';
import { ItemIcon } from './ItemIcon';
import { useGame } from '../state/GameContext';
import { ANIMAL_LIST } from '../constants/animals';
import { MAX_ANIMALS, penUpgradeCost, PEN_UPGRADE_AMOUNT, TRACTOR_PRICE, TRACTOR_REQUIRED_CRAFTS, AUTO_COLLECTOR_PRICE, AUTO_COLLECTOR_REQUIRED_CRAFTS, AUTO_PLANTER_PRICE, AUTO_PLANTER_REQUIRED_CRAFTS, AUTO_PLANTER_MAX_PLOTS, TRACTOR_FUEL_PRICE, TRACTOR_FUEL_AMOUNT, TRACTOR_FUEL_PREMIUM_AMOUNT, KALEB_FOOD_PRICE, KALEB_FOOD_AMOUNT, KALEB_FOOD_PREMIUM_AMOUNT } from '../constants/game';
import { RECIPES } from '../constants/recipes';
import { getAnimalPrice } from '../engine/economy';
import { showToast } from './Toast';
import { sfx, voice } from '../utils/farmSounds';

export function ShopPanel() {
  const { state, dispatch } = useGame();
  const [tab, setTab] = useState<'animals' | 'helpers'>('animals');
  const maxAnimals = state.maxAnimals ?? MAX_ANIMALS;
  const ownedCount = (id: string) => state.animals.filter((a) => a.animalId === id).length;
  const isFull = state.animals.length >= maxAnimals;

  // Tractor requirements
  const hasAllCrafts = TRACTOR_REQUIRED_CRAFTS.every(
    (id) => (state.inventory[id] ?? 0) >= 1
  );
  const canBuyTractor = !state.hasTractor && state.coins >= TRACTOR_PRICE && hasAllCrafts;

  // Auto-collector requirements
  const hasAllCollectorCrafts = AUTO_COLLECTOR_REQUIRED_CRAFTS.every(
    (id) => (state.inventory[id] ?? 0) >= 1
  );
  const canBuyAutoCollector = !state.hasAutoCollector && state.coins >= AUTO_COLLECTOR_PRICE && hasAllCollectorCrafts;

  // Auto-planter requirements
  const hasAllPlanterCrafts = AUTO_PLANTER_REQUIRED_CRAFTS.every(
    (id) => (state.inventory[id] ?? 0) >= 1
  );
  const canBuyAutoPlanter = !state.hasAutoPlanter && state.coins >= AUTO_PLANTER_PRICE && hasAllPlanterCrafts;

  const penCost = penUpgradeCost(state.maxAnimals);
  const hungry = state.animals.filter((slot) => (slot.feedsLeft ?? 0) <= 0).length;
  const requirement = (done: boolean, label: ReactNode, key?: string) => (
    <span key={key} className={`mk-req ${done ? 'mk-req--done' : ''}`}>
      <i aria-hidden="true">{done ? '✓' : '✗'}</i> {label}
    </span>
  );
  const craftsNeeded = (ids: readonly string[]) => ids.map((craftId) => {
    const recipe = RECIPES[craftId as keyof typeof RECIPES];
    return requirement((state.inventory[craftId as keyof typeof state.inventory] ?? 0) >= 1, <><ItemIcon id={craftId} fallback={recipe.emoji} /> {recipe.name}</>, craftId);
  });

  return (
    <div className="shop-panel mk">
      <div className="shop-header">
        <h2 className="shop-title"><ItemIcon id="menu-market" fallback="🏡" size="1.5em" /> Ринок</h2>
      </div>

      <div className="mk-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'animals'} className={`mk-tab ${tab === 'animals' ? 'mk-tab--on' : ''}`} onClick={() => setTab('animals')}>
          <ItemIcon id="cow" fallback="🐮" size="1.6em" /> Тварини
        </button>
        <button type="button" role="tab" aria-selected={tab === 'helpers'} className={`mk-tab ${tab === 'helpers' ? 'mk-tab--on' : ''}`} onClick={() => setTab('helpers')}>
          <ItemIcon id="tractor" fallback="🚜" size="1.6em" /> Помічники
        </button>
      </div>

      {tab === 'animals' && (
        <>
          {/* room in the yards, and the way to get more */}
          <div className={`mk-pen ${isFull ? 'mk-pen--full' : ''}`}>
            <div className="mk-pen-info">
              <b>Місця для тварин: {state.animals.length} із {maxAnimals}</b>
              <div className="mk-pen-bar"><span style={{ width: `${Math.min(100, (state.animals.length / maxAnimals) * 100)}%` }} /></div>
              {isFull && <small>Місця закінчились — розширте загін, щоб купити ще</small>}
            </div>
            <button
              className="btn btn-buy"
              disabled={state.coins < penCost}
              onClick={() => {
                dispatch({ type: 'UPGRADE_PEN' });
                showToast(`🏠 Загін збільшено! +${PEN_UPGRADE_AMOUNT} місць −${penCost}💰`, 'spend');
              }}
            >
              +{PEN_UPGRADE_AMOUNT} місця · {penCost}<Coin />
            </button>
          </div>

          {hungry > 0 && (
            <button
              className="btn btn-sell mk-feed"
              onClick={() => {
                dispatch({ type: 'FEED_ALL_ANIMALS' });
                showToast('🌾 Нагодовано тварин!', 'earn');
              }}
            >
              Нагодувати всіх голодних ({hungry})
            </button>
          )}

          <div className="mk-grid">
            {ANIMAL_LIST.map((animal) => {
              const locked = animal.unlockLevel > state.level;
              const owned = ownedCount(animal.id);
              const price = getAnimalPrice(animal.id, state.animals);
              const short = price - state.coins;
              const canBuy = !locked && short <= 0 && !isFull;
              const pet = animal.id === 'cat' || animal.id === 'dog';
              return (
                <button
                  key={animal.id}
                  className={`mk-card ${locked ? 'mk-card--locked' : ''} ${canBuy ? 'mk-card--can' : ''}`}
                  disabled={!canBuy}
                  onClick={() => {
                    if (!canBuy) return;
                    dispatch({ type: 'BUY_ANIMAL', animalId: animal.id });
                    sfx.collect();
                    voice(animal.id);
                    showToast(`${animal.emoji} ${animal.name} куплено! −${price}💰`, 'spend');
                  }}
                >
                  {owned > 0 && <span className="mk-owned">×{owned}</span>}
                  <span className="mk-pic"><ItemIcon id={animal.id} fallback={animal.emoji} size="100%" /></span>
                  <span className="mk-name">{animal.name}</span>
                  {locked ? (
                    <span className="mk-lock"><ItemIcon id="ui-lock" fallback="🔒" /> Рівень {animal.unlockLevel}</span>
                  ) : (
                    <>
                      <span className="mk-gives">
                        {pet ? (
                          <>Улюбленець · {animal.xpReward} XP</>
                        ) : (
                          <><ItemIcon id={`${animal.id}_product`} fallback={animal.productEmoji} /> {animal.productSellPrice}<Coin /> / {animal.productionTime >= 60 ? `${Math.floor(animal.productionTime / 60)} хв` : `${animal.productionTime} с`}</>
                        )}
                      </span>
                      <span className={`mk-price ${short > 0 ? 'mk-price--short' : ''}`}>
                        {price}<Coin />
                      </span>
                      {short > 0 && <span className="mk-short">бракує {short}</span>}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === 'helpers' && (
        <div className="mk-helpers">
          {/* ─── Автопосів ─── */}
          <div className={`mk-helper ${state.hasAutoPlanter ? 'mk-helper--have' : ''}`}>
            <span className="mk-helper-pic"><ItemIcon id="auto-planter" fallback="🌾" size="100%" /></span>
            <div className="mk-helper-body">
              <h3>Автопосів {state.hasAutoPlanter && <em>куплено</em>}</h3>
              {state.hasAutoPlanter ? (
                <p>Працює! Торкніться порожньої ділянки й оберіть культуру — вона садитиметься сама (до {AUTO_PLANTER_MAX_PLOTS} ділянок).</p>
              ) : (
                <>
                  <p>Сам садить обрану культуру після збору — до {AUTO_PLANTER_MAX_PLOTS} ділянок.</p>
                  <div className="mk-reqs">
                    {requirement(state.coins >= AUTO_PLANTER_PRICE, <>{AUTO_PLANTER_PRICE.toLocaleString()}<Coin /></>)}
                    {craftsNeeded(AUTO_PLANTER_REQUIRED_CRAFTS)}
                  </div>
                  <button
                    className="btn btn-buy mk-buy"
                    disabled={!canBuyAutoPlanter}
                    onClick={() => {
                      dispatch({ type: 'BUY_AUTO_PLANTER' });
                      showToast('🌾 Автопосів куплено! Оберіть культуру на ділянках для автоматичного посіву!', 'earn');
                    }}
                  >
                    Купити · {AUTO_PLANTER_PRICE.toLocaleString()}<Coin />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* ─── Калеб ─── */}
          <div className={`mk-helper ${state.hasAutoCollector ? 'mk-helper--have' : ''}`}>
            <span className="mk-helper-pic"><ItemIcon id="dog" fallback="🐕" size="100%" /></span>
            <div className="mk-helper-body">
              <h3>Калеб {state.hasAutoCollector && <em>на фермі</em>}</h3>
              {state.hasAutoCollector ? (
                <>
                  <p>Сам збирає продукти від тварин, поки має корм.</p>
                  <div className="mk-supply">
                    <span className="mk-stock"><ItemIcon id="kaleb-food" fallback="🦴" size="1.5em" /> Корм: <b>{state.kalebFood}</b></span>
                    <button
                      className="btn btn-buy"
                      disabled={state.coins < KALEB_FOOD_PRICE}
                      onClick={() => {
                        dispatch({ type: 'BUY_KALEB_FOOD' });
                        showToast(`🦴 +${KALEB_FOOD_AMOUNT} корму для Калеба! −${KALEB_FOOD_PRICE}💰`, 'spend');
                      }}
                    >
                      +{KALEB_FOOD_AMOUNT} · {KALEB_FOOD_PRICE}<Coin />
                    </button>
                    <button
                      className="btn btn-sell"
                      disabled={state.coins < 10 || (state.inventory.wheat ?? 0) < 2}
                      onClick={() => {
                        dispatch({ type: 'BUY_KALEB_FOOD', premium: true });
                        showToast(`🦴 +${KALEB_FOOD_PREMIUM_AMOUNT} преміум корму! −2🌾 −10💰`, 'spend');
                      }}
                    >
                      +{KALEB_FOOD_PREMIUM_AMOUNT} · 2<ItemIcon id="wheat" fallback="🌾" /> + 10<Coin />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p>Вірний пес збирає всі готові продукти від тварин — як трактор для рослин.</p>
                  <div className="mk-reqs">
                    {requirement(state.coins >= AUTO_COLLECTOR_PRICE, <>{AUTO_COLLECTOR_PRICE.toLocaleString()}<Coin /></>)}
                    {craftsNeeded(AUTO_COLLECTOR_REQUIRED_CRAFTS)}
                  </div>
                  <button
                    className="btn btn-buy mk-buy"
                    disabled={!canBuyAutoCollector}
                    onClick={() => {
                      dispatch({ type: 'BUY_AUTO_COLLECTOR' });
                      showToast('🐕 Калеб тепер на фермі! Продукти тварин збираються автоматично!', 'earn');
                    }}
                  >
                    Завести Калеба · {AUTO_COLLECTOR_PRICE.toLocaleString()}<Coin />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* ─── Трактор ─── */}
          <div className={`mk-helper ${state.hasTractor ? 'mk-helper--have' : ''}`}>
            <span className="mk-helper-pic"><ItemIcon id="tractor" fallback="🚜" size="100%" /></span>
            <div className="mk-helper-body">
              <h3>Трактор {state.hasTractor && <em>куплено</em>}</h3>
              {state.hasTractor ? (
                <>
                  <p>Сам збирає стиглі рослини, поки має паливо.</p>
                  <div className="mk-supply">
                    <span className="mk-stock"><ItemIcon id="fuel" fallback="🛢️" size="1.5em" /> Паливо: <b>{state.tractorFuel}</b></span>
                    <button
                      className="btn btn-buy"
                      disabled={state.coins < TRACTOR_FUEL_PRICE}
                      onClick={() => {
                        dispatch({ type: 'BUY_TRACTOR_FUEL' });
                        showToast(`🛢️ +${TRACTOR_FUEL_AMOUNT} палива! −${TRACTOR_FUEL_PRICE}💰`, 'spend');
                      }}
                    >
                      +{TRACTOR_FUEL_AMOUNT} · {TRACTOR_FUEL_PRICE}<Coin />
                    </button>
                    <button
                      className="btn btn-sell"
                      disabled={state.coins < 20 || (state.inventory.firewood ?? 0) < 2}
                      onClick={() => {
                        dispatch({ type: 'BUY_TRACTOR_FUEL', premium: true });
                        showToast(`🛢️ +${TRACTOR_FUEL_PREMIUM_AMOUNT} преміум палива! −2🪵 −20💰`, 'spend');
                      }}
                    >
                      +{TRACTOR_FUEL_PREMIUM_AMOUNT} · 2<ItemIcon id="firewood" fallback="🪵" /> + 20<Coin />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p>Сам збирає всі стиглі рослини — не треба торкатись кожної грядки.</p>
                  <div className="mk-reqs">
                    {requirement(state.coins >= TRACTOR_PRICE, <>{TRACTOR_PRICE.toLocaleString()}<Coin /></>)}
                    {craftsNeeded(TRACTOR_REQUIRED_CRAFTS)}
                  </div>
                  <button
                    className="btn btn-buy mk-buy"
                    disabled={!canBuyTractor}
                    onClick={() => {
                      dispatch({ type: 'BUY_TRACTOR' });
                      showToast('🚜 Трактор куплено! Тепер рослини збираються автоматично!', 'earn');
                    }}
                  >
                    Купити трактор · {TRACTOR_PRICE.toLocaleString()}<Coin />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
