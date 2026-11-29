import { constructionStageLabels } from '../home/winter/construction';
import { IconButton, ScreenHeader, Segmented } from '../ui/Controls';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { AWARDS, milestoneText, studyMilestones, type Award } from '../awards/progression';
import { awardSprites } from '../awards/LivingAwards';
import { Igloo } from '../components/SceneArt';
import { GIFT_ART } from '../gifts/art';
import { rewardById } from '../gifts/catalog';
import { GIFTS, nextReward } from '../gifts/progression';
import type { WardrobeLayout } from '../home/state';
import { useHomeMotionState } from '../home/useHomeMotion';
import { companionName } from '../onboarding/profile';
import { useStudyProfile } from '../onboarding/ProfileProvider';
import { recordedFocusSpans, studyStreak, type FocusSpan, type FocusSession } from '../state/dailyGoals';
import { usePomodoro } from '../state/PomodoroContext';
import { CONSTRUCTION_MILESTONES, iglooConstruction } from '../state/timer';
import { PipWardrobePreview } from '../wardrobe/PipWardrobePreview';
import { demoContributionSessions } from './contributionsDemo';
import { ContributionCalendar } from './ContributionCalendar';
import { ProfileIcon } from './ProfileIcon';
import { ProfileSettings, type SettingsPage } from './ProfileSettings';
import { duration, journalDate, journalWeek, STREAK_MILESTONES } from './studyJournal';
import { palette, styles as s } from './profileStyles';
import { colors, motion } from '../theme';

const snowyArt = require('../../assets/environments/arctic/arctic-twilight-mobile.jpg');
const standing = require('../../assets/animations/pip-original/onboarding/neutral.png');
const iglooArt = require('../../assets/animations/pip/winter/construction/igloo-complete.png');
const snowflakeArt = awardSprites['focus-explorer'];
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const constructionFinish = CONSTRUCTION_MILESTONES[CONSTRUCTION_MILESTONES.length - 1];

type Routes = {
  onWardrobe: () => void; onIgloo: () => void; onHelp: () => void;
  onPreviewOnboarding?: () => void;
};

export function StudyProfileScreen(routes: Routes) {
  const { profile } = useStudyProfile();
  const { timer, today, hydrated } = usePomodoro();
  const study = useMemo(() => studyMilestones(timer.sessions), [timer.sessions]);
  const activity = useMemo(() => recordedFocusSpans(timer, Date.now(), timer.endAt), [timer.sessions, timer.activeFocus, timer.endAt, timer.remainingMs]);
  const streak = useMemo(() => studyStreak(study.verifiedDays, today), [study, today]);
  const demo = __DEV__ && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('streaks') === 'demo';
  const streakSessions = useMemo(() => demo ? demoContributionSessions(today) : timer.sessions, [demo,today,timer.sessions]);
  const shownStudy = useMemo(() => demo ? studyMilestones(streakSessions) : study,[demo,streakSessions,study]);
  const shownStreak = useMemo(() => demo ? studyStreak(shownStudy.verifiedDays,today) : streak, [demo,shownStudy,today,streak]);
  const shownActivity = demo ? shownStudy.verifiedSpans : activity;
  const journalScroll = useRef<ScrollView>(null);
  const [section,setSection] = useState<'activity'|'collection'>('activity');
  const [weeklyOpen,setWeeklyOpen] = useState(false);
  const weekTotal = useMemo(() => journalWeek(today,false,shownActivity).reduce((sum,day) => sum+day.focusMs,0),[today,shownActivity]);
  const [settings, setSettings] = useState<SettingsPage | null>(null);
  const [openedFromMenu, setOpenedFromMenu] = useState(false);
  const [portraitVisible, setPortraitVisible] = useState(true);
  const openSettings = (page: SettingsPage) => {
    setOpenedFromMenu(page === 'menu');
    setSettings(page);
  };
  const companion = companionName(profile);
  const outfit = timer.home.wardrobe.equipped;

  return <View style={s.screen}>
    <ScrollView ref={journalScroll} style={s.scroll} contentContainerStyle={s.content}
      showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" pointerEvents={settings ? 'none' : 'auto'}
      aria-hidden={settings !== null} accessibilityElementsHidden={settings !== null} importantForAccessibility={settings ? 'no-hide-descendants' : 'auto'}
      onScroll={event => setPortraitVisible(event.nativeEvent.contentOffset.y < 185)} scrollEventThrottle={100}>
      <ScreenHeader title="You" style={{ paddingHorizontal: 0 }} actions={<IconButton label="Profile settings" onPress={() => openSettings('menu')}>
        <ProfileIcon name="settings" size={22} color={palette.accent} />
      </IconButton>} />
      <ProfileHero outfit={outfit} companion={companion}
        name={profile.userName.trim() || 'You'} active={!settings && portraitVisible} />
      <Segmented label="Profile section" value={section} onChange={value => {setSection(value);journalScroll.current?.scrollTo({y:0,animated:false});}}
        options={[{id:'activity',label:'Activity'},{id:'collection',label:'Collection'}]} />
      {hydrated && section === 'activity' && <>
        <StudyOverview focused={demo?shownStudy.progress.time:timer.focusTotalMs} completed={shownStudy.progress.sessions} streak={shownStreak} />
        <StreakCalendar today={today} sessions={streakSessions} streak={shownStreak} demo={demo} />
        <Pressable accessibilityRole="button" accessibilityLabel="Weekly activity" aria-expanded={weeklyOpen}
          accessibilityState={{expanded:weeklyOpen}} onPress={() => setWeeklyOpen(value => !value)} style={[s.card,s.compactRow]}>
          <View style={s.headingCopy}><Text style={s.linkText}>{weeklyOpen?'Hide weekly activity':'Weekly activity'}</Text><Text style={s.subtle}>{duration(weekTotal)} this week</Text></View>
          <View style={{transform:[{rotate:weeklyOpen?'90deg':'0deg'}]}}><ProfileIcon name="next" size={16}/></View>
        </Pressable>
        {weeklyOpen && <WeeklyActivity today={today} spans={shownActivity} target={profile.target} />}
      </>}
      {hydrated && section === 'collection' && <>
        <View style={[s.card,s.preferenceCard]}><DashboardLink label="Pip’s wardrobe" detail="Outfits and accessories" onPress={routes.onWardrobe}/></View>
        <IglooProgress study={study.progress} onOpen={routes.onIgloo} />
        <Achievements study={study.progress} />
      </>}
    </ScrollView>
    {settings && <ProfileSettings page={settings} setPage={setSettings} onBack={() => setSettings(null)} openedFromMenu={openedFromMenu} {...routes} />}
  </View>;
}

function ProfileHero({ name, companion, outfit, active }: {
  name: string; companion: string; outfit: WardrobeLayout; active: boolean;
}) {
  const { motion } = useHomeMotionState(active);
  return <View style={s.hero}>
    <Image accessible={false} source={snowyArt} resizeMode="cover" style={s.heroLandscape} />
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs><LinearGradient id="journal-dusk" x1="0%" y1="30%" x2="100%" y2="75%">
          <Stop offset="0" stopColor={colors.link} stopOpacity=".94" />
          <Stop offset=".55" stopColor={colors.blue} stopOpacity=".78" />
          <Stop offset="1" stopColor="#E9B968" stopOpacity=".18" />
        </LinearGradient></Defs>
        <Rect width="100%" height="100%" fill="url(#journal-dusk)" />
      </Svg>
    </View>
    <View style={s.heroCopy} pointerEvents="none">
      <Text style={s.heroEyebrow}>STUDY JOURNAL</Text>
      <Text style={s.heroTitle}>{name} &amp; {companion}</Text>
    </View>
    <View style={s.heroPortrait}>
      <View style={s.heroPortraitArt}>
        <Portrait outfit={outfit} size={136} motion={motion} />
      </View>
    </View>
  </View>;
}

function Portrait({ outfit, size, motion = false, waving = false, onFinish }: {
  outfit: WardrobeLayout; size: number; motion?: boolean; waving?: boolean; onFinish?: () => void;
}) {
  const [ready, setReady] = useState(false);
  const loaded = useCallback(() => setReady(true), []);
  return <View style={{ width: size, height: size }}>
    {!ready && <Image accessible={false} source={standing} style={StyleSheet.absoluteFill} resizeMode="contain" />}
    <PipWardrobePreview equipped={outfit} action={waving ? 'wave' : 'idle'} motion={motion}
      onReady={loaded} onFinish={waving ? onFinish : undefined} />
  </View>;
}

function StudyOverview({ focused, completed, streak }: { focused: number; completed: number; streak: ReturnType<typeof studyStreak> }) {
  const values = [
    { label:'Focused',value:duration(focused),description:'Total focused' },
    { label:'Sessions',value:String(completed),description:'Completed sessions' },
    { label:'Streak',value:`${streak.current}d`,description:'Current streak in days' },
    { label:'Best streak',value:`${streak.longest}d`,description:'Longest streak in days' },
  ];
  return <View style={s.compactOverview}>
    {values.map(({label,value,description}) => <View key={label} accessible accessibilityLabel={`${description}, ${value}`} style={s.compactStat}>
      <Text style={s.compactStatValue}>{value}</Text><Text style={s.compactStatLabel}>{label}</Text>
    </View>)}
  </View>;
}

function WeeklyActivity({ today, target, spans }: { today: string; target: number; spans: FocusSpan[] }) {
  const [previous, setPrevious] = useState(false);
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const week = useMemo(() => journalWeek(today, previous, spans), [today, previous, spans]);
  const total = week.reduce((sum, day) => sum + day.focusMs, 0);
  const goal = target * 60_000;
  const ceiling = Math.max(goal, ...week.map(day => day.focusMs)) * 1.16;
  const range = `${journalDate(week[0].date, { month: 'short', day: 'numeric' })} – ${journalDate(week[6].date, { month: 'short', day: 'numeric' })}`;
  return <View style={[s.card, s.weekCard]}>
    <View style={[s.cardHeading, width < 355 && s.narrowChartHeading]}>
      <View style={[s.headingCopy, width < 355 && s.narrowChartCopy]}><Text accessibilityRole="header" style={s.sectionTitle}>Weekly activity</Text><Text style={s.subtle}>{range}</Text></View>
      <View style={s.segment} accessibilityRole="radiogroup" accessibilityLabel="Activity week">
        {[false, true].map(last => <Pressable key={String(last)} accessibilityRole="radio" accessibilityState={{ checked: previous === last }}
          onPress={() => setPrevious(last)} style={[s.segmentButton, previous === last && s.segmentActive]}>
          <Text style={[s.segmentText, previous === last && s.segmentTextActive]}>{last ? 'Last week' : 'This week'}</Text>
        </Pressable>)}
      </View>
    </View>
    <View style={s.weekSummary}><Text style={s.weekTotal}>{duration(total)}<Text style={s.weekCaption}> studied</Text></Text>
      <View style={s.goalLegend}><View style={s.legendLine} /><Text style={s.subtle}>{target} min daily goal</Text></View>
    </View>
    <Animated.View key={String(previous)} entering={reducedMotion ? undefined : FadeIn.duration(180)} style={s.barChart}>
      <View pointerEvents="none" style={[s.goalLine, { bottom: `${(goal / ceiling) * 100}%` }]} />
      {week.map(({ date, focusMs }, index) => <View key={date} accessible accessibilityLabel={`${days[index]}, ${duration(focusMs)}${date === today ? ', today' : ''}`} style={s.barColumn}>
        <WeeklyBar height={focusMs ? Math.max(4, focusMs / ceiling * 100) * 0.66 : 3} delay={index * 38} active={date === today} />
      </View>)}
    </Animated.View>
    <View style={s.barLabels} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {week.map(({ date, focusMs }, index) => <View key={date} style={[s.barLabel, date === today && s.todayLabel]}>
        <Text style={s.dayCaption}>{days[index].slice(0, 3)}</Text><Text style={s.dayValue}>{focusMs > 0 && focusMs < 60_000 ? '<1' : Math.floor(focusMs / 60_000)}</Text>
      </View>)}
    </View>
    {total === 0 && <Text style={s.emptyWeek}>Your first little adventure starts today!</Text>}
  </View>;
}

function WeeklyBar({ height, delay, active }: { height: number; delay: number; active: boolean }) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    progress.value = reducedMotion ? 1 : withDelay(delay, withTiming(1, { duration: motion.progress, easing: Easing.out(Easing.cubic) }));
  }, [delay, progress, reducedMotion]);
  const animatedStyle = useAnimatedStyle(() => ({ height: Math.max(3, interpolate(progress.value, [0, 1], [0, height])) }));
  return <Animated.View style={[s.barFill, active && s.todayBar, animatedStyle]} />;
}

function StreakCalendar({ today, sessions, streak, demo = false }: { today: string; sessions: readonly FocusSession[]; streak: ReturnType<typeof studyStreak>; demo?: boolean }) {
  const [milestonesOpen,setMilestonesOpen] = useState(false);
  const next = STREAK_MILESTONES.find(target => target > streak.longest);
  return <View style={[s.card, s.streakCard]}>
    {demo && <Text style={s.subtle}>PREVIEW · Sample activity, not saved</Text>}
    <View style={s.cardHeading}>
      <View style={s.headingCopy}><Text accessibilityRole="header" style={s.sectionTitle}>Study streak</Text><Text style={s.subtle}>{streak.current ? `${streak.current} ${streak.current === 1 ? 'day' : 'days'} in a row` : 'A fresh start whenever you’re ready.'}</Text></View>
      <View style={s.streakMark}><ProfileIcon name="snow" size={23} color={palette.goldInk} /></View>
    </View>
    <ContributionCalendar sessions={sessions} today={today} />
    <Pressable accessibilityRole="button" accessibilityLabel="Streak milestones" aria-expanded={milestonesOpen}
      accessibilityState={{expanded:milestonesOpen}} onPress={() => setMilestonesOpen(value => !value)} style={s.milestoneToggle}>
      <Text style={s.smallHeading}>Milestones</Text><View style={s.milestoneHint}><Text style={s.subtle}>{next?`Next: ${next} days`:'All reached'}</Text>
        <View style={{transform:[{rotate:milestonesOpen?'90deg':'0deg'}]}}><ProfileIcon name="next" size={14}/></View></View>
    </Pressable>
    {milestonesOpen && <View style={s.milestones}>
      {STREAK_MILESTONES.map(target => <View key={target} accessible accessibilityLabel={`${target} day milestone, ${target <= streak.longest ? 'reached' : 'upcoming'}`}
        style={[s.milestone, target <= streak.longest && s.milestoneEarned, next === target && s.milestoneNext]}>
        <ProfileIcon name={target <= streak.longest ? 'check' : 'star'} size={12} color={target <= streak.longest ? palette.goldInk : palette.muted} />
        <Text style={s.milestoneLabel}>{target}d</Text>
      </View>)}
    </View>}
  </View>;
}

function IglooProgress({ study, onOpen }: { study: ReturnType<typeof studyMilestones>['progress']; onOpen: () => void }) {
  const { timer } = usePomodoro();
  const { minutes, progress, stage, nextMilestone } = iglooConstruction(timer);
  const gift = GIFTS.find(item => !timer.home.gifts[item.id] && study[item.metric] >= item.target) ?? GIFTS.find(item => !timer.home.gifts[item.id]);
  const claim = gift && nextReward(gift, timer.home.owned, timer.home.wardrobe.owned);
  const reward = claim && 'rewardId' in claim ? rewardById(claim.rewardId) : undefined;
  const waiting = gift && study[gift.metric] >= gift.target;
  const rewardName = reward?.name ?? (claim && 'snowflakes' in claim ? `${claim.snowflakes} Snowflakes` : undefined);
  return <View style={[s.card, s.iglooCard]}>
    <View style={s.iglooTop}>
      <View style={s.headingCopy}>
        <Text accessibilityRole="header" style={s.sectionTitle}>Your Igloo</Text>
        <Text style={s.iglooStage}>{constructionStageLabels[stage]}</Text>
        <Text style={s.subtle}>{nextMilestone === null ? `${Math.floor(minutes)} focus minutes · Built` : `${Math.floor(minutes)} / ${nextMilestone} focus minutes to next stage`}</Text>
      </View>
      {stage === 0 || nextMilestone === null
        ? <Image source={iglooArt} accessible={false} resizeMode="contain" style={[s.iglooArt, stage === 0 && s.iglooPlan]} />
        : <Igloo stage={stage} width={88} />}
    </View>
    <View accessibilityRole="progressbar" accessibilityLabel="Igloo construction" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }} style={s.iglooTrack}>
      <View style={[s.iglooFill, { width: `${progress * 100}%` }]} />
      {CONSTRUCTION_MILESTONES.slice(0, -1).map(stop => <View key={stop} style={[s.iglooTick, { left: `${stop / constructionFinish * 100}%` }]} />)}
    </View>
    {gift && rewardName && <View style={s.reward}>
      <Image accessible={false} source={reward ? GIFT_ART[reward.art] : snowflakeArt} resizeMode="contain" style={s.rewardArt} />
      <View style={s.headingCopy}><Text style={s.subtle}>{waiting ? 'Reward ready in My Igloo' : 'Next reward'}</Text><Text style={s.rewardName}>{rewardName}</Text>
        {!waiting && <Text style={s.subtle}>{gift.label}</Text>}</View>
    </View>}
    <DashboardLink label="Open My Igloo" onPress={onOpen} />
  </View>;
}

function Achievements({ study }: { study: ReturnType<typeof studyMilestones>['progress'] }) {
  const { timer } = usePomodoro();
  const [selected, setSelected] = useState<Award | null>(null);
  const earned = (award: Award) => timer.awards.unlocked[award.id] !== undefined;
  return <View style={[s.card, s.awardCard]}>
    <View style={[s.cardHeading, s.awardHeading]}>
      <Text accessibilityRole="header" style={s.sectionTitle}>Living Awards</Text><Text style={s.subtle}>{AWARDS.filter(earned).length} of {AWARDS.length} earned</Text>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.badges}>
      {AWARDS.map(award => <Pressable key={award.id} accessibilityRole="button" accessibilityLabel={`${award.name}, ${earned(award) ? 'earned' : 'locked'}`} accessibilityState={{ selected: selected?.id === award.id }}
        onPress={() => setSelected(selected?.id === award.id ? null : award)} style={({ pressed }) => [s.badge, selected?.id === award.id && s.badgeSelected, pressed && s.pressed]}>
        <View style={[s.badgeArt, !earned(award) && s.badgeLocked]}>
          <Image accessible={false} source={awardSprites[award.id]} resizeMode="contain" style={s.badgeImage} />
          {!earned(award) && <View style={s.badgeLock}><ProfileIcon name="lock" size={11} /></View>}
        </View>
        <Text style={s.badgeLabel}>{award.name}</Text>
      </Pressable>)}
    </ScrollView>
    {selected && <View style={s.awardDetail} accessibilityLiveRegion="polite">
      <View style={s.headingCopy}><Text style={s.rewardName}>{selected.name} · {earned(selected) ? 'Earned' : 'Locked'}</Text><Text style={s.body}>{selected.description}</Text>
        {!earned(selected) && <Text style={s.subtle}>{milestoneText(selected, study)}</Text>}</View>
      <Pressable accessibilityRole="button" accessibilityLabel="Close award details" style={s.compactButton} onPress={() => setSelected(null)}><ProfileIcon name="close" size={17} /></Pressable>
    </View>}
  </View>;
}

function DashboardLink({ label, detail, onPress }: { label: string; detail?: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.link, pressed && s.pressed]}>
    <View style={s.headingCopy}><Text style={s.linkText}>{label}</Text>{detail && <Text numberOfLines={2} style={s.subtle}>{detail}</Text>}</View><ProfileIcon name="next" size={16} />
  </Pressable>;
}
