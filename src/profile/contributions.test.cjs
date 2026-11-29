const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
const { contributionYear, contributionLevel } = require('./contributions.ts');
const { goalDayBounds, shiftLocalDate } = require('../state/dailyGoals.ts');
function session(date,id,minutes=25) {
 const start=goalDayBounds(date)[0]+12*60*60*1000,end=start+minutes*60000;
 return {id,date,startedAt:start,endedAt:end,focusMs:minutes*60000,spans:[{start,end}],completed:true,goalId:null,goalTitle:null,review:null};
}
test('year has 365 local dates in Sunday-first columns with only future/leading blanks',()=>{
 for(const today of ['2026-11-28','2024-03-01','2024-02-29','2026-01-01']){
  const data=contributionYear([],today),visible=data.weeks.flat().filter(Boolean);
  assert.equal(visible.length,365);assert.equal(visible[0].date,shiftLocalDate(today,-364));assert.equal(visible.at(-1).date,today);
  assert.equal(new Set(visible.map(day=>day.date)).size,365);
  data.weeks.forEach(week=>assert.equal(week.length,7));
  for(const week of data.weeks)week.forEach((day,row)=>{if(day)assert.equal(new Date(goalDayBounds(day.date)[0]).getDay(),row)});
 }
});
test('only verified completed sessions contribute; duplicates and future dates do not',()=>{
 const today='2026-11-28',a=session(today,'a'),partial={...session(today,'partial'),completed:false};
 const corrupt={...session(today,'corrupt'),spans:[]};
 const data=contributionYear([a,a,partial,corrupt,session('2026-11-27','b',50),session('2026-11-29','future')],today);
 assert.equal(data.sessions,2);assert.equal(data.activeDays,2);
 assert.equal(data.days.at(-1).focusMs,25*60000);assert.equal(data.days.at(-1).sessions,1);
});
test('activity uses saved completion dates consistently with existing streak rules',()=>{
 const date='2026-11-28',entry=session(date,'overnight');
 entry.startedAt=goalDayBounds(date)[0]-10*60000;entry.endedAt=goalDayBounds(date)[0]+15*60000;entry.spans=[{start:entry.startedAt,end:entry.endedAt}];
 const data=contributionYear([entry],date);
 assert.equal(data.days.at(-1).focusMs,25*60000);assert.equal(data.days.at(-2).sessions,0);
});
test('four intensity levels reflect sessions, with no activity at zero',()=>{
 assert.deepEqual([0,1,2,3,4,5,25].map(contributionLevel),[0,1,2,3,4,4,4]);
 const date='2026-11-28';const data=contributionYear(Array.from({length:5},(_,i)=>session(date,String(i))),date);
 assert.equal(data.days.at(-1).level,4);assert.equal(data.days.at(-1).focusMs,125*60000);
});
test('old sessions remain in history but outside the rolling year',()=>{
 const history=[session('2020-01-01','old'),session('2026-11-28','new')];
 const before=JSON.stringify(history);const data=contributionYear(history,'2026-11-28');
 assert.equal(data.sessions,1);assert.equal(JSON.stringify(history),before);
});

test('demo fills the preview with long streaks without mutating real sessions',()=>{
 const {demoContributionSessions}=require('./contributionsDemo.ts');
 const {studyMilestones}=require('../awards/progression.ts');
 const {studyStreak}=require('../state/dailyGoals.ts');
 const sessions=demoContributionSessions('2026-11-28');
 const year=contributionYear(sessions,'2026-11-28');
 assert.ok(year.activeDays>280);
 assert.deepEqual(studyStreak(studyMilestones(sessions).verifiedDays,'2026-11-28'),{current:96,longest:130});
 assert.equal(contributionYear([],'2026-11-28').activeDays,0);
});
