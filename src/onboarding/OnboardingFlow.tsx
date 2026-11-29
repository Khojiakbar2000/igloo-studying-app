import { Chevron, IconButton } from '../ui/Controls';
import { colors, metrics, space, type, ui } from '../theme';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import { useAmbientSound } from '../ambient/AmbientSoundProvider';
import { usePomodoro } from '../state/PomodoroContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useHomeMotionState } from '../home/useHomeMotion';
import { HomeLottie } from '../components/HomeLottie';
import { gardenMotion } from '../garden/motion';
import { localDateKey } from '../state/dailyGoals';
import { GIFT_ART } from '../gifts/art';
import { EggHatchingArt, StoryArt, type Clip } from './StoryArt';
import { Choice, PlanEditor, ReminderPicker, StoryButton, TargetChoices, TopicChoices } from './Preferences';
import { BuildingProgress, DiscoverHome, FirstBlock, SnowballDiscovery } from './OriginalStoryBeats';
import { AppBackdrop } from '../ui/AppBackdrop';
import { useStudyProfile } from './ProfileProvider';
import { AGE_RANGES, BEATS, CHAPTER, HATCH_TAPS, REFERRALS, buildPlan, companionName, restoreProfile, type Beat, type Profile } from './profile';

export type PreviewStage = Beat | 'onboarding' | 'egg' | 'hatching' | 'celebration' | 'penguin-name' | 'personality' | 'activity' | 'build' | 'progress' | 'duration' | 'commitment' | 'focus' | 'completion' | null;
const previewAliases: Partial<Record<NonNullable<PreviewStage>,Beat>> = {
  onboarding:'welcome',egg:'hatch',hatching:'hatch',celebration:'hatched','penguin-name':'name',
  personality:'curiosity',activity:'topics',build:'tutorial',commitment:'celebrate',focus:'home',completion:'celebrate',
};
const peep = require('../../assets/audio/igloo-window/pip-peep.wav');
const snow = gardenMotion('snow','#F8FCFF');
const aurora = require('../../assets/environments/onboarding/landscape.jpg');
const snowfield = require('../../assets/environments/onboarding/snowfield.jpg');
const roomArt = require('../../assets/environments/igloo/study-together-layers/room-floor-background-warm-nordic.jpg');

const illustratedBeats: Partial<Record<Beat, number>> = {
  welcome: aurora, hatch: aurora, hatched: snowfield, heart: snowfield, celebrate: snowfield,
};
const outfitArt = require('../../assets/wardrobe/items/royal-thumb.png');

export function OnboardingFlow({ previewStage = null, onComplete }: {
  previewStage?: PreviewStage; onComplete: (destination: 'focus' | 'igloo', profile: Profile) => void;
}) {
  const stored = useStudyProfile();
  const sound=useAudioPlayer(peep);
  const {prefs}=useAmbientSound();
  const {timer}=usePomodoro();
  const celebrationSound=()=>{
    if(prefs.muted||!timer.home.furnitureSounds||prefs.master<=0)return;
    sound.volume=prefs.master*.17;
    void sound.seekTo(0).then(()=>sound.play()).catch(()=>undefined);
  };
  const preview = __DEV__ && previewStage !== null;
  const [previewDraft,setPreviewDraft]=useState<Profile>(() => {
    const step=previewStage ? previewAliases[previewStage] ?? (previewStage as Beat) : 'welcome';
    return {...restoreProfile(null),step,hatchTaps:BEATS.indexOf(step)>1?HATCH_TAPS:0};
  });
  const draft=preview?previewDraft:stored.profile;
  const change=useCallback((patch:Partial<Profile>)=>{
    if (preview) setPreviewDraft(current=>({...current,...patch}));
    else stored.update(patch);
  },[preview,stored.update]);
  const { height }=useWindowDimensions();
  const {motion,reduced}=useHomeMotionState();
  const preferReduced=useReducedMotion();
  const minimal=reduced||preferReduced;
  const scroll=useRef<ScrollView>(null);
  const step=draft.step;
  const index=BEATS.indexOf(step);
  const total=10;
  const chapter=CHAPTER[step];
  const name=companionName(draft);
  const [clip,setClip]=useState<Clip>();
  const [replay,setReplay]=useState(0);
  const [busy,setBusy]=useState(false);
  const [destination,setDestination]=useState<'focus'|'igloo'|null>(null);
  const [notice,setNotice]=useState('');
  const lock=useRef(false);
  const hatchCount=useRef(draft.hatchTaps);
  hatchCount.current=draft.hatchTaps;
  const finishing=useRef(false);
  const nameReactionTimer=useRef<ReturnType<typeof setTimeout> | null>(null);

  const move=useCallback((next:Beat)=>{
    if(nameReactionTimer.current){clearTimeout(nameReactionTimer.current);nameReactionTimer.current=null;}
    setClip(undefined);setReplay(0);setNotice('');lock.current=false;change({step:next});
  },[change]);
  const back=useCallback(()=>{
    if (busy||destination) return true;
    if(index<=0)return false;
    move(BEATS[index-1]);
    return true;
  },[busy,destination,index,move]);
  useEffect(()=>()=>{if(nameReactionTimer.current)clearTimeout(nameReactionTimer.current);},[]);
  useEffect(()=>{
    if(Platform.OS==='web')return;
    const subscription=BackHandler.addEventListener('hardwareBackPress',back);
    return ()=>subscription.remove();
  },[back]);
  useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});},[step]);

  const play=(next:Clip)=>{setClip(next);setReplay(value=>value+1);};
  const hatch=()=>{
    if (lock.current || hatchCount.current>=HATCH_TAPS) return;
    const count=++hatchCount.current;
    change({hatchTaps:count});
    if(count===HATCH_TAPS)celebrationSound();
    if (!minimal) {lock.current=true;play(count===1?'crack':'hatch');}
  };
  const eggDone=useCallback(()=>{setClip(undefined);lock.current=false;},[]);
  const finish=useCallback(async (target:'focus'|'igloo')=>{
    if(finishing.current)return;
    finishing.current=true;
    const completed={...draft,completed:true};
    if (!preview && !await stored.save(completed)) {
      finishing.current=false;setDestination(null);setBusy(false);setNotice('Couldn’t save your setup. Try again.');
      return;
    }
    onComplete(target,completed);
  },[draft,onComplete,preview,stored.save]);
  useEffect(()=>{
    if(!minimal)return;
    if(destination)void finish(destination);
    else if (step==='hatch'&&clip) eggDone();
    else if (step==='name'&&clip==='name') move('heart');
  },[clip,destination,eggDone,finish,minimal,move,step]);
  const enter=(target:'focus'|'igloo')=>{
    if(busy||destination)return;
    setBusy(true);setDestination(target);
    if (!minimal) play('enter');
  };
  const goPlan=()=>{change({step:'plan',planStart:draft.planStart??localDateKey()});};
  const savePlan=(include:boolean)=>{
    change({usePlan:include,plan:include?(draft.plan.length===7?draft.plan:buildPlan(draft.primary,draft.age)):draft.plan,
      ...(include ? {planStart:draft.planStart??localDateKey()} : {}),step:'celebrate'});
  };

  let title='';
  let subtitle='';
  let scene:React.ReactNode=null;
  let fields:React.ReactNode=null;
  let footer:React.ReactNode=null;
  const next=(label:string,beat:Beat)=><StoryButton label={label} onPress={()=>move(beat)} />;
  const small=height<720;
  switch (step) {
    case 'welcome':
      title='Someone’s waiting in the snow.';
      subtitle='Come closer. The snow is very quiet tonight.';
      scene=<View style={styles.snowScene}><StoryArt transparent hero small={small} emotion="encouraging" action="wave" />
        {motion&&<HomeLottie data={snow} active />}</View>;
      footer=next('Let’s begin!','hatch');
      break;
    case 'hatch': {
      const eggClip = clip === 'crack' || clip === 'shake' || clip === 'hatch' ? clip : undefined;
      const hatched=draft.hatchTaps>=HATCH_TAPS&&!eggClip;
      title=hatched?'Hello, little one.':'Who’s inside?';
      subtitle=hatched?'Your study buddy is here.':eggClip ? 'Someone’s stirring…' : draft.hatchTaps ? 'A tiny crack! Tap once more to meet Pip.' : 'Two gentle taps to meet your little friend.';
      const art=<EggHatchingArt clip={eggClip} taps={draft.hatchTaps} small={small} onFinish={eggDone}/>;
      scene=hatched?art:<Pressable accessibilityRole="button" accessibilityLabel="Tap egg" disabled={!!eggClip} onPress={hatch}>{art}</Pressable>;
      footer=hatched?next('Meet your penguin','hatched'):<StoryButton label={eggClip?'Hatching…':'Tap the egg'} disabled={!!eggClip} onPress={hatch} />;
      break;
    }
    case 'hatched':
      title='Small flippers. Big plans.';
      subtitle='Your new study buddy would like to say hello.';
      scene=<StoryArt transparent clip="joy" small={small} emotion="excited" action="celebrate" />;
      footer=next('Say hello','greeting');
      break;
    case 'greeting':
      title='What should I call you?';
      subtitle='A name or nickname is plenty. You can also skip this.';
      scene=<StoryArt transparent small emotion="encouraging" action="wave" />;
      fields=<TextInput accessibilityLabel="Your name or nickname" style={styles.nameInput} value={draft.userName}
        placeholder="Your name or nickname" placeholderTextColor={colors.link} maxLength={24}
        onChangeText={userName=>change({userName})} />;
      footer=<>{next('Continue','name')}<StoryButton quiet label="Skip name" onPress={()=>{change({userName:''});move('name');}} /></>;
      break;
    case 'name':
      title='Give your penguin a name.';
      scene=<StoryArt transparent key={`${replay}-${clip??'idle'}`} clip={clip} small
        emotion={clip==='name'?'excited':draft.penguinName.trim()?'curious':'thinking'}
        action={clip==='name'?'celebrate':'react'} reactionKey={draft.penguinName}
        onFinish={()=>{if(clip==='name' && !nameReactionTimer.current){nameReactionTimer.current=setTimeout(()=>move('heart'),1500);}}} />;
      fields=<><View style={styles.choices}>{['Pip','Pipo','Mochi','Pebble','Bobo'].map(option=>
        <Choice key={option} label={option} checked={draft.penguinName===option} onPress={()=>change({penguinName:option})} />)}</View>
      <TextInput accessibilityLabel="Penguin name"  style={styles.nameInput} maxLength={24} selectTextOnFocus autoCapitalize="words"
        value={draft.penguinName} placeholder="Pip" placeholderTextColor={colors.muted} onChangeText={penguinName=>change({penguinName})}
        onSubmitEditing={()=>{if(!clip){change({penguinName:name});if(minimal)move('heart');else play('name');}}} /></>;
      footer=<StoryButton label="That’s their name!" disabled={clip==='name'} onPress={()=>{change({penguinName:name});if(minimal)move('heart');else play('name');}} />;
      break;
    case 'heart':
      title=`${name}? I love it!`;
      scene=<StoryArt transparent clip="heart" small={small} emotion="happy" action="celebrate" />;
      fields=<>
        <View style={styles.speech}><Text style={styles.speechText}>Every time you focus, we grow together!</Text></View>
        <Text style={styles.body}>Let’s build something wonderful, one study session at a time.</Text>
        <View style={styles.keepsakes}>{[GIFT_ART['room-5'],GIFT_ART['wear-0'],GIFT_ART['room-14']].map(art=>
          <Image key={art} source={art} resizeMode="contain" style={styles.keepsake} accessible={false} />)}</View>
        <Text style={styles.body}>Completed sessions help your Igloo grow. Your buddy is always happy to see you.</Text>
      </>;
      footer=next('Let’s grow together','curiosity');
      break;
    case 'curiosity':
      title='What’s hiding in the snow?';
      subtitle='A tiny snowball catches your penguin’s eye.';
      scene=<SnowballDiscovery />;
      footer=next('Keep exploring','age');
      break;
    case 'age':
      title='How old are you?';
      subtitle='Optional. Your age range can help suggest a starting plan.';
      scene=<StoryArt transparent small emotion={draft.age?'encouraging':'curious'} action="react" reactionKey={draft.age??'age'} />;
      fields=<View style={styles.choices}>{AGE_RANGES.map(age=><Choice key={age} label={age} checked={draft.age===age} onPress={()=>change({age})} />)}
        <Choice label="Prefer not to say" checked={!draft.age} onPress={()=>change({age:null})} /></View>;
      footer=next('Continue','topics');
      break;
    case 'topics':
      title='What are we learning together?';
      subtitle='Pick as many as you like.';
      scene=<StoryArt transparent key={replay} clip={clip??'notebook'} small emotion={draft.topics.length?'excited':'curious'} action="react" reactionKey={draft.topics.join('|')} />;
      fields=<TopicChoices draft={draft} change={patch=>{change(patch);if(!minimal)play('notebook');}} />;
      footer=<>{next('Continue','discovery')}<StoryButton quiet label="Skip for now" onPress={()=>{change({topics:[],primary:null,plan:[]});move('discovery');}} /></>;
      break;
    case 'discovery':
      title='A home starts with one block.';
      subtitle='Here’s what you and your companion can build together.';
      scene=<DiscoverHome />;
      footer=next('Let’s build','tutorial');
      break;
    case 'tutorial':
      title='Lay the first block.';
      subtitle='Drag the snow block onto the little foundation.';
      scene=<FirstBlock placed={draft.placedBlock} place={()=>change({placedBlock:true})} />;
      footer=next(draft.placedBlock?'See what we can build':'Continue without placing','progress');
      break;
    case 'progress':
      title='See your Igloo take shape.';
      subtitle='Focus adds a little more. Tap a milestone to preview it.';
      scene=<BuildingProgress />;
      footer=next('Choose a session length','duration');
      break;
    case 'duration':
      title='Choose your first session.';
      subtitle='Pick a length that feels manageable. You can change it later.';
      scene=<StoryArt transparent key={replay} clip="clock" small emotion={draft.sessionMinutes===50?'focused':'encouraging'} action="celebrate" reactionKey={draft.sessionMinutes} />;
      fields=<View style={styles.choices}>{([15,25,50] as const).map((minutes,i)=><Choice key={minutes} label={`${minutes} minutes`}
        description={['A little start','Just right','Deep focus'][i]} checked={draft.sessionMinutes===minutes}
        onPress={()=>{change({sessionMinutes:minutes});setReplay(value=>value+1);}} />)}</View>;
      footer=next('Set session length','target');
      break;
    case 'target':
      title='Set a daily focus target.';
      subtitle='Split your daily target into sessions that suit you.';
      scene=<StoryArt transparent prop="clock" small emotion="proud" action={replay ? 'celebrate' : 'react'} reactionKey={replay} />;
      fields=<TargetChoices target={draft.target} onSelect={target=>{change({target});setReplay(value=>value+1);}} descriptions />;
      footer=<StoryButton label="Set daily target" onPress={goPlan} />;
      break;
    case 'plan':
      title='Plan your first week.';
      subtitle='Seven days of ideas. Make them yours before adding them to the checklist.';
      fields=<PlanEditor draft={draft} change={change} />;
      footer=<><StoryButton label="Save my plan" onPress={()=>savePlan(true)} /><StoryButton quiet label="Skip the plan" onPress={()=>savePlan(false)} /></>;
      break;
    case 'celebrate':
      title='You’re ready to start.';
      subtitle='Your companion will be here when it’s time to focus.';
      scene=<StoryArt transparent hero small={small} emotion="excited" action="celebrate" />;
      footer=<StoryButton label="Let’s do this!" onPress={()=>{celebrationSound();move('reminders');}} />;
      break;
    case 'reminders':
      title='Make time to come back.';
      subtitle='Pick a time for an optional study reminder.';
      scene=<StoryArt transparent clip="clock" small emotion="sleepy" action="react" />;
      fields=<ReminderPicker value={draft.reminder} onUpdate={reminder=>change({reminder})} onEnabled={()=>move('premium')} onBusy={setBusy} preview={preview} />;
      footer=<StoryButton label={draft.reminder.enabled?'Continue':'Maybe later'} disabled={busy} quiet onPress={()=>move('premium')} />;
      break;
    case 'premium':
      title='Make the Igloo yours.';
      subtitle='A preview of the kinds of rooms and outfits you can explore in Igloo.';
      fields=<>
        <View style={styles.premiumArt}><Image source={roomArt} resizeMode="cover" style={styles.roomPreview} /><Image source={outfitArt} resizeMode="contain" style={styles.outfitPreview} /></View>
        <Text style={styles.body}>Premium is a preview. No subscription or free trial is available in this build.</Text>
        <Text style={styles.body}>Free includes the focus timer, study checklist, and your own Igloo.</Text>
      </>;
      footer=next('Continue with Free','referral');
      break;
    case 'referral':
      title='How did you find Igloo?';
      scene=<StoryArt transparent small emotion={draft.referral?'happy':'playful'} action={draft.referral?'celebrate':'react'} reactionKey={draft.referral??'referral'} />;
      fields=<View style={styles.choices}>{REFERRALS.map(item=><Choice key={item} label={item} checked={draft.referral===item}
        onPress={()=>change({referral:item})} />)}</View>;
      footer=<><StoryButton label="Continue" disabled={!draft.referral} onPress={()=>move('home')} />
        <StoryButton quiet label="Skip" onPress={()=>{change({referral:null});move('home');}} /></>;
      break;
    case 'home':
      title='The door is open.';
      subtitle=`Ready for your first study session with ${name}?`;
      scene=<StoryArt key={replay} clip={clip} exterior emotion="encouraging" action="wave" onFinish={()=>{if(destination)void finish(destination);}} />;
      footer=<><StoryButton label={busy?'Heading inside…':'Start Focusing'} disabled={busy} onPress={()=>enter('focus')} />
        <StoryButton label="Explore My Igloo" quiet disabled={busy} onPress={()=>enter('igloo')} /></>;
      break;
  }

  const illustration = illustratedBeats[step];
  const sceneFirst = Boolean(illustration) || step === 'home';
  const sceneArt = scene && <View style={[styles.scene, sceneFirst && styles.heroScene]}>
    {illustration && <Image accessible={false} source={illustration} resizeMode="cover" style={styles.sceneBackground} />}
    {scene}
  </View>;

  return <View style={styles.canvas}>
    <SafeAreaView edges={['top','bottom','left','right']} style={styles.safe}>
      <AppBackdrop />
      <KeyboardAvoidingView style={styles.frame} behavior={Platform.OS==='ios'?'padding':undefined}>
        <View style={styles.header}>
          {index > 0 ? <IconButton label="Back to previous step" onPress={back} disabled={busy}><Chevron direction="back" /></IconButton> : <View style={styles.backSpace} />}
          <Text style={styles.wordmark}>IGLOO</Text>
          <Text style={styles.stepText}>{`CHAPTER ${chapter} OF ${total}`}</Text>
        </View>
        <View style={styles.progress} accessibilityRole="progressbar" accessibilityLabel="Onboarding progress" accessibilityValue={{ min:0,max:total,now:chapter }}>
          {Array.from({length:total},(_,i)=><View key={i} style={[styles.segment,i<chapter&&styles.segmentFilled]} />)}
        </View>
        <ScrollView ref={scroll} style={styles.scroller} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Animated.View key={step} entering={minimal?undefined:FadeInDown.duration(210)} style={styles.story}>
            {sceneFirst && sceneArt}
            <View style={[styles.topCopy, sceneFirst && styles.heroCopy]}>
              <Text accessibilityRole="header" style={[styles.title, sceneFirst && styles.heroTitle]}>{title}</Text>
              {!!subtitle&&<Text style={styles.subtitle}>{subtitle}</Text>}
            </View>
            {!sceneFirst && sceneArt}
            {fields}
          </Animated.View>
        </ScrollView>
        <View style={styles.footer}>
          {!!(notice||(!preview&&stored.error))&&<Text accessibilityLiveRegion="polite" style={styles.error}>{notice||'Your changes couldn’t be saved yet.'}</Text>}
          {footer}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </View>;
}

const styles = StyleSheet.create({
  canvas: { flex: 1, backgroundColor: colors.ice },
  safe: { flex: 1, width: '100%', maxWidth: metrics.appWidth, alignSelf: 'center', overflow: 'hidden' },
  frame: { flex: 1 },
  header: { minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, gap: space.sm },
  backSpace: { width: metrics.hit, height: metrics.hit },
  wordmark: { ...type.eyebrow, color: colors.ink, letterSpacing: 3.2, flex: 1 },
  stepText: { ...type.eyebrow, color: colors.link, letterSpacing: .6 },
  progress: { flexDirection: 'row', gap: 4, paddingHorizontal: 20, marginBottom: 6 },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#C5D7E6' },
  segmentFilled: { backgroundColor: colors.primary },
  scroller: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  story: { gap: 14 },
  scene: { position: 'relative', overflow: 'hidden', borderRadius: 24 },
  heroScene: { borderWidth: 1, borderColor: colors.snow, backgroundColor: colors.iceBlue },
  sceneBackground: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  snowScene: { position: 'relative' },
  topCopy: { paddingHorizontal: 4, gap: 8 },
  heroCopy: { alignItems: 'center', paddingHorizontal: 8 },
  title: { ...type.display, color: colors.ink },
  heroTitle: {
    fontFamily: Platform.select({ ios: 'Georgia', default: 'serif' }),
    fontSize: 34, lineHeight: 38, fontWeight: '400', letterSpacing: -1, textAlign: 'center',
  },
  subtitle: { ...type.body, color: colors.muted },
  body: { ...type.body, color: colors.ink, textAlign: 'center' },
  speech: { padding: 14, borderRadius: 16, backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1 },
  speechText: { ...type.title, textAlign: 'center', color: colors.ink },
  keepsakes: { flexDirection: 'row', justifyContent: 'center', gap: 18 },
  keepsake: { width: 48, height: 53 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  nameInput: { ...ui.field, backgroundColor: colors.paper, minHeight: metrics.button, fontSize: 19, textAlign: 'center' },
  premiumArt: { height: 183, borderRadius: 22, backgroundColor: colors.ice, overflow: 'hidden', flexDirection: 'row', alignItems: 'center' },
  roomPreview: { height: '100%', width: '65%' },
  outfitPreview: { height: '85%', width: '35%' },
  footer: { gap: 6, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 },
  error: { ...type.caption, color: colors.coral, textAlign: 'center' },
});
