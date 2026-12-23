import { Coin } from './Coin';
import { ItemIcon } from './ItemIcon';
import { useState } from 'react';
import { CROPS } from '../constants/crops';
import { cropChoices } from './cropChoices';
import { sfx } from '../utils/farmSounds';
import '../styles/cropSelector.css';
import { useGame } from '../state/GameContext';
import { SEASON_INFO } from '../constants/seasons';
import { AUTO_PLANTER_MAX_PLOTS } from '../constants/game';
import { showToast } from './Toast';
import type { CropId } from '../types';

interface CropSelectorProps {
  plotIndex: number;
  position: { x: number; y: number };
  onClose: () => void;
}

const LAST_CROP_KEY = 'hf_last_crop';

function recallCrop(): string | null {
  try {
    return localStorage.getItem(LAST_CROP_KEY);
  } catch {
    return null;
  }
}

function rememberCrop(id: CropId): void {
  try {
    localStorage.setItem(LAST_CROP_KEY, id);
  } catch {
    // Private mode: the shortcut just does not appear next time.
  }
}

function formatGrowth(seconds: number): string {
  if (seconds < 60) return `${seconds}с`;
  const rest = seconds % 60;
  return `${Math.floor(seconds / 60)}хв${rest ? ` ${rest}с` : ''}`;
}

export function CropSelector({ plotIndex, onClose }: CropSelectorProps) {
  const { state, dispatch } = useGame();
  const plot = state.plots[plotIndex];
  const isGrowing = plot?.status === 'growing';
  // If plot is growing, open in auto-mode only (can't plant on a growing plot)
  const [autoMode, setAutoMode] = useState(isGrowing && state.hasAutoPlanter);
  const currentAutoCrop = plot && 'autoCropId' in plot ? plot.autoCropId : undefined;
  const autoCount = state.plots.filter(
    (p, i) => i !== plotIndex && 'autoCropId' in p && p.autoCropId
  ).length;
  const canSetAuto = autoCount < AUTO_PLANTER_MAX_PLOTS;

  const { available, unavailable } = cropChoices({
    level: state.level,
    season: state.season,
    coins: state.coins,
    free: autoMode,
  });
  // One tap to repeat the previous planting, when that crop can still be planted and paid for.
  const [lastId] = useState(recallCrop);
  const last = available.find((c) => c.crop.id === lastId && c.affordable);

  const handleSelect = (cropId: CropId) => {
    if (autoMode) {
      if (!canSetAuto && !currentAutoCrop) {
        showToast(`🌾 Максимум ${AUTO_PLANTER_MAX_PLOTS} ділянок для автопосіву`, 'info');
        return;
      }
      dispatch({ type: 'SET_AUTO_CROP', plotIndex, cropId });
      const crop = CROPS[cropId];
      showToast(`🔄 Автопосів: ${crop.emoji} ${crop.name}`, 'earn');
      onClose();
      return;
    }
    const crop = CROPS[cropId];
    rememberCrop(cropId);
    sfx.plant();
    showToast(`${crop.emoji} ${crop.name} посаджено! −${crop.seedPrice}💰`, 'spend');
    dispatch({ type: 'PLANT_CROP', plotIndex, cropId });
    onClose();
  };

  const handleClearAuto = () => {
    dispatch({ type: 'CLEAR_AUTO_CROP', plotIndex });
    showToast('🔄 Автопосів вимкнено', 'info');
    onClose();
  };

  return (
    <>
      <h2 className="crop-selector-title">
        {autoMode ? '🔄 Автопосів' : '🌱 Оберіть культуру'}
      </h2>

        {state.hasAutoPlanter && (
          <div style={{ display: 'flex', gap: '6px', marginBottom: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {!isGrowing && (
              <button
                className={`btn ${!autoMode ? 'btn-buy' : ''}`}
                style={{ fontSize: '13px', padding: '4px 10px' }}
                onClick={() => setAutoMode(false)}
              >
                🌱 Посадити
              </button>
            )}
            <button
              className={`btn ${autoMode ? 'btn-buy' : ''}`}
              style={{ fontSize: '13px', padding: '4px 10px' }}
              onClick={() => setAutoMode(true)}
            >
              🔄 Автопосів ({autoCount}/{AUTO_PLANTER_MAX_PLOTS})
            </button>
            {currentAutoCrop && (
              <button
                className="btn"
                style={{ fontSize: '13px', padding: '4px 10px', color: '#E53935' }}
                onClick={handleClearAuto}
              >
                ❌ Скинути
              </button>
            )}
          </div>
        )}
        {last && !autoMode && (
          <button className="cs-again" onClick={() => handleSelect(last.crop.id)}>
            <span className="cs-again-emoji"><ItemIcon id={last.crop.id} fallback={last.crop.emoji} size="1.35em" /></span>
            <span>Як минулого разу: <b>{last.crop.name}</b></span>
            <span className="cs-price">{last.crop.seedPrice}<Coin /></span>
          </button>
        )}

        <div className="cs-grid">
          {available.map(({ crop, affordable, missing, best, fastest, seasonBonus }) => (
            <button
              key={crop.id}
              className={`cs-card ${affordable ? '' : 'cs-card-poor'} ${best ? 'cs-card-best' : ''}`}
              disabled={!affordable}
              onClick={() => handleSelect(crop.id)}
            >
              {(best || fastest || seasonBonus) && (
                <span className="cs-badges">
                  {best && <span className="cs-badge cs-badge-best"><Coin /> вигідно</span>}
                  {fastest && <span className="cs-badge cs-badge-fast">⚡ швидко</span>}
                  {seasonBonus && <span className="cs-badge cs-badge-season">{SEASON_INFO[state.season].emoji} сезон</span>}
                </span>
              )}
              <span className="cs-emoji"><ItemIcon id={crop.id} fallback={crop.emoji} size="1.5em" /></span>
              <span className="cs-name">{crop.name}</span>
              <span className="cs-facts">
                <span>⏱ {formatGrowth(crop.growthTime)}</span>
                <span className="cs-profit">+{crop.sellPrice - crop.seedPrice}<Coin /></span>
              </span>
              <span className={`cs-price ${affordable ? '' : 'cs-price-no'}`}>
                {affordable ? <>{crop.seedPrice}<Coin /></> : <>бракує {missing}<Coin /></>}
              </span>
            </button>
          ))}
        </div>

        {unavailable.length > 0 && (
          <details className="cs-later">
            <summary>Поки недоступні ({unavailable.length})</summary>
            <div className="cs-later-list">
              {unavailable.map(({ crop, reason }) => (
                <span key={crop.id} className="cs-chip">
                  {reason === 'level' ? <ItemIcon id="ui-lock" fallback="🔒" /> : <ItemIcon id={crop.id} fallback={crop.emoji} />} {crop.name}
                  <small>
                    {reason === 'level'
                      ? `рівень ${crop.unlockLevel}`
                      : `${SEASON_INFO[crop.seasonOnly!].emoji} ${SEASON_INFO[crop.seasonOnly!].name.toLowerCase()}`}
                  </small>
                </span>
              ))}
            </div>
          </details>
        )}
    </>
  );
}
