import { iconUrl } from '../utils/itemIcon';

/**
 * A crop or an animal as it looks on the farm (a render of its 3D model), sized like the
 * emoji it replaces: 1.25em of the surrounding text unless `size` is given. Anything
 * without a model shows `fallback`, its emoji.
 */
export function ItemIcon({ id, fallback, size }: { id: string; fallback: string; size?: number | string }) {
  const url = iconUrl(id);
  if (!url) return <>{fallback}</>;
  return <img className="item-icon" src={url} alt="" draggable={false} style={size ? { width: size, height: size } : undefined} />;
}
