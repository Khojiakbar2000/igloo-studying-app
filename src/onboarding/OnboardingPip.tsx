import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { CharacterAction, CharacterEmotion } from '../character/CharacterBehaviorController';
import { FrontPip } from '../character/FrontPip';
import type { FrontPipAction } from './pipFrontAnimation';
import type { WardrobeLayout } from '../home/state';
export function OnboardingPip({emotion='curious',action='idle',reactionKey,enabled=true,interactive=true,style,equipped}: {
  emotion?:CharacterEmotion;action?:CharacterAction;reactionKey?:string|number;enabled?:boolean;interactive?:boolean;style?:StyleProp<ViewStyle>;
  equipped?:WardrobeLayout;
}) {
  const requested:FrontPipAction=action==='wave'||action==='celebrate'?action:action==='react'?'look':'idle';
  return <FrontPip action={requested} reactionKey={reactionKey} enabled={enabled} interactive={interactive} equipped={equipped} style={style} testID="onboarding-pip"/>;
}
