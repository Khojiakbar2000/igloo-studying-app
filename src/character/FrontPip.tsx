import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { WinterLottie } from '../home/winter/WinterLottie';
import { useHomeMotionState } from '../home/useHomeMotion';
import type { WardrobeLayout } from '../home/state';
import { useCompanionName } from '../onboarding/ProfileProvider';
import { createFrontPipAnimation, type FrontPipAction } from '../onboarding/pipFrontAnimation';
import { fitFront } from '../wardrobe/lottieEquipment';
import { pipConfetti } from './reactions/pipConfetti';
import { colors } from '../theme';

const reactions: readonly {action:FrontPipAction;caption:string}[]=[
  {action:'wave',caption:'Hi, friend!'}, {action:'look',caption:'Hmm…'}, {action:'celebrate',caption:'Yay!'},
];
/** Shared front-view renderer for onboarding, You and the wardrobe. */
export function FrontPip({action='idle',reactionKey,enabled=true,animated=true,interactive=true,equipped,style,onReady,onFinish,loop,testID='front-pip'}:{
  action?:FrontPipAction;reactionKey?:string|number;enabled?:boolean;animated?:boolean;interactive?:boolean;equipped?:WardrobeLayout;
  style?:StyleProp<ViewStyle>;onReady?:()=>void;onFinish?:()=>void;loop?:boolean;testID?:string;
}){
  const name=useCompanionName();
  const {motion:canMove,reduced,active}=useHomeMotionState(enabled);
  const motion=canMove&&animated;
  const count=useRef(0),locked=useRef(false);
  const [reaction,setReaction]=useState<{id:number;action:FrontPipAction;caption:string}|null>(null);
  const [finished,setFinished]=useState<string|null>(null),[failed,setFailed]=useState<object|null>(null);
  const signature=action+'-'+String(reactionKey),repeat=loop??action==='idle';
  const performance=reaction?.action??(finished===signature&&!repeat?'idle':action);
  const frames=reaction?60:150;
  const data=useMemo(()=>{const source=createFrontPipAnimation(performance,frames);return equipped?fitFront(source,equipped):source;},[performance,frames,equipped]);
  const clearReaction=()=>{locked.current=false;setReaction(null);};
  useEffect(()=>{
    if(!reaction)return;
    const timeout=setTimeout(()=>{locked.current=false;setReaction(null);},2500);
    return()=>clearTimeout(timeout);
  },[reaction]);
  useEffect(()=>{if(!active){locked.current=false;setReaction(null);}},[active]);
  const tap=()=>{
    if(!interactive||!active||locked.current)return;
    locked.current=true;
    const selected=reactions[count.current%reactions.length];
    setReaction({...selected,id:++count.current});
  };
  const complete=()=>{
    if(reaction){clearReaction();return;}
    if(!repeat)setFinished(signature);
    onFinish?.();
  };
  const drawing=<>
    {failed===data?<Image source={require('../../assets/animations/pip-original/onboarding/neutral.png')} resizeMode="contain" style={StyleSheet.absoluteFill}/>:<WinterLottie key={reaction?.id??reactionKey} data={data} timeline={'front-'+performance} playing={motion} progress={reduced?0:undefined}
      loop={!reaction&&(repeat||performance==='idle')} onLoaded={onReady} onError={()=>{setFailed(data);onReady?.();clearReaction();onFinish?.();}} onFinish={complete}/>}
    {reaction&&<View pointerEvents="none" testID="front-pip-reaction" style={styles.caption}><Text accessibilityLiveRegion="polite" style={styles.captionText}>{reaction.caption}</Text></View>}
    {motion&&reaction?.action==='celebrate'&&<View pointerEvents="none" testID="front-pip-confetti" style={StyleSheet.absoluteFill}><WinterLottie data={pipConfetti} playing loop={false}/></View>}
  </>;
  return <View testID={testID} style={[styles.stage,style]}>
    {interactive?<Pressable accessibilityRole="button" accessibilityLabel={`Play with ${name}`} accessibilityHint="Tap for a wave, a curious look, or a happy celebration." disabled={!active} onPress={tap} style={styles.hit}>{drawing}</Pressable>:
      <View accessibilityLabel={`${name} facing you`} pointerEvents="none" style={StyleSheet.absoluteFill}>{drawing}</View>}
  </View>;
}
const styles=StyleSheet.create({stage:{width:'100%',height:'100%',position:'relative'},hit:{...StyleSheet.absoluteFillObject,minWidth:44,minHeight:44},caption:{position:'absolute',top:3,right:2,maxWidth:'95%',paddingHorizontal:9,paddingVertical:5,borderRadius:12,backgroundColor:colors.paper,borderWidth:1,borderColor:colors.line},captionText:{fontSize:11,lineHeight:15,fontWeight:'700',color:colors.ink}});
