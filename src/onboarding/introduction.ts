export const INTRODUCTION_KEY = 'igloo.introduction.v1';
export type Introduction = { page: 0 | 1 | 2; completed: boolean };

export function restoreIntroduction(raw: unknown): Introduction {
  const value = raw && typeof raw === 'object' ? raw as Partial<Introduction> : {};
  return { page: value.page === 1 || value.page === 2 ? value.page : 0, completed: value.completed === true };
}

export const INTRODUCTION_PAGES = [
  { title: 'A little company for big things.', description: 'Meet Pip, your study companion. Settle in together whenever you need a little time to focus.' },
  { title: 'Find your focus rhythm.', description: 'Try a session length here. When you’re ready, the timer helps you make space for one thing at a time.' },
  { title: 'Build a place of your own.', description: 'Finished focus sessions help your Igloo grow. Earn rewards and make it feel like home.' },
] as const;
