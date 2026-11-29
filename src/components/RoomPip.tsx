import React, {useEffect} from 'react';
import type {StyleProp,ViewStyle} from 'react-native';
import type {WardrobeLayout} from '../home/state';
import {Pip} from '../character/Pip';
import {ChairEquipment} from '../wardrobe/ChairEquipment';
export function RoomCharacter({walking=false,performanceFrame=null,celebrate=false,reducedMotion=false,onPerformanceReady,equipped,style,enabled=true}: {
  walking?:boolean;performanceFrame?:number|null;celebrate?:boolean;reducedMotion?:boolean;
  onPerformanceReady?:()=>void;equipped?:WardrobeLayout;style?:StyleProp<ViewStyle>;idleEyes?:React.ReactNode;enabled?:boolean;
}) {
  useEffect(()=>{onPerformanceReady?.();},[onPerformanceReady]);
  return performanceFrame!==null?<ChairEquipment frame={performanceFrame} equipped={equipped??{}}/>:
    <Pip pose="sitting" action={celebrate?'celebrate':'idle'} equipped={equipped}
      enabled={enabled&&!reducedMotion} style={style} label="Pip seated in the igloo room"/>;
}
