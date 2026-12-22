import { lazy, Suspense, useEffect, useState, useCallback } from 'react';
import { loadGameState, harvestFriendPlot, getFarmerProfile, getFarmerId, getInteraction, recordHelp, type FarmerProfile } from '../firebase/rtdb';
import { useGame } from '../state/GameContext';
import { FarmErrorBoundary } from '../farm3d/FarmErrorBoundary';
import { showToast } from './Toast';
import { CROPS } from '../constants/crops';
import type { GameState } from '../types';

const Farm3D = lazy(() => import('../farm3d/Farm3D'));

const HARVEST_REWARD_PERCENT = 0.15; // 15% of crop sellPrice

interface FriendFarmViewProps {
  friendId: string;
  onBack: () => void;
}

export function FriendFarmView({ friendId, onBack }: FriendFarmViewProps) {
  const { state: myState, dispatch } = useGame();
  const [state, setState] = useState<GameState | null>(null);
  const [profile, setProfile] = useState<FarmerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [helpedToday, setHelpedToday] = useState(false);
  const [helpRecorded, setHelpRecorded] = useState(false);
  const [harvesting, setHarvesting] = useState(false);
  const [friendOnline, setFriendOnline] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const myId = getFarmerId();
        const [gs, fp, interaction] = await Promise.all([
          loadGameState(friendId),
          getFarmerProfile(friendId),
          getInteraction(myId, friendId),
        ]);
        if (!cancelled) {
          setState(gs);
          setProfile(fp);
          setHelpedToday(interaction.helpedToday);
          setHelpRecorded(interaction.helpedToday);
          // Check if friend is online (lastSeen < 5 min ago)
          if (fp?.lastSeen) {
            const lastSeenMs = typeof fp.lastSeen === 'number' ? fp.lastSeen : 0;
            setFriendOnline(lastSeenMs > 0 && Date.now() - lastSeenMs < 5 * 60 * 1000);
          }
        }
      } catch (err) {
        console.warn('Failed to load friend farm:', err);
        if (!cancelled) {
          showToast('Не вдалось завантажити ферму друга', 'info');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [friendId]);

  const handlePlotClick = useCallback(async (plotIndex: number) => {
    if (!state || harvesting || helpedToday) return;
    const plot = state.plots[plotIndex];
    if (!plot || (plot.status !== 'ready' && plot.status !== 'wood_ready')) return;

    const isWood = plot.status === 'wood_ready';
    const crop = isWood ? null : CROPS[plot.cropId];
    setHarvesting(true);

    try {
      const myName = myState?.profile?.name || 'Фермер';

      // Step 1: harvest friend's plot in Firestore
      let updated: GameState | null = null;
      try {
        updated = await harvestFriendPlot(friendId, plotIndex, myName);
      } catch (e) {
        console.error('harvestFriendPlot failed:', e);
        showToast('Не вдалось зібрати врожай', 'info');
        return;
      }

      if (!updated) {
        showToast('Ділянка вже зібрана', 'info');
        return;
      }

      // Update local view of friend's farm
      setState(updated);

      // Step 2: record daily help once per day (non-critical)
      if (!helpRecorded) {
        try {
          const myId = getFarmerId();
          await recordHelp(myId, friendId);
          setHelpRecorded(true);
        } catch (e) {
          console.warn('recordHelp failed (non-critical):', e);
        }
      }

      // Step 3: reward myself
      const rewardCoins = isWood ? 3 : Math.max(1, Math.floor(crop!.sellPrice * HARVEST_REWARD_PERCENT));
      const rewardXp = isWood ? 2 : Math.max(1, Math.floor(crop!.xpReward * 0.5));
      dispatch({ type: 'FRIEND_HARVEST_REWARD', coins: rewardCoins, xp: rewardXp });

      const emoji = isWood ? '🪵' : crop!.emoji;
      showToast(
        `${emoji} Зібрано для ${profile?.name ?? 'друга'}! +${rewardCoins}💰 +${rewardXp}✨`,
        'earn',
      );

      // Check if all ready plots are now harvested
      const remainingReady = updated.plots.filter(p => p.status === 'ready' || p.status === 'wood_ready').length;
      if (remainingReady === 0) {
        setHelpedToday(true);
      }
    } catch (err) {
      console.error('Friend harvest error:', err);
      showToast('Помилка з\'єднання', 'info');
    } finally {
      setHarvesting(false);
    }
  }, [state, harvesting, helpedToday, helpRecorded, friendId, myState.profile.name, profile?.name, dispatch]);

  // A message in the farm's own frame, with the way home.
  const notice = (title: string, text?: string) => (
    <div className="farm-down">
      <div className="farm-down-card">
        <div className="farm-down-icon">{profile?.avatar ?? '🌾'}</div>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        <button type="button" className="btn btn-buy" onClick={onBack}>← Додому</button>
      </div>
    </div>
  );

  if (loading) return notice('Завантаження ферми…');
  if (!profile) return notice('Не вдалося знайти фермера');
  // Profile exists but no farm saved yet
  if (!state) {
    return notice(
      profile.name,
      `Рахунок: ${profile.score} · тварин: ${profile.animalCount} · ділянок: ${profile.unlockedPlots}. Ферма ще зберігається — спробуйте пізніше.`,
    );
  }

  return (
    <FriendFarmScene
      state={state}
      profile={profile}
      online={friendOnline}
      helpedToday={helpedToday}
      onPlotClick={!helpedToday && !harvesting ? handlePlotClick : undefined}
      onBack={onBack}
    />
  );
}

/** A friend's farm as you see it when visiting: their 3D farm, and a plate saying whose it is. */
export function FriendFarmScene({ state, profile, online, helpedToday, onPlotClick, onBack }: {
  state: GameState;
  profile: Pick<FarmerProfile, 'name' | 'avatar' | 'level'>;
  online: boolean;
  helpedToday: boolean;
  /** Absent when nothing can be harvested right now. */
  onPlotClick?: (plotIndex: number) => void;
  onBack: () => void;
}) {
  const readyCount = state.plots.filter((p) => p.status === 'ready' || p.status === 'wood_ready').length;
  const noop = () => {};
  const failed = (
    <div className="farm-down">
      <div className="farm-down-card">
        <div className="farm-down-icon">🚜</div>
        <h2>Ферма не завантажилась</h2>
        <p>Цьому пристрою не вдалося показати 3D-графіку.</p>
        <button type="button" className="btn btn-buy" onClick={onBack}>← Додому</button>
      </div>
    </div>
  );

  return (
    <>
      <FarmErrorBoundary fallback={failed}>
        <Suspense fallback={null}>
          <Farm3D farm={state} visiting onPlotClick={onPlotClick ?? noop} onAnimalClick={noop} />
        </Suspense>
      </FarmErrorBoundary>

      {/* whose farm this is, what you can do here, and the way home */}
      <div className="visit-bar">
        <button type="button" className="visit-home" onClick={onBack} aria-label="Повернутись на свою ферму">← Додому</button>
        <div className="visit-who">
          <span className="visit-avatar">{profile.avatar}</span>
          <div>
            <div className="visit-name">{profile.name}</div>
            <div className="visit-meta">
              ⭐ {profile.level}
              {online && <span className="visit-online">● онлайн</span>}
            </div>
          </div>
        </div>
        <div className={`visit-status ${helpedToday ? 'visit-status-done' : readyCount > 0 ? 'visit-status-go' : ''}`}>
          {helpedToday
            ? '✅ Допомогу надано'
            : readyCount > 0
              ? `Зберіть стиглі грядки: ${readyCount}`
              : 'Поки нічого не достигло'}
        </div>
      </div>
    </>
  );
}
