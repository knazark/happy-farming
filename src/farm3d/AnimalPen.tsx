import { maturity } from './animalAge';
import { floatUp, flyToPurse } from './fly';
import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { useGame } from '../state/GameContext';
import { ANIMALS } from '../constants/animals';
import { MAX_ANIMALS } from '../constants/game';
import { getItemEmoji } from '../utils/items';
import { showToast } from '../components/Toast';
import { animalClickAction, animalStatus } from './animalStatus';
import { animalZone, penSpot, type Rect, type Zone } from './layout';
import { Shed } from './Buildings';
import { Animal3D } from './Animal3D';
import { Mat } from './Mat';
import { earthMaterial } from './style';
import { sfx, voice } from '../utils/farmSounds';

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

/** A fenced yard: trodden ground inside a wattle fence. */
function Yard({ rect, snow, ground }: { rect: Rect; snow: boolean; ground: string }) {
  return (
    <group position={[rect.cx, 0, rect.cz]}>
      <mesh receiveShadow position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[rect.w, rect.d]} />
        <primitive object={earthMaterial(snow ? '#e4e0d6' : ground)} attach="material" />
      </mesh>
      <Fence pen={rect} snow={snow} />
    </group>
  );
}

export function AnimalPen({ zones, pond, now, snow, onAnimalClick, onOpenShop }: {
  /** Where each kind of animal lives; different animals are kept apart. */
  zones: Record<Zone, Rect>;
  /** Centre of the pond. */
  pond: [number, number];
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
    if (action === 'collect') {
      flyToPurse(animal.productEmoji);
      onAnimalClick(index);
    }
    // Tapping an animal that has nothing for you still gets an answer: it speaks, and loves being petted.
    else if (action === 'info') {
      voice(slot.animalId);
      floatUp('❤️');
    } else if (action === 'feed') {
      floatUp(getItemEmoji(animal.feedCrop), 2);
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

  const pen = zones.pasture;
  // Each animal's place among its own kind, for a starting spot in its zone.
  const placed = useMemo(() => {
    const counts: Partial<Record<Zone, number>> = {};
    const seats = animals.map((slot) => {
      const zone = animalZone(slot.animalId);
      const seat = counts[zone] ?? 0;
      counts[zone] = seat + 1;
      return { zone, seat };
    });
    return seats.map((s) => ({ ...s, of: counts[s.zone] ?? 1 }));
  }, [animals]);

  return (
    <>
      <Yard rect={zones.pasture} snow={snow} ground="#d7c79a" />
      <Yard rect={zones.poultry} snow={snow} ground="#dccfa6" />
      <Shed at={[zones.poultry.cx - zones.poultry.w / 2 + 1.3, zones.poultry.cz - zones.poultry.d / 2 + 1.1]} size={[1.7, 1.1, 1.3]} wall="#fbf7ee" snow={snow} />
      <Yard rect={zones.pigsty} snow={snow} ground="#8a6a4a" />
      <Shed at={[zones.pigsty.cx + zones.pigsty.w / 2 - 1.3, zones.pigsty.cz - zones.pigsty.d / 2 + 1.0]} size={[1.8, 1.0, 1.2]} wall="#9a7650" snow={snow} />
      {/* trough */}
      <mesh castShadow position={[zones.pigsty.cx - 1.2, 0.14, zones.pigsty.cz + 1.2]}>
        <boxGeometry args={[1.3, 0.28, 0.5]} />
        <Mat color="#6d4c35" />
      </mesh>
      <Yard rect={zones.hutch} snow={snow} ground="#cfd6a0" />
      <Shed at={[zones.hutch.cx, zones.hutch.cz - zones.hutch.d / 2 + 0.8]} size={[1.6, 0.8, 0.9]} wall="#9a7650" snow={snow} />

      {animals.map((slot, i) => {
        const { zone, seat, of } = placed[i] ?? { zone: 'pasture' as Zone, seat: 0, of: 1 };
        const area = zones[zone];
        // Hives stand in a row; everything else starts on a grid inside its zone.
        const start: [number, number] = zone === 'apiary'
          ? [area.cx - area.w / 2 + 0.7 + seat * 1.35, area.cz]
          : penSpot(seat, of, area);
        return (
          <Animal3D
            key={i}
            slot={slot}
            status={animalStatus(slot, now, state.feedActiveUntil)}
            grown={maturity(slot, now)}
            pen={area}
            swim={zone === 'water' && !snow ? pond : undefined}
            start={start}
            onClick={() => handleClick(i)}
          />
        );
      })}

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
