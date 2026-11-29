import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { FocusSession } from '../state/dailyGoals';
import { colors } from '../theme';
import { contributionYear } from './contributions';
import { duration, journalDate } from './studyJournal';
import { ProfileIcon } from './ProfileIcon';

const CELL = 14;
const GAP = 4;
const STEP = CELL + GAP;
const tones = ['#E8EFEC', '#D1E8D7', '#96C6A8', '#5A9A76', '#2F6C4E'];

export const ContributionCalendar = memo(function ContributionCalendar({ sessions, today }: {
  sessions: readonly FocusSession[]; today: string;
}) {
  const year = useMemo(() => contributionYear(sessions,today), [sessions,today]);
  const [selected,setSelected] = useState(today);
  const scroll = useRef<ScrollView>(null);
  useEffect(() => setSelected(today), [today]);
  const index = Math.max(0,year.days.findIndex(day => day.date === selected));
  const day = year.days[index];
  const labels = useMemo(() => new Map(year.days.map(item => [item.date, `${journalDate(item.date,{weekday:'long',year:'numeric',month:'long',day:'numeric'})}, ${item.sessions} completed ${item.sessions===1?'session':'sessions'}, ${duration(item.focusMs)}${item.date===today?', today':''}`])), [year,today]);
  const months = useMemo(() => year.weeks.flatMap((week,column) => {
    const first = week.find(item => item && (item.date.endsWith('-01') || item.date === year.start));
    return first ? [{ column, text: journalDate(first.date,{month:'short'}) }] : [];
  }), [year]);
  return <View testID="study-contribution-calendar" style={s.calendar}>
    <View style={s.summary}>
      <Text style={s.total}>{year.activeDays} active {year.activeDays === 1 ? 'day' : 'days'}</Text>
      <Text style={s.caption}>Past 365 days</Text>
    </View>
    <View style={s.chart}>
      <View pointerEvents="none" accessible={false} style={s.weekdays}>
        {Array.from({length:7},(_,row) => <Text key={row} style={s.weekday}>{[1,3,5].includes(row) ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][row] : ''}</Text>)}
      </View>
      <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false}
        style={s.scroller} contentContainerStyle={s.chartContent}
        onContentSizeChange={() => scroll.current?.scrollToEnd({animated:false})}
        onLayout={() => scroll.current?.scrollToEnd({animated:false})}
        accessibilityLabel="Daily study activity over the past year">
        <View style={{width:year.weeks.length*STEP-GAP}}>
          <View style={s.months}>
            {months.map(({column,text}) => <Text key={column} style={[s.month,{left:column*STEP}]}>{text}</Text>)}
          </View>
          <View style={s.weeks}>
            {year.weeks.map((week,column) => <View key={column} style={s.week}>
              {week.map((item,row) => item ? <Pressable key={item.date}
                accessibilityRole="button" accessibilityState={{selected:day.date===item.date}} aria-pressed={day.date===item.date}
                accessibilityLabel={labels.get(item.date)}
                onPress={() => setSelected(item.date)}
                style={[s.cell,{backgroundColor:tones[item.level]},item.date===today&&s.today,day.date===item.date&&s.selected]}/>
                : <View key={'blank-'+row} style={s.cell}/>)}
            </View>)}
          </View>
        </View>
      </ScrollView>
    </View>
    <View style={s.legend} accessibilityLabel="Color intensity: no completed sessions, one, two, three, four or more sessions">
      <Text style={s.caption}>Less</Text>
      {tones.map(tone => <View key={tone} style={[s.key,{backgroundColor:tone}]}/>)}
      <Text style={s.caption}>More</Text>
    </View>
    <View style={s.detail}>
      <View style={s.detailCopy} accessibilityLiveRegion="polite">
        <Text style={s.date}>{day.date===today?'Today':journalDate(day.date,{weekday:'short',month:'short',day:'numeric',year:'numeric'})}</Text>
        <Text style={s.caption}>{day.sessions ? `${day.sessions} ${day.sessions===1?'session':'sessions'} · ${duration(day.focusMs)} focused` : 'No completed sessions'}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous study day" disabled={index===0}
        onPress={() => setSelected(year.days[index-1].date)} style={[s.arrow,index===0&&s.disabled]}>
        <ProfileIcon name="back" size={17} color={colors.ink}/>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Next study day" disabled={index===year.days.length-1}
        onPress={() => setSelected(year.days[index+1].date)} style={[s.arrow,index===year.days.length-1&&s.disabled]}>
        <ProfileIcon name="next" size={17} color={colors.ink}/>
      </Pressable>
    </View>
    {!year.activeDays && <Text style={s.empty}>Your first completed session will light up a square.</Text>}
  </View>;
});

const s = StyleSheet.create({
  calendar:{gap:9},summary:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',gap:8},
  total:{fontSize:13,fontWeight:'700',color:colors.ink},caption:{fontSize:11,lineHeight:16,color:colors.muted},
  chart:{flexDirection:'row'},weekdays:{paddingTop:21,width:29,gap:GAP},
  weekday:{height:CELL,fontSize:9,lineHeight:CELL,color:colors.muted},scroller:{flex:1},chartContent:{paddingRight:16,paddingBottom:2},
  months:{height:21,position:'relative'},month:{position:'absolute',top:0,width:34,fontSize:10,color:colors.muted},
  weeks:{flexDirection:'row',gap:GAP},week:{gap:GAP},
  cell:{width:CELL,height:CELL,borderRadius:3,borderWidth:1,borderColor:'transparent'},
  today:{borderColor:colors.primary},selected:{borderColor:colors.ink,borderWidth:2},
  legend:{flexDirection:'row',alignItems:'center',justifyContent:'flex-end',gap:4},key:{width:10,height:10,borderRadius:2},
  detail:{flexDirection:'row',alignItems:'center',borderTopWidth:1,borderTopColor:colors.line,paddingTop:5},
  detailCopy:{flex:1,gap:2},date:{fontSize:12,fontWeight:'700',color:colors.ink},
  arrow:{width:44,height:44,alignItems:'center',justifyContent:'center'},disabled:{opacity:.3},
  empty:{fontSize:12,lineHeight:17,color:colors.muted},
});
