import React from 'react';
import type { WardrobeLayout } from '../home/state';
import { Pip } from '../character/Pip';
/** Chair poses use the same geometry/outfit; scene contact paths own travel. */
export function ChairEquipment({frame,equipped}: {frame:number;equipped:WardrobeLayout;eyes?:React.ReactNode}) {
  return <Pip equipped={equipped} pose="sitting" action="idle" frame={0} testID="pip-chair-outfit"/>;
}
