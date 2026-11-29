import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { WinterLottie } from '../home/winter/WinterLottie';
import { useHomeMotionState } from '../home/useHomeMotion';
import type { WardrobeLayout } from '../home/state';
import { createPipAnimation, type PipMotion, type PipPose, type PipProp } from './pipAnimation';
import { usePomodoro } from '../state/PomodoroContext';

/** The shared renderer for Pip. Pose/props/outfit never change the base anatomy. */
export function Pip({ action='idle',pose='sitting',prop='none',equipped,enabled=true,reactionKey,
  style,onReady,onFinish,frame,label='Pip',testID='pip-character',loop }: {
  action?: PipMotion; pose?: PipPose; prop?: PipProp; equipped?: WardrobeLayout;
  enabled?: boolean; reactionKey?: number|string; style?: StyleProp<ViewStyle>;
  onReady?:()=>void; onFinish?:()=>void; frame?:number; label?:string; testID?:string; loop?:boolean;
}) {
  const { motion, reduced } = useHomeMotionState(enabled);
  const {timer}=usePomodoro();
  const outfit=equipped??timer.home.wardrobe.equipped;
  const [failed,setFailed]=useState<object|null>(null);
  const signature=action+'-'+String(reactionKey);
  const [finished,setFinished]=useState<string|null>(null);
  const repeat=loop??['idle','study','sleep'].includes(action);
  const performance=finished===signature&&!repeat?'idle':action;
  const data = useMemo(()=>createPipAnimation(performance,outfit,{pose,prop,frame,frames:150}),[performance,outfit,pose,prop,frame]);
  return <View accessibilityLabel={label} testID={testID} pointerEvents="none" style={[styles.stage,style]}>
    {failed===data?<Image source={require('../../assets/animations/pip-original/fallback.png')} resizeMode="contain" style={StyleSheet.absoluteFill}/>:<WinterLottie key={reactionKey} data={data} timeline={pose+'-'+performance+'-'+prop}
      playing={motion && frame===undefined} progress={frame!==undefined||reduced?0:undefined}
      loop={!onFinish&&(repeat||performance==='idle')} onLoaded={onReady} onError={()=>{setFailed(data);onReady?.();onFinish?.();}} onFinish={()=>{if(onFinish)onFinish();else setFinished(signature);}} />}
  </View>;
}
const styles=StyleSheet.create({stage:{width:'100%',height:'100%',position:'relative'}});
