import { studyMilestones } from '../awards/progression';
import { goalDayBounds, shiftLocalDate, type FocusSession } from '../state/dailyGoals';

export type ContributionDay = { date: string; sessions: number; focusMs: number; level: number };
export function contributionLevel(sessions: number) {
  return Math.min(4, Math.max(0, Math.floor(sessions)));
}

/** Attribute completed study to the same saved date used by the streak rules.
 * Reuse progression verification so partial/duplicate/invalid sessions cannot
 * light up the calendar or inflate its totals. No saved data is modified. */
export function contributionYear(history: readonly FocusSession[], today: string) {
  const start = shiftLocalDate(today, -364);
  const days = Array.from({ length: 365 }, (_, index): ContributionDay => ({
    date: shiftLocalDate(start, index), sessions: 0, focusMs: 0, level: 0,
  }));
  const byDate = new Map(days.map(day => [day.date, day]));
  const seen = new Set<string>();
  const ordered = [...history].filter(session => Number.isFinite(session.endedAt)).sort((a,b) => a.endedAt - b.endedAt);
  for (const session of ordered) {
    if (seen.has(session.id)) continue;
    const verified = studyMilestones([session]);
    if (!verified.progress.sessions) continue;
    seen.add(session.id);
    const day = byDate.get(session.date);
    if (!day) continue;
    day.sessions++;
    day.focusMs += verified.progress.time;
    day.level = contributionLevel(day.sessions);
  }
  const leading = new Date(goalDayBounds(start)[0]).getDay();
  const cells: Array<ContributionDay | null> = [...Array(leading).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({length: cells.length / 7}, (_, index) => cells.slice(index * 7, index * 7 + 7));
  const activeDays = days.filter(day => day.sessions > 0).length;
  return { start, today, days, weeks, activeDays, sessions: days.reduce((sum,day) => sum + day.sessions, 0) };
}
