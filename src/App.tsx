import { ItemIcon } from './components/ItemIcon';
import { useState, useCallback, useEffect, useRef, lazy, Suspense } from 'react';
import { Routes, Route, Outlet, useSearchParams, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { GameProvider, useGame } from './state/GameContext';
import { getFarmerId, sendFriendRequest, ensureProfileRTDB } from './firebase/rtdb';
import { LoginScreen } from './components/LoginScreen';
import { RequireAuth } from './components/guards/RequireAuth';
import { GuestOnly } from './components/guards/GuestOnly';
import { ProfilePage } from './pages/ProfilePage';
import { FriendFarmPage } from './pages/FriendFarmPage';
import { useFriends } from './hooks/useFriends';
import { useFocusTrap } from './hooks/useFocusTrap';
import { sfx, voice } from './utils/farmSounds';
import { FarmErrorBoundary } from './farm3d/FarmErrorBoundary';
import { animalStatus } from './farm3d/animalStatus';
import { AnimalsList } from './components/AnimalsList';
import { ToastContainer, showToast } from './components/Toast';
import { getUnlockCost, getUnlockLevel } from './engine/economy';
import { ANIMALS } from './constants/animals';
import { CROPS } from './constants/crops';
import { HUD } from './components/HUD';
import { WeatherEffects } from './components/WeatherEffects';
import { Inventory } from './components/Inventory';
import { ShopPanel } from './components/ShopPanel';
import { CropSelector } from './components/CropSelector';
import { WinterSelector } from './components/WinterSelector';
import { CraftingPanel } from './components/CraftingPanel';
import { OrdersPanel } from './components/OrdersPanel';
import { SeasonalBackground } from './components/SeasonalBackground';
import { NeighborsPanel } from './components/NeighborsPanel';
import { useHarvestEffect, HarvestEffectLayer } from './components/HarvestEffect';
import './App.css';
import './styles/farm.css';

// Development only: stripped from production builds.
const OfflineGame = import.meta.env.DEV ? lazy(() => import('./dev/OfflineGame')) : null;
const Farm3D = lazy(() => import('./farm3d/Farm3D'));

type PanelId = 'shop' | 'animals' | 'crafting' | 'orders' | 'inventory' | 'friends' | null;

// eslint-disable-next-line react-refresh/only-export-components
export function GameContent() {
  const { state, dispatch } = useGame();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Redirect to profile if name or password is missing
  useEffect(() => {
    if (!state.profile.name || !state.profile.password) {
      navigate('/profile', { replace: true });
    }
  }, [state.profile.name, state.profile.password, navigate]);

  // Handle invite link
  useEffect(() => {
    const inviteId = searchParams.get('invite');
    if (inviteId && inviteId !== getFarmerId()) {
      ensureProfileRTDB(getFarmerId(), state).then(() =>
        sendFriendRequest(getFarmerId(), inviteId)
      ).then(ok => {
        if (ok) showToast('📨 Запит на дружбу надіслано!', 'info');
        else showToast('🏘️ Вже друзі або запит вже надіслано', 'info');
        navigate('/game', { replace: true });
      }).catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Show help log toasts (friends harvested for you)
  useEffect(() => {
    const log = state.helpLog;
    if (log && log.length > 0) {
      // Delay so toasts appear after UI is ready
      setTimeout(() => {
        for (const entry of log) {
          const crop = CROPS[entry.cropId];
          showToast(`🌾 ${entry.helper} зібрав тобі ${crop?.emoji ?? ''} ${crop?.name ?? 'врожай'}!`, 'earn');
        }
        dispatch({ type: 'CLEAR_HELP_LOG' });
      }, 1000);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rainbow easter egg animation

  const [cropSelector, setCropSelector] = useState<{
    plotIndex: number;
    position: { x: number; y: number };
  } | null>(null);
  const [activePanel, setActivePanel] = useState<PanelId>(null);
  // The 3D farm could not start or lost its drawing context: say so instead of a blank screen.
  const [farmBroken, setFarmBroken] = useState(false);
  const { pendingRequests } = useFriends();
  const { effects, spawnEffect } = useHarvestEffect();

  // Focus trap refs for modals
  const panelRef = useRef<HTMLDivElement>(null);
  const cropRef = useRef<HTMLDivElement>(null);
  const closePanelCb = useCallback(() => setActivePanel(null), []);
  const closeCropCb = useCallback(() => setCropSelector(null), []);
  useFocusTrap(panelRef, !!activePanel, closePanelCb);
  useFocusTrap(cropRef, !!cropSelector, closeCropCb);

  // Track last click position for harvest effects
  const lastClickRef = useRef({ clientX: 0, clientY: 0 });
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      lastClickRef.current = { clientX: e.clientX, clientY: e.clientY };
    };
    document.addEventListener('click', handler, true);
    return () => document.removeEventListener('click', handler, true);
  }, []);

  const togglePanel = (id: PanelId) => {
    setActivePanel((prev) => (prev === id ? null : id));
  };

  const handlePlotClick = useCallback(
    (plotIndex: number) => {
      const plot = state.plots[plotIndex];
      if (!plot) return;

      switch (plot.status) {
        case 'empty':
          setCropSelector({
            plotIndex,
            position: { x: 300, y: 200 },
          });
          break;
        case 'ready': {
          const crop = CROPS[plot.cropId];
          const totalItems = Object.values(state.inventory).reduce((s, n) => s + (n ?? 0), 0);
          if (totalItems >= state.storageCapacity) {
            showToast('🧺 Інвентар повний! Продайте щось або збільшіть місце', 'info');
            break;
          }
          spawnEffect(crop.emoji, lastClickRef.current);
          sfx.harvest();
          showToast(`${crop.emoji} ${crop.name} зібрано! +${crop.sellPrice}💰`, 'earn');
          dispatch({ type: 'HARVEST', plotIndex });
          break;
        }
        case 'locked': {
          const cost = getUnlockCost(state.plots, plotIndex);
          const reqLevel = getUnlockLevel(state.plots, plotIndex);
          if (state.level < reqLevel) {
            sfx.nope();
            showToast(`🔒 Потрібен рівень ${reqLevel}`, 'info');
          } else if (state.coins < cost) {
            sfx.nope();
            showToast(`🔒 Потрібно ${cost}💰`, 'info');
          } else {
            sfx.unlock();
            showToast(`🔓 Нова ділянка! −${cost}💰`, 'spend');
            dispatch({ type: 'UNLOCK_PLOT', plotIndex });
          }
          break;
        }
        case 'wood_ready': {
          const totalItems2 = Object.values(state.inventory).reduce((s, n) => s + (n ?? 0), 0);
          if (totalItems2 >= state.storageCapacity) {
            showToast('🧺 Інвентар повний! Продайте щось або збільшіть місце', 'info');
            break;
          }
          spawnEffect('🪵', lastClickRef.current);
          sfx.harvest();
          dispatch({ type: 'COLLECT_WOOD', plotIndex });
          showToast('🪵 Дрова зібрано!', 'earn');
          break;
        }
        case 'growing':
          // Allow changing auto-crop on growing plots
          if (state.hasAutoPlanter) {
            setCropSelector({
              plotIndex,
              position: { x: 300, y: 200 },
            });
          }
          break;
      }
    },
    [state.plots, state.coins, state.level, dispatch, spawnEffect],
  );

  const handleAnimalClick = useCallback(
    (animalIndex: number) => {
      const slot = state.animals[animalIndex];
      if (!slot) return;

      const totalItems = Object.values(state.inventory).reduce((s, n) => s + (n ?? 0), 0);
      if (totalItems >= state.storageCapacity) {
        showToast('🧺 Інвентар повний! Продайте щось або збільшіть місце', 'info');
        return;
      }

      const animal = ANIMALS[slot.animalId];
      spawnEffect(animal.productEmoji, lastClickRef.current);
      sfx.collect();
      voice(slot.animalId);
      showToast(`${animal.productEmoji} ${animal.productName} зібрано! +${animal.productSellPrice}💰`, 'earn');
      dispatch({ type: 'COLLECT_PRODUCT', animalIndex });
    },
    [dispatch, state.animals, state.inventory, state.storageCapacity, spawnEffect],
  );

  // Badge counts
  const inventoryCount = Object.values(state.inventory).reduce((s, n) => s + (n ?? 0), 0);
  const readyOrders = state.orders.filter((o) => {
    return Object.entries(o.items).every(
      ([itemId, needed]) => (state.inventory[itemId as keyof typeof state.inventory] ?? 0) >= (needed ?? 0)
    );
  }).length;
  const craftReady = state.crafting.filter(
    (slot) => (Date.now() - slot.startedAt) / 1000 >= slot.craftTime
  ).length;


  // Animals that want something from the player: a product to collect, or feeding.
  const animalsWaiting = state.animals.filter(
    (slot) => animalStatus(slot, Date.now(), state.feedActiveUntil).kind !== 'producing',
  ).length;

  // The scene's own buttons sit just under the floating header, however tall it wraps.
  useEffect(() => {
    const hud = document.querySelector<HTMLElement>('.hud');
    const root = hud?.parentElement;
    if (!hud || !root || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => root.style.setProperty('--hud-h', `${hud.offsetHeight}px`));
    ro.observe(hud);
    return () => ro.disconnect();
  }, []);

  const farmDown = (
    <div className="farm-down" role="alert">
      <div className="farm-down-card">
        <div className="farm-down-icon">🚜</div>
        <h2>Ферма не завантажилась</h2>
        <p>Цьому пристрою чи браузеру не вдалося показати 3D-графіку. Спробуйте оновити сторінку або відкрити гру в іншому браузері.</p>
        <button type="button" className="btn btn-buy" onClick={() => window.location.reload()}>Оновити сторінку</button>
      </div>
    </div>
  );

  return (
    <div className={`game-layout-v2 season-${state.season} view-3d`}>
      <SeasonalBackground />
      <WeatherEffects />
      <ToastContainer />
      <HarvestEffectLayer effects={effects} />
      <HUD />

      <div className="game-center">
        {farmBroken ? farmDown : (
          <FarmErrorBoundary fallback={farmDown}>
            <Suspense fallback={null}>
              <Farm3D
                onPlotClick={handlePlotClick}
                onAnimalClick={handleAnimalClick}
                onUnavailable={() => setFarmBroken(true)}
              />
            </Suspense>
          </FarmErrorBoundary>
        )}
      </div>

      {/* Bottom bar */}
      <div className="bottom-bar">
        <button
          className={`bar-btn ${activePanel === 'shop' ? 'bar-btn-active' : ''}`}
          onClick={() => togglePanel('shop')}
          aria-label="Магазин"
          aria-current={activePanel === 'shop' ? 'page' : undefined}
        >
          <span className="bar-btn-icon" aria-hidden="true"><ItemIcon id="menu-market" fallback="🏡" size="1.25em" /></span>
          <span className="bar-btn-label">Ринок</span>
        </button>
        <button
          className={`bar-btn ${activePanel === 'animals' ? 'bar-btn-active' : ''}`}
          onClick={() => togglePanel('animals')}
          aria-label="Тварини"
          aria-current={activePanel === 'animals' ? 'page' : undefined}
        >
          <span className="bar-btn-icon" aria-hidden="true"><ItemIcon id="cow" fallback="🐮" size="1.25em" /></span>
          <span className="bar-btn-label">Тварини</span>
          {animalsWaiting > 0 && <span className="bar-badge">{animalsWaiting}</span>}
        </button>
        <button
          className={`bar-btn ${activePanel === 'crafting' ? 'bar-btn-active' : ''}`}
          onClick={() => togglePanel('crafting')}
          aria-label="Крафт"
          aria-current={activePanel === 'crafting' ? 'page' : undefined}
        >
          <span className="bar-btn-icon" aria-hidden="true"><ItemIcon id="menu-craft" fallback="🧑‍🍳" size="1.25em" /></span>
          <span className="bar-btn-label">Крафт</span>
          {craftReady > 0 && <span className="bar-badge">{craftReady}</span>}
        </button>
        <button
          className={`bar-btn ${activePanel === 'orders' ? 'bar-btn-active' : ''}`}
          onClick={() => togglePanel('orders')}
          aria-label="Замовлення"
          aria-current={activePanel === 'orders' ? 'page' : undefined}
        >
          <span className="bar-btn-icon" aria-hidden="true"><ItemIcon id="menu-orders" fallback="📜" size="1.25em" /></span>
          <span className="bar-btn-label">Замовлення</span>
          {readyOrders > 0 && <span className="bar-badge">{readyOrders}</span>}
        </button>
        <button
          className={`bar-btn ${activePanel === 'inventory' ? 'bar-btn-active' : ''}`}
          onClick={() => togglePanel('inventory')}
          aria-label="Інвентар"
          aria-current={activePanel === 'inventory' ? 'page' : undefined}
        >
          <span className="bar-btn-icon" aria-hidden="true"><ItemIcon id="menu-inventory" fallback="🧺" size="1.25em" /></span>
          <span className="bar-btn-label">Інвентар</span>
          {inventoryCount > 0 && <span className="bar-badge">{inventoryCount}</span>}
        </button>
        <button
          className={`bar-btn ${activePanel === 'friends' ? 'bar-btn-active' : ''}`}
          onClick={() => togglePanel('friends')}
          aria-label="Друзі"
          aria-current={activePanel === 'friends' ? 'page' : undefined}
        >
          <span className="bar-btn-icon" aria-hidden="true"><ItemIcon id="menu-friends" fallback="🤝" size="1.25em" /></span>
          <span className="bar-btn-label">Друзі</span>
          {pendingRequests.length > 0 && <span className="bar-badge">{pendingRequests.length}</span>}
        </button>
      </div>

      {/* Panel popup */}
      <AnimatePresence>
        {activePanel && (
          <motion.div
            key="panel-overlay"
            className="panel-popup-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, pointerEvents: 'auto' as const }}
            exit={{ opacity: 0, pointerEvents: 'none' as const }}
            transition={{ duration: 0.15 }}
            onClick={() => setActivePanel(null)}
          >
            <motion.div
              ref={panelRef}
              className="panel-popup"
              role="dialog"
              aria-modal="true"
              aria-label={activePanel === 'shop' ? 'Магазин' : activePanel === 'animals' ? 'Тварини' : activePanel === 'crafting' ? 'Крафт' : activePanel === 'orders' ? 'Замовлення' : activePanel === 'inventory' ? 'Інвентар' : 'Друзі'}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.12 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button className="panel-popup-close" aria-label="Закрити" onClick={() => setActivePanel(null)}>✕</button>
              {activePanel === 'shop' && <ShopPanel />}
              {activePanel === 'animals' && (
                <div className="panel animals-panel">
                  <h2 className="panel-title">🐮 Тварини</h2>
                  {state.animals.length === 0 && <p className="panel-empty">Ще немає тварин — купіть першу на ринку</p>}
                  <AnimalsList onAnimalClick={handleAnimalClick} onOpenShop={() => setActivePanel('shop')} />
                </div>
              )}
              {activePanel === 'crafting' && <CraftingPanel />}
              {activePanel === 'orders' && <OrdersPanel />}
              {activePanel === 'inventory' && <Inventory onClose={() => setActivePanel(null)} />}
              {activePanel === 'friends' && <NeighborsPanel />}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {cropSelector && (
          <motion.div
            key="crop-overlay"
            className="crop-selector-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, pointerEvents: 'auto' as const }}
            exit={{ opacity: 0, pointerEvents: 'none' as const }}
            transition={{ duration: 0.15 }}
            onClick={() => setCropSelector(null)}
          >
            <motion.div
              ref={cropRef}
              className="crop-selector"
              role="dialog"
              aria-modal="true"
              aria-label="Вибір культури"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.12 }}
              onClick={(e) => e.stopPropagation()}
            >
              {state.season === 'winter' && state.plots[cropSelector.plotIndex]?.status === 'empty' ? (
                <WinterSelector
                  plotIndex={cropSelector.plotIndex}
                  onClose={() => setCropSelector(null)}
                />
              ) : (
                <CropSelector
                  plotIndex={cropSelector.plotIndex}
                  position={cropSelector.position}
                  onClose={() => setCropSelector(null)}
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AuthenticatedLayout() {
  return (
    <GameProvider>
      <Outlet />
    </GameProvider>
  );
}

export default function App() {
  return (
    <Routes>
      {OfflineGame && (
        <Route path="/dev" element={<Suspense fallback={null}><OfflineGame /></Suspense>} />
      )}
      <Route path="/" element={<GuestOnly><LoginScreen /></GuestOnly>} />
      <Route element={<RequireAuth />}>
        <Route element={<AuthenticatedLayout />}>
          <Route path="/game" element={<GameContent />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/friend/:id" element={<FriendFarmPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
