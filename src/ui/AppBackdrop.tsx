import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, G, LinearGradient, Mask, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useHomeMotion } from '../home/useHomeMotion';
import { colors } from '../theme';

// Broad, irregular light cells. The pattern stays outside all illustrated room surfaces.
const reflections = [
  'M-45 48 C13 69 34 38 81 55 S151 106 191 83 S258 21 307 42 S369 100 450 67',
  'M-26 178 C22 143 49 165 87 144 S130 88 175 105 S224 171 274 154 S346 111 432 151',
  'M-34 286 C12 255 60 277 98 247 S157 209 204 232 S281 271 320 238 S382 216 443 244',
  'M53 -35 C25 15 81 55 65 98 S40 151 62 197 S98 247 76 304 S39 350 65 411',
  'M226 -29 C202 18 158 45 191 83 S222 134 200 181 S180 217 204 232 S243 306 225 368',
  'M364 -24 C337 15 307 42 326 86 S363 119 346 170 S302 199 320 238 S366 291 347 365',
];

export function AppBackdrop() {
  const motion = useHomeMotion();
  const drift = useSharedValue(0);
  useEffect(() => {
    if (motion) drift.value = withRepeat(withTiming(1, { duration: 18_000, easing: Easing.inOut(Easing.sin) }), -1, true);
    else cancelAnimation(drift);
    return () => cancelAnimation(drift);
  }, [drift, motion]);
  const reflectionStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: drift.value * 13 - 6 }, { translateY: -drift.value * 18 }, { scale: 1.06 + drift.value * .025 }],
  }));
  return <View testID="app-water-backdrop" pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.backdrop}>
    <Svg width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="app-water-base" x1="0" y1="0" x2=".25" y2="1">
          <Stop offset="0" stopColor={colors.iceBlue} stopOpacity=".76" />
          <Stop offset=".42" stopColor={colors.ice} />
          <Stop offset="1" stopColor={colors.cream} />
        </LinearGradient>
        <RadialGradient id="app-water-warm" cx="100%" cy="40%" rx="85%" ry="55%">
          <Stop offset="0" stopColor={colors.peach} stopOpacity=".22" />
          <Stop offset="1" stopColor={colors.peach} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={colors.snow} />
      <Rect width="100%" height="100%" fill="url(#app-water-base)" />
      <Rect width="100%" height="100%" fill="url(#app-water-warm)" />
    </Svg>
    <Animated.View style={[styles.light, reflectionStyle]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 460" preserveAspectRatio="xMidYMin slice">
        <Defs>
          <LinearGradient id="app-water-fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.snow} /><Stop offset=".35" stopColor={colors.snow} stopOpacity=".8" /><Stop offset="1" stopColor={colors.snow} stopOpacity="0" />
          </LinearGradient>
          <Mask id="app-water-mask"><Rect width="400" height="460" fill="url(#app-water-fade)" /></Mask>
        </Defs>
        <G mask="url(#app-water-mask)" fill="none" stroke={colors.snow} strokeLinecap="round">
          {reflections.map((path, i) => <G key={i}>
            <Path d={path} strokeWidth="18" opacity=".045" />
            <Path d={path} strokeWidth="7" opacity=".08" />
            <Path d={path} strokeWidth="2" opacity=".28" />
          </G>)}
        </G>
      </Svg>
    </Animated.View>
  </View>;
}
const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  light: { position: 'absolute', top: -20, left: -20, right: -20, height: 480 },
});
