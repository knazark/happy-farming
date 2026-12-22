import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { useGame } from '../state/GameContext';
import { ANIMALS } from '../constants/animals';
import { MAX_ANIMALS } from '../constants/game';
import { getItemEmoji } from '../utils/items';
import { showToast } from '../components/Toast';
import { animalClickAction, animalStatus } from './animalStatus';
import { penSpot, type Rect } from './layout';
import { Animal3D } from './Animal3D';
import { Mat } from './Mat';

const isPet = (id: string) => id === 'cat' || id === 'dog';

function Fence({ pen, snow }: { pen: Rect; snow: boolean }) {
  const posts = useMemo(() => {
    const out: [number, number][] = [];
    const n = Math.max(4, Math.round(pen.w / 0.85));
    for (let i = 0; i <= n; i++) {
      const p = -pen.w / 2 + (i / n) * pen.w;
      out.push([p, -pen.d / 2], [p, pen.d / 2], [-pen.w / 2, p], [pen.w / 2, p]);
    }
    return out;
  }, [pen.w, pen.d]);
  return (
    <group>
      {posts.map(([x, z], i) => (
        <mesh key={i} castShadow position={[x, 0.3, z]}>
          <boxGeometry args={[0.12, 0.6, 0.12]} />
          <Mat color="#c9a26b" />
        </mesh>
      ))}
      {snow && posts.map(([x, z], i) => (
        <mesh key={`snow-${i}`} position={[x, 0.63, z]}>
          <boxGeometry args={[0.16, 0.06, 0.16]} />
          <Mat color="#ffffff" />
        </mesh>
      ))}
      {[0.22, 0.44].map((y) => (
        <group key={y}>
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh castShadow position={[0, y, (side * pen.d) / 2]}>
                <boxGeometry args={[pen.w, 0.07, 0.05]} />
                <Mat color="#dbb67f" />
              </mesh>
              <mesh castShadow position={[(side * pen.w) / 2, y, 0]}>
                <boxGeometry args={[0.05, 0.07, pen.d]} />
                <Mat color="#dbb67f" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

export function AnimalPen({ pen, petArea, now, snow, onAnimalClick, onOpenShop }: {
  pen: Rect;
  /** The cat and the dog live by the doghouse instead of in the pen. */
  petArea: Rect;
  snow: boolean;
  now: number;
  onAnimalClick: (animalIndex: number) => void;
  onOpenShop?: () => void;
}) {
  const { state, dispatch } = useGame();
  const animals = state.animals;
  const maxAnimals = state.maxAnimals ?? MAX_ANIMALS;
  const hasHungry = animals.some((s) => (s.feedsLeft ?? 0) <= 0);

  const handleClick = (index: number) => {
    const slot = animals[index];
    if (!slot) return;
    const animal = ANIMALS[slot.animalId];
    const action = animalClickAction(
      animalStatus(slot, now, state.feedActiveUntil),
      state.inventory[animal.feedCrop] ?? 0,
    );
    if (action === 'collect') onAnimalClick(index);
    else if (action === 'feed') {
      dispatch({ type: 'FEED_ANIMAL', animalIndex: index });
      showToast(`${animal.emoji} нагодовано!`, 'earn');
    } else if (action === 'need-feed') {
      showToast(`Потрібно ${getItemEmoji(animal.feedCrop)} для годування!`, 'info');
    }
  };

  const feedAll = () => {
    if (!hasHungry) {
      showToast('Всі тварини ситі! 😊', 'info');
      return;
    }
    dispatch({ type: 'FEED_ALL_ANIMALS' });
    showToast('🌾 Нагодовано тварин!', 'earn');
  };

  return (
    <>
      <group position={[pen.cx, 0, pen.cz]}>
        <mesh receiveShadow position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[pen.w, pen.d]} />
          <Mat color={snow ? '#e4e0d6' : '#d7c79a'} />
        </mesh>
        <Fence pen={pen} snow={snow} />
      </group>

      {animals.map((slot, i) => (
        <Animal3D
          key={i}
          slot={slot}
          status={animalStatus(slot, now, state.feedActiveUntil)}
          pen={isPet(slot.animalId) ? petArea : pen}
          start={penSpot(i, Math.max(animals.length, 1), isPet(slot.animalId) ? petArea : pen)}
          onClick={() => handleClick(i)}
        />
      ))}

      <Html position={[pen.cx + pen.w / 2, 0.2, pen.cz + pen.d / 2 + 0.5]} center zIndexRange={[6, 0]}>
        <div className="f3d-buttons">
          {hasHungry && (
            <button type="button" className="f3d-btn" onClick={feedAll}>🌾 Годувати всіх</button>
          )}
          {animals.length < maxAnimals && (
            <button type="button" className="f3d-btn f3d-btn-plain" onClick={onOpenShop} aria-label="Купити тварину">
              + Тварина
            </button>
          )}
        </div>
      </Html>
    </>
  );
}
