import { Overlay } from '../ui/Overlay';
import { colors, type, ui } from '../theme';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { studyMilestones } from '../awards/progression';
import { dailySummary, localDateKey, studyStreak } from '../state/dailyGoals';
import { usePomodoro } from '../state/PomodoroContext';
import { useHomeMotionState } from '../home/useHomeMotion';
import { useStudyProfile } from './ProfileProvider';
import { StoryArt } from './StoryArt';
import { StudyWidget } from './StudyWidget';
import { StoryButton } from './Preferences';

export function FirstStudyDay({ enabled, onExplore }: { enabled: boolean; onExplore: () => void }) {
  const { timer, today }=usePomodoro();
  const { profile, ready, update }=useStudyProfile();
  const { reduced, active }=useHomeMotionState(enabled);
  const { verifiedDays } = useMemo(() => studyMilestones(timer.sessions), [timer.sessions]);
  const [widget,setWidget]=useState(false);
  const first = verifiedDays[0];
  if (!ready || !profile.completed || profile.firstDaySeen || !first || !active
    || (timer.status !== 'idle' && timer.mode === 'focus')) return null;

  const anchor = first===today ? today : first;
  const [year,month,day] = anchor.split('-').map(Number);
  const weeks = Array.from({length:7},(_,index)=>new Date(year,month-1,day-6+index,12));
  const focused = Math.floor(dailySummary(timer, today).focusMs / 60_000);
  const { current: streak } = studyStreak(verifiedDays, today);
  return <Overlay transparent visible animationType={reduced?'none':'fade'} onRequestClose={()=>update({firstDaySeen:true})}>
    <View style={styles.shade}>
      <View accessibilityViewIsModal style={styles.panel}>
        {widget ? <>
          <Text accessibilityRole="header" style={styles.title}>Home screen widget</Text>
          <StudyWidget focused={focused} target={profile.target} streak={streak} />
          <Text style={styles.subtitle}>This is an in-app preview.</Text>
          <StoryButton label="Open My Igloo" onPress={() => { update({firstDaySeen:true}); onExplore(); }} />
          <StoryButton quiet label="Back to your study day" onPress={() => setWidget(false)} />
        </> : <>
        <StoryArt clip="joy" small />
        <Text accessibilityRole="header" style={styles.title}>Your first study day</Text>
        <Text style={styles.subtitle}>One day on the calendar. Keep going at your own pace.</Text>
        <View style={styles.calendar}>{weeks.map(date=>{
          const key = localDateKey(date);
          const done=verifiedDays.includes(key);
          const label=date.toLocaleDateString(undefined,{weekday:'short'});
          return <View key={key} accessibilityLabel={`${label}, ${done?'completed study':'no completed study'}`} style={[styles.day,done&&styles.done]}>
            <Text style={styles.dayText}>{label.slice(0,3)}</Text><Text style={styles.dateText}>{done?'✓':date.getDate()}</Text>
          </View>;
        })}</View>
        <StoryButton label="Let’s go!" onPress={()=>update({firstDaySeen:true})} />
        <StoryButton label="See widget preview" quiet onPress={()=>setWidget(true)} />
        </>}
      </View>
    </View>
  </Overlay>;
}
const styles=StyleSheet.create({
  shade:{ ...ui.shade },
  panel:{ ...ui.dialog, padding:18, gap:12 },
  title:{ ...type.heading, color: colors.ink, textAlign:'center' },
  subtitle:{...type.body,color:colors.muted,textAlign:'center'},
  calendar:{flexDirection:'row',justifyContent:'space-between',gap:3},
  day:{flex:1,alignItems:'center',paddingVertical:7,backgroundColor:colors.ice,borderRadius:8},done:{backgroundColor:colors.gold},
  dayText:{color:colors.ink,fontSize:10,fontWeight:'700'},dateText:{color:colors.ink,fontSize:14,fontWeight:'800',marginTop:3},
});
