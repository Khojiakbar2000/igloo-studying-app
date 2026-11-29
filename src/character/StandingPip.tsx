import React, { useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { OnboardingPip } from '../onboarding/OnboardingPip';
import type { CharacterAction, CharacterEmotion } from './CharacterBehaviorController';
import { usePomodoro } from '../state/PomodoroContext';

export function PenguinProvider({ children }: { children: React.ReactNode }) { return <>{children}</>; }

/** Shared original sofa Pip for greetings, rewards and empty states on every platform. */
export function Penguin({ style, compact = false, friend = false, happy = false, hatching = false,
  emotion = happy ? 'happy' : 'curious', action = hatching ? 'hatch' : 'idle', reducedMotion = false, onPress,
}: {
  style?: StyleProp<ViewStyle>; compact?: boolean; friend?: boolean; happy?: boolean; hatching?: boolean;
  emotion?: CharacterEmotion; action?: CharacterAction; reducedMotion?: boolean; onPress?: () => void;
}) {
  const [greeting, setGreeting] = useState(0);
  const {timer}=usePomodoro();
  const size = compact ? 118 : 232;
  return <Pressable accessibilityRole="button" accessibilityLabel="Say hello to the penguin"
    onPress={() => { if (onPress) onPress(); else setGreeting(value => value + 1); }}
    style={[styles.wrap, { width: size, height: size * 1.1 }, style]}>
    <OnboardingPip interactive={false} emotion={emotion} action={greeting ? 'wave' : action} reactionKey={greeting}
      equipped={friend?{}:timer.home.wardrobe.equipped} enabled={!reducedMotion} style={StyleSheet.absoluteFill} />
    {friend && <View style={styles.friendClip} />}
  </Pressable>;
}
const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  friendClip: { position: 'absolute', right: '24%', top: '15%', width: 15, height: 10, borderRadius: 7,
    backgroundColor: '#E9B968', transform: [{ rotate: '-22deg' }], borderWidth: 1, borderColor: '#806329' },
});
