// Development only (route /dev): the whole game on local state, with no Firebase reads or writes.
// Lets the farm be exercised in a browser without creating a player in the real database.
import { useEffect, useReducer } from 'react';
import { GameContext } from '../state/GameContext';
import { gameReducer, createInitialState } from '../state/gameReducer';
import { GameContent } from '../App';
import { HUD } from '../components/HUD';
import { LoginScreen } from '../components/LoginScreen';
import { ProfilePage } from '../pages/ProfilePage';
import { FriendFarmScene } from '../components/FriendFarmView';
import { ANIMALS } from '../constants/animals';
import { SEASON_ORDER } from '../constants/seasons';
import { CROPS } from '../constants/crops';
import type { AnimalId, CropId, GameState, Season } from '../types';

// Optional query parameters for setting up a scene to look at:
//   ?animals=chicken,chicken,cow   start with these animals (the second one is hungry, the first is ready)
//   ?season=winter                 start in this season
//   ?crops=wheat,corn              start with these crops growing (needs unlocked plots; see ?plots)
//   ?plots=24                      unlock this many plots
function initialState(): GameState {
  const s = createInitialState();
  const params = new URLSearchParams(window.location.search);
  const now = Date.now();
  const ids = (params.get('animals') ?? '').split(',').filter((id): id is AnimalId => id in ANIMALS);
  const season = params.get('season');
  const unlocked = Math.max(Number(params.get('plots')) || 0, 0);
  const cropIds = (params.get('crops') ?? '').split(',').filter((id): id is CropId => id in CROPS);
  return {
    ...s,
    profile: { ...s.profile, name: 'Офлайн', password: 'offline' },
    coins: 5000,
    // ?tractor=1 parks a tractor; ?tractor=2 gives it fuel so it drives.
    hasTractor: params.has('tractor'),
    // ?kaleb=1 brings Kaleb; ?kaleb=2 feeds him so he works.
    hasAutoCollector: params.has('kaleb'),
    kalebFood: params.get('kaleb') === '2' ? 100 : 0,
    tractorFuel: params.get('tractor') === '2' ? 100 : 0,
    level: 12,
    inventory: { ...s.inventory, wheat: 10, corn: 10, carrot: 10, sunflower: 10 },
    // ?crops=wheat,corn,pumpkin plants these on the first plots: one ripe, the rest at staggered stages.
    plots: s.plots.map((plot, i) => {
      const cropId = cropIds[i];
      if (!cropId) return i < unlocked && plot.status === 'locked' ? { status: 'empty' as const } : plot;
      if (i === 0 || params.has('ripe')) return { status: 'ready' as const, cropId }; // ?ripe ripens them all
      return { status: 'growing' as const, cropId, plantedAt: now - (CROPS[cropId].growthTime * 1000 * ((i * 37) % 100)) / 100, growthTime: CROPS[cropId].growthTime };
    }),
    animals: ids.map((animalId, i) => ({
      animalId,
      lastCollectedAt: i === 0 ? now - 3_600_000 : now,
      feedsLeft: i === 1 ? 0 : 3,
      // ?baby=0 makes them all newborn, ?baby=0.5 half grown; without it they are grown-ups.
      ...(params.has('baby') ? { bornAt: now - Number(params.get('baby')) * 60 * 60 * 1000 } : {}),
    })),
    // ?weather=rainy|stormy|snowy sets the weather, held for an hour.
    ...(['rainy', 'stormy', 'snowy', 'sunny'].includes(params.get('weather') ?? '')
      ? { weather: { type: params.get('weather') as GameState['weather']['type'], changesAt: now + 3_600_000 } }
      : {}),
    ...(season && (SEASON_ORDER as string[]).includes(season)
      ? { season: season as Season, seasonStartedAt: now }
      : {}),
  };
}

export default function OfflineGame() {
  const [state, dispatch] = useReducer(gameReducer, null, initialState);
  useEffect(() => {
    const id = setInterval(() => dispatch({ type: 'TICK', now: Date.now() }), 1000);
    return () => clearInterval(id);
  }, []);
  // ?login=1 shows the entry screen (no database is touched until a button is pressed).
  if (new URLSearchParams(window.location.search).has('login')) return <LoginScreen />;
  // ?visit=1 shows this same farm the way a visiting friend would see it.
  if (new URLSearchParams(window.location.search).has('visit')) {
    return (
      <GameContext.Provider value={{ state, dispatch }}>
        <div className={`game-layout-v2 season-${state.season} view-3d`}>
          <HUD />
          <div className="game-center">
            <FriendFarmScene
              state={state}
              profile={{ name: 'Марічка', avatar: '👩‍🌾', level: 7 }}
              online
              helpedToday={false}
              onPlotClick={(i) => dispatch({ type: 'HARVEST', plotIndex: i })}
              onBack={() => window.history.back()}
            />
          </div>
        </div>
      </GameContext.Provider>
    );
  }
  // ?profile=1 shows the profile screen a new player fills in (saving is not pressed by the tests).
  if (new URLSearchParams(window.location.search).has('profile')) {
    return (
      <GameContext.Provider value={{ state, dispatch }}>
        <ProfilePage />
      </GameContext.Provider>
    );
  }
  return (
    <GameContext.Provider value={{ state, dispatch }}>
      <GameContent />
    </GameContext.Provider>
  );
}
