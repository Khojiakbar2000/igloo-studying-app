import { goalDayBounds, shiftLocalDate, type FocusSession } from '../state/dailyGoals';

/** Read-only visual preview. These sessions are never passed to persistence. */
export function demoContributionSessions(today: string): FocusSession[] {
  const sessions: FocusSession[] = [];
  for (let ago=0;ago<365;ago++) {
    const active=ago<96 || (ago>=160&&ago<290) || (ago>=112&&ago<145) || (ago>=310&&ago<350&&ago%7!==0);
    if (!active) continue;
    const date=shiftLocalDate(today,-ago);
    const count=1+(ago*7+Math.floor(ago/9))%4;
    for (let index=0;index<count;index++) {
      const start=goalDayBounds(date)[0]+(8+index)*60*60*1000;
      const end=start+25*60*1000;
      sessions.push({id:`streak-preview-${date}-${index}`,date,startedAt:start,endedAt:end,focusMs:25*60*1000,
        spans:[{start,end}],completed:true,goalId:null,goalTitle:null,review:null});
    }
  }
  return sessions;
}
