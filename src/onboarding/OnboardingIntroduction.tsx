import React, { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackHandler, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { FrontPip } from '../character/FrontPip';
import { useHomeMotionState } from '../home/useHomeMotion';
import { AppBackdrop } from '../ui/AppBackdrop';
import { Button, Chevron, IconButton, Segmented } from '../ui/Controls';
import { colors, metrics, type } from '../theme';
import { INTRODUCTION_KEY, INTRODUCTION_PAGES, restoreIntroduction, type Introduction } from './introduction';

const landscape = require('../../assets/environments/onboarding/landscape.jpg');
const snowyField = require('../../assets/environments/onboarding/snowfield.jpg');
const studyRoom = require('../../assets/environments/igloo/study-together-layers/room-floor-background-warm-nordic.jpg');
const finishedIgloo = require('../../assets/animations/pip/winter/construction/igloo-complete.png');
const sessionLengths = [
  { id: '15', label: '15 min' },
  { id: '25', label: '25 min' },
  { id: '50', label: '50 min' },
] as const;

let writes = Promise.resolve();
function persist(value: Introduction) {
  const task = writes.catch(() => undefined).then(() => AsyncStorage.setItem(INTRODUCTION_KEY, JSON.stringify(value)));
  writes = task;
  return task;
}

/** An additive introduction. The existing story/profile flow is mounted unchanged afterward. */
export function OnboardingIntroduction({ children, enabled, preview = false }: {
  children: React.ReactNode; enabled: boolean; preview?: boolean;
}) {
  const [state, setState] = useState<Introduction | null>(preview ? restoreIntroduction(null) : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const finishing = useRef(false);
  useEffect(() => {
    if (!enabled || preview) return;
    let alive = true;
    void AsyncStorage.getItem(INTRODUCTION_KEY).then(raw => {
      let value: unknown;
      try { value = JSON.parse(raw ?? 'null'); } catch { value = null; }
      if (alive) setState(restoreIntroduction(value));
    }).catch(() => { if (alive) setState(restoreIntroduction(null)); });
    return () => { alive = false; };
  }, [enabled, preview]);
  if (!enabled || state?.completed) return <>{children}</>;
  if (!state) return <View style={styles.loading}><AppBackdrop /></View>;

  const move = (page: Introduction['page']) => {
    if (busy) return;
    const next = { ...state, page };
    setState(next); setError('');
    if (!preview) void persist(next).catch(() => setError('Your intro progress couldn’t be saved. You can still continue.'));
  };
  const complete = async () => {
    if (finishing.current) return;
    finishing.current = true; setBusy(true); setError('');
    const next = { ...state, completed: true };
    try {
      if (!preview) await persist(next);
      setState(next);
    } catch {
      finishing.current = false; setBusy(false); setError('Couldn’t save your introduction. Please try again.');
    }
  };
  return <IntroductionScreen page={state.page} onPage={move} onComplete={() => void complete()} busy={busy} error={error} />;
}

function IntroductionScreen({ page, onPage, onComplete, busy, error }: {
  page: Introduction['page']; onPage: (page: Introduction['page']) => void; onComplete: () => void; busy: boolean; error: string;
}) {
  const { height } = useWindowDimensions();
  const { motion } = useHomeMotionState();
  const [minutes, setMinutes] = useState<'15' | '25' | '50'>('25');
  const sceneHeight = Math.max(220, Math.min(360, height - 370));
  const copy = INTRODUCTION_PAGES[page];
  const background = [landscape, studyRoom, snowyField][page];
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (busy) return true;
      if (page === 0) return false;
      onPage((page - 1) as Introduction['page']); return true;
    });
    return () => listener.remove();
  }, [busy, onPage, page]);
  return (
    <View testID="onboarding-introduction" style={styles.screen}>
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safe}>
        <AppBackdrop />
        <View style={styles.shell}>
          <View style={styles.header}>
            {page > 0 ? (
              <IconButton label="Previous introduction screen" disabled={busy} onPress={() => onPage(page === 2 ? 1 : 0)}>
                <Chevron direction="back" />
              </IconButton>
            ) : <View style={styles.backSpace} />}
            <Text style={styles.wordmark}>IGLOO</Text>
            <View
              accessibilityRole="progressbar"
              accessibilityLabel="Introduction progress"
              accessibilityValue={{ min: 1, max: 3, now: page + 1 }}
              style={styles.progress}
            >
              {[0, 1, 2].map(step => (
                <View key={step} style={[styles.segment, step <= page && styles.segmentFilled]} />
              ))}
            </View>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            <View style={styles.story}>
              <Animated.View
                key={page}
                entering={motion ? FadeIn.duration(260) : undefined}
                style={[styles.scene, { height: sceneHeight }, page === 1 && styles.timerScene]}
              >
                <Image accessible={false} source={background} resizeMode="cover" style={styles.background} />
                {page === 0 && (
                  <FrontPip action="idle" animated={motion} style={styles.meetPip} />
                )}
                {page === 1 && (
                  <View style={styles.timerCard}>
                    <Text style={styles.previewLabel}>Focus timer preview</Text>
                    <Text accessibilityLiveRegion="polite" style={styles.time}>{minutes}:00</Text>
                    <Segmented
                      label="Preview session length"
                      options={[...sessionLengths]}
                      value={minutes}
                      onChange={setMinutes}
                    />
                  </View>
                )}
                {page === 2 && (
                  <>
                    <Image accessible={false} source={finishedIgloo} resizeMode="contain" style={styles.igloo} />
                    <FrontPip action="celebrate" animated={motion} style={styles.celebrationPip} />
                  </>
                )}
              </Animated.View>
              <Animated.View
                key={copy.title}
                entering={motion ? FadeInDown.duration(200) : undefined}
                style={styles.copy}
              >
                <Text accessibilityRole="header" style={styles.title}>{copy.title}</Text>
                <Text style={styles.description}>{copy.description}</Text>
              </Animated.View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
            <Button
              label={busy ? 'One moment…' : page === 2 ? 'Begin the story' : 'Continue'}
              disabled={busy}
              onPress={page === 2 ? onComplete : () => onPage(page === 0 ? 1 : 2)}
              trailing={<Chevron direction="forward" color={colors.snow} />}
              style={styles.continue}
            />
            <Pressable accessibilityRole="button" disabled={busy} onPress={onComplete} style={styles.skip}>
              <Text style={styles.skipText}>Skip introduction</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ice },
  loading: { flex: 1, backgroundColor: colors.ice },
  safe: { flex: 1, width: '100%', maxWidth: metrics.appWidth, alignSelf: 'center', overflow: 'hidden' },
  shell: { flex: 1, paddingHorizontal: 20 },
  header: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 13 },
  backSpace: { width: 44, height: 44 },
  wordmark: { ...type.eyebrow, color: colors.ink, letterSpacing: 3.2, marginRight: 'auto' },
  progress: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  segment: { width: 24, height: 4, borderRadius: 2, backgroundColor: '#C5D7E6' },
  segmentFilled: { backgroundColor: colors.primary },
  scroll: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingVertical: 6 },
  story: { gap: 20 },
  scene: {
    position: 'relative', overflow: 'hidden', borderRadius: 26,
    backgroundColor: colors.iceBlue, borderWidth: 1, borderColor: colors.snow,
  },
  background: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  meetPip: { position: 'absolute', left: '19%', bottom: '4%', width: '62%', height: '74%' },
  timerScene: { justifyContent: 'flex-end', padding: 16 },
  timerCard: {
    padding: 16, borderRadius: 20, backgroundColor: colors.paper,
    shadowColor: colors.ink, shadowOpacity: .16, shadowRadius: 18,
    shadowOffset: { width: 0, height: 5 }, elevation: 3,
  },
  previewLabel: { ...type.caption, textAlign: 'center', color: colors.muted },
  time: {
    fontSize: 46, lineHeight: 58, fontWeight: '700', fontVariant: ['tabular-nums'],
    textAlign: 'center', color: colors.ink, marginBottom: 8,
  },
  igloo: { position: 'absolute', right: '4%', bottom: '9%', width: '85%', height: '83%' },
  celebrationPip: { position: 'absolute', left: '2%', bottom: '3%', width: '41%', height: '54%' },
  copy: { gap: 10, paddingHorizontal: 8, paddingBottom: 6, alignItems: 'center' },
  title: {
    fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }),
    color: colors.ink, fontSize: 34, lineHeight: 38, letterSpacing: -1, textAlign: 'center',
  },
  description: { color: colors.muted, fontSize: 15, lineHeight: 22, maxWidth: 330, textAlign: 'center' },
  footer: { paddingTop: 8, paddingBottom: 4 },
  continue: { minHeight: 54, borderRadius: 16, backgroundColor: colors.ink },
  skip: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  skipText: { ...type.label, color: colors.link },
  error: { ...type.caption, color: colors.coral, textAlign: 'center', marginBottom: 8 },
});
