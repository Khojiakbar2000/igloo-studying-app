import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, type } from '../theme';

const starLantern = require('../../assets/environments/onboarding/pip-star-lantern-widget.jpg');

export function StudyWidget({ focused, target, streak }: {
  focused: number;
  target: number;
  streak: number;
}) {
  const progress = target > 0 ? Math.min(focused / target, 1) : 0;
  const streakLabel = streak === 1 ? '1 day streak' : `${streak} day streak`;
  return (
    <View style={styles.widget} testID="study-widget">
      <Image accessible={false} source={starLantern} resizeMode="cover" style={styles.art} />
      <View style={styles.details}>
        <Text style={styles.caption}>Today’s focus</Text>
        <View accessible accessibilityLabel={`${focused} of ${target} focus minutes today`} style={styles.minutes}>
          <Text style={styles.focused}>{focused}</Text>
          <Text style={styles.target}>/ {target} min</Text>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Daily focus target"
          accessibilityValue={{ min: 0, max: target, now: Math.min(focused, target) }}
          style={styles.track}
        >
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        {streak > 0 && (
          <View style={styles.streak}>
            <View style={styles.streakDot} />
            <Text style={styles.streakLabel}>{streakLabel}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

export function StudyWidgetPreview() {
  return (
    <SafeAreaView style={styles.preview}>
      <View style={styles.previewContent}>
        <Text accessibilityRole="header" style={styles.previewTitle}>Home screen widget</Text>
        <Text style={styles.previewCaption}>Design preview · Sample study data</Text>
        <StudyWidget focused={20} target={25} streak={3} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  widget: {
    width: '100%', minHeight: 144, aspectRatio: 2.2, flexDirection: 'row', alignItems: 'stretch',
    overflow: 'hidden', borderRadius: 24, backgroundColor: '#152039',
  },
  details: { width: '54%', justifyContent: 'center', paddingHorizontal: 17, paddingVertical: 14, gap: 6 },
  caption: { ...type.caption, color: '#C9DAF2' },
  minutes: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 },
  focused: { fontSize: 40, lineHeight: 44, fontWeight: '800', letterSpacing: -1.5, fontVariant: ['tabular-nums'], color: colors.snow },
  target: { ...type.caption, fontVariant: ['tabular-nums'], color: '#C9DAF2' },
  track: { height: 4, borderRadius: 2, backgroundColor: '#526581', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2, backgroundColor: colors.gold },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  streakDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.gold },
  streakLabel: { ...type.caption, color: colors.gold },
  art: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  preview: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.ice },
  previewContent: { width: '100%', maxWidth: 404, paddingHorizontal: 22, gap: 12 },
  previewTitle: { ...type.display, color: colors.ink },
  previewCaption: { ...type.body, color: colors.muted, marginBottom: 4 },
});
