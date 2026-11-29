import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { CharacterAction } from './model';
import type { WardrobeLayout } from '../home/state';
import { FrontPip } from '../character/FrontPip';
export function PipWardrobePreview({equipped,action,onReady,style,motion=true,onFinish}: {
  equipped:WardrobeLayout;action:CharacterAction;onReady?:()=>void;
  style?:StyleProp<ViewStyle>;motion?:boolean;onFinish?:()=>void;
}) {
  return <View testID="pip-wardrobe-preview" style={[styles.stage,style]}>
    <FrontPip action={action==='shiver'?'look':action} equipped={equipped} animated={motion} onReady={onReady} onFinish={onFinish} loop={!onFinish}/>
  </View>;
}
const styles=StyleSheet.create({stage:{width:'100%',aspectRatio:1,position:'relative'}});
