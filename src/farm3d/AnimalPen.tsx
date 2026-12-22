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
import { sfx, voice } from '../utils/farmSounds';

const isPet = (id: string) => id === 'cat' || id === 'dog';

/** Tyn: a woven wattle fence, with clay pots drying upside down on some of the stakes. */
function Fence({ pen, snow }: { pen: Rect; snow: boolean }) {
  const posts = useMemo(() => {
    const out: [number, number][] = [];
    const n = Math.max(4, Math.round(pen.w / 0.7));
    for (let i = 0; i <= n; i++) {
      const p = -pen.w / 2 + (i / n) * pen.w;
      out.push([p, -pen.d / 2], [p, pen.d / 2], [-pen.w / 2, p], [pen.w / 2, p]);
    }
    return out;
  }, [pen.w, pen.d]);
  return (
    <group>
      {posts.map(([x, z], i) => (
        <mesh key={i} castShadow position={[x, 0.36, z]}>
          <cylinderGeometry args={[0.045, 0.055, 0.72, 5]} />
          <Mat color="#7a5a3a" />
        </mesh>
      ))}
      {posts.map(([x, z], i) => (i % 7 === 3 ? (
        <mesh key={`pot-${i}`} castShadow position={[x, 0.8, z]}>
          <cylinderGeometry args={[0.07, 0.14, 0.22, 7]} />
          <Mat color={snow ? '#ffffff' : '#c9713c'} />
        </mesh>
      ) : null))}
      {/* woven bands: alternating shades read as wattle from this distance */}
      {[0.14, 0.27, 0.4, 0.53].map((y, band) => (
        <group key={y}>
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh castShadow position={[0, y, (side * pen.d) / 2]}>
                <boxGeometry args={[pen.w, 0.1, 0.07]} />
                <Mat color={band % 2 ? '#a9885c' : '#8f6f47'} />
              </mesh>
              <mesh castShadow position={[(side * pen.w) / 2, y, 0]}>
                <boxGeometry args={[0.07, 0.1, pen.d]} />
                <Mat color={band % 2 ? '#a9885c' : '#8f6f47'} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {snow && [-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[0, 0.6, (side * pen.d) / 2]}>
            <boxGeometry args={[pen.w, 0.04, 0.1]} />
            <Mat color="#ffffff" />
          </mesh>
          <mesh position={[(side * pen.w) / 2, 0.6, 0]}>
            <boxGeometry args={[0.1, 0.04, pen.d]} />
            <Mat color="#ffffff" />
          </mesh>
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
    // Tapping an animal that has nothing for you still gets an answer: it speaks.
    else if (action === 'info') voice(slot.animalId);
    else if (action === 'feed') {
      sfx.feed();
      dispatch({ type: 'FEED_ANIMAL', animalIndex: index });
      showToast(`${animal.emoji} нагодовано!`, 'earn');
    } else if (action === 'need-feed') {
      sfx.nope();
      showToast(`Потрібно ${getItemEmoji(animal.feedCrop)} для годування!`, 'info');
    }
  };

  const feedAll = () => {
    if (!hasHungry) {
      showToast('Всі тварини ситі! 😊', 'info');
      return;
    }
    sfx.feed();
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
        {/* Stop these from reaching the canvas, which would raycast them onto some plot. */}
        <div className="f3d-buttons" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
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
