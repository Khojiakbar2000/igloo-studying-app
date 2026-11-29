import type { WardrobeLayout } from '../home/state';

/** Retain retired item ownership, but keep it out of current outfits. */
export function retiredWardrobeEquipment(id: string) {
  return id === 'cozy-headphones' || (id.startsWith('knight-') && id !== 'knight-helmet' && id !== 'knight-set');
}

/** Old complete knight looks now wear only the helmet, alongside normal accessories. */
export function currentWardrobeAppearance(outfit: WardrobeLayout): WardrobeLayout {
  const result = { ...outfit };
  for (const slot of Object.keys(result) as (keyof WardrobeLayout)[]) {
    if (slot !== 'skin' && result[slot] && retiredWardrobeEquipment(result[slot]!)) delete result[slot];
  }
  if (result.skin === 'knight-storybook') {
    result.head ??= 'knight-helmet';
    result.neck ??= 'scarf-teal';
    delete result.skin;
  }
  return result;
}
