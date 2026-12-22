// Development only (route /dev): the whole game on local state, with no Firebase reads or writes.
// Lets the farm be exercised in a browser without creating a player in the real database.
import { useEffect, useReducer } from 'react';
import { GameContext } from '../state/GameContext';
import { gameReducer, createInitialState } from '../state/gameReducer';
import { GameContent } from '../App';

function initialState() {
  const s = createInitialState();
  return {
    ...s,
    profile: { ...s.profile, name: 'Офлайн', password: 'offline' },
    coins: 5000,
    level: 12,
  };
}

export default function OfflineGame() {
  const [state, dispatch] = useReducer(gameReducer, null, initialState);
  useEffect(() => {
    const id = setInterval(() => dispatch({ type: 'TICK', now: Date.now() }), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <GameContext.Provider value={{ state, dispatch }}>
      <GameContent />
    </GameContext.Provider>
  );
}
