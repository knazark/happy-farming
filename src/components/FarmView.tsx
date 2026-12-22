import { useState, useEffect, useMemo } from 'react';
import { useGame } from '../state/GameContext';
import { getPerPlotUnlockInfo } from '../engine/economy';
import { PlotCell } from './PlotCell';
import { AnimalsList } from './AnimalsList';

interface FarmViewProps {
  onPlotClick: (plotIndex: number) => void;
  onAnimalClick: (animalIndex: number) => void;
  onOpenShop?: () => void;
}

export function FarmView({ onPlotClick, onAnimalClick, onOpenShop }: FarmViewProps) {
  const { state } = useGame();
  const [hoveredPlot, setHoveredPlot] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Update time for animations at ~4fps (enough for timers)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const unlockMap = useMemo(
    () => getPerPlotUnlockInfo(state.plots, state.level, state.coins),
    [state.plots, state.level, state.coins],
  );

  return (
    <div className="farm-view">
      {/* Plot grid */}
      <div className="farm-grid">
        {state.plots.map((plot, i) => (
          <PlotCell
            key={i}
            plot={plot}
            index={i}
            now={now}
            unlockInfo={unlockMap.get(i)}
            isHovered={hoveredPlot === i}

            onClick={() => onPlotClick(i)}
            onMouseEnter={() => setHoveredPlot(i)}
            onMouseLeave={() => setHoveredPlot(null)}
          />
        ))}
      </div>

      <AnimalsList onAnimalClick={onAnimalClick} onOpenShop={onOpenShop} />
    </div>
  );
}
