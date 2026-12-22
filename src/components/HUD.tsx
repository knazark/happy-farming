import { Coin } from './Coin';
import { setViewMode } from '../farm3d/viewMode';
import { isSoundOn, setSoundOn } from '../utils/soundSettings';
import { useViewMode } from '../farm3d/useViewMode';
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../state/GameContext';
import { xpForLevel, MAX_LEVEL } from '../constants/game';
import { SEASON_INFO, WEATHER_INFO, SEASON_CROP_MULTIPLIER, SEASON_PRICE_MULTIPLIER, SEASON_DURATION } from '../constants/seasons';
import { showToast } from './Toast';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function HUD() {
  const navigate = useNavigate();
  const { state } = useGame();
  const xpNeeded = state.level >= MAX_LEVEL ? 0 : xpForLevel(state.level);
  const xpProgress = xpNeeded > 0 ? state.xp / xpNeeded : 1;
  const displayName = state.profile.name || 'Фермер';

  const season = SEASON_INFO[state.season];
  const weather = WEATHER_INFO[state.weather.type];
  const growthMod = SEASON_CROP_MULTIPLIER[state.season];
  const priceMod = SEASON_PRICE_MULTIPLIER[state.season];

  // Tick every second for timers
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const now = Date.now();
  const seasonTimeLeft = Math.max(0, Math.ceil(SEASON_DURATION - (now - state.seasonStartedAt) / 1000));
  const weatherTimeLeft = Math.max(0, Math.ceil((state.weather.changesAt - now) / 1000));

  const [nightMode, setNightMode] = useState(false);
  const { mode: viewMode, canUse3d } = useViewMode();
  const [soundOn, setSoundOnState] = useState(() => isSoundOn());

  // Restore night mode on mount
  useEffect(() => {
    try {
      if (localStorage.getItem('hf_night') === '1') {
        document.documentElement.classList.add('night-mode');
        setNightMode(true);
      }
    } catch {}
  }, []);

  const toggleNightMode = useCallback(() => {
    const isNight = document.documentElement.classList.toggle('night-mode');
    setNightMode(isNight);
    showToast(isNight ? '🌙 Нічний режим!' : '☀️ День повернувся!', 'earn');
    try { localStorage.setItem('hf_night', isNight ? '1' : ''); } catch {}
  }, []);

  return (
    <div className="hud">
      <div className="hud-left">
        <button className="hud-profile-btn" onClick={() => navigate('/profile')} title="Редагувати профіль" aria-label="Редагувати профіль">
          {state.profile.avatar}
        </button>
        <div>
          <h1 className="hud-title">{displayName}</h1>
          <div className="hud-level">
            <span className="hud-level-badge">⭐ {state.level}</span>
            {state.level < MAX_LEVEL && (
              <>
                <div className="hud-xp-bar">
                  <div className="hud-xp-fill" style={{ width: `${xpProgress * 100}%` }} />
                </div>
                <span className="hud-xp-label">{state.xp}/{xpNeeded}</span>
              </>
            )}
            {state.level >= MAX_LEVEL && (
              <span className="hud-level-badge">MAX</span>
            )}
          </div>
        </div>
      </div>
      <div className="hud-right">
        <div className="hud-env">
          <div className="hud-env-item">
            <span className="hud-env-emoji">{season.emoji}</span>
            <div className="hud-env-col">
              <span className="hud-env-name">{season.name}</span>
              <span className="hud-env-desc">{season.description}</span>
              <span className="hud-env-timer">{formatTime(seasonTimeLeft)}</span>
            </div>
          </div>
          <div className="hud-env-item">
            <span className="hud-env-emoji">{weather.emoji}</span>
            <div className="hud-env-col">
              <span className="hud-env-name">{weather.name}</span>
              <span className="hud-env-desc">{weather.effect}</span>
              <span className="hud-env-timer">{formatTime(weatherTimeLeft)}</span>
            </div>
          </div>
          {(growthMod !== 1 || priceMod !== 1) && (
            <div className="hud-mods">
              {growthMod !== 1 && (
                <span className={`hud-mod ${growthMod < 1 ? 'hud-mod--good' : 'hud-mod--bad'}`}>
                  🌱 {growthMod < 1 ? '↑' : '↓'}{Math.round(Math.abs(1 - growthMod) * 100)}%
                </span>
              )}
              {priceMod !== 1 && (
                <span className={`hud-mod ${priceMod > 1 ? 'hud-mod--good' : 'hud-mod--bad'}`}>
                  <Coin /> {priceMod > 1 ? '↑' : '↓'}{Math.round(Math.abs(1 - priceMod) * 100)}%
                </span>
              )}
            </div>
          )}
        </div>
        <button
          className="hud-night-btn"
          onClick={toggleNightMode}
          title={nightMode ? 'Денний режим' : 'Нічний режим'}
          aria-label={nightMode ? 'Денний режим' : 'Нічний режим'}
        >
          {nightMode ? '☀️' : '🌙'}
        </button>
        <button
          className="hud-night-btn"
          onClick={() => {
            setSoundOn(!soundOn);
            setSoundOnState(!soundOn);
          }}
          title={soundOn ? 'Вимкнути звук' : 'Увімкнути звук'}
          aria-label={soundOn ? 'Вимкнути звук' : 'Увімкнути звук'}
        >
          {soundOn ? '🔊' : '🔇'}
        </button>
        {canUse3d && viewMode === '2d' && (
          // Only shown when 3D failed and the game fell back: lets the player try it again.
          <button
            className="hud-night-btn hud-view-btn"
            onClick={() => setViewMode('3d')}
            title="Спробувати 3D ще раз"
            aria-label="Спробувати 3D ще раз"
          >
            3D
          </button>
        )}
        <span className="hud-coins"><Coin /> {state.coins}</span>
      </div>
    </div>
  );
}
