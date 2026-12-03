export const ONE_TIME_DONE_DAYS = 7;
export const REUSABLE_RESET_DAYS = 45;

const DAY_MS = 24 * 60 * 60 * 1000;

export type ContentLifecycle = {
  reusable: boolean;
  completedAt: string;
};

export type ContentFollowUp = 'keep' | 'delete' | 'reopen';

// The timer starts when the idea is checked off. One-time ideas are removed after
// 7 days. Reusable ideas stay and become unchecked after 45 days.
export const contentFollowUp = (idea: ContentLifecycle, now: number): ContentFollowUp => {
  if (!idea.completedAt) return 'keep';
  const completed = Date.parse(idea.completedAt);
  if (Number.isNaN(completed)) return 'keep';
  const age = now - completed;
  if (age < 0) return 'keep';
  if (idea.reusable) return age >= REUSABLE_RESET_DAYS * DAY_MS ? 'reopen' : 'keep';
  return age >= ONE_TIME_DONE_DAYS * DAY_MS ? 'delete' : 'keep';
};

export const contentReadyAt = (idea: ContentLifecycle): Date | null => {
  if (!idea.completedAt) return null;
  const completed = Date.parse(idea.completedAt);
  if (Number.isNaN(completed)) return null;
  const days = idea.reusable ? REUSABLE_RESET_DAYS : ONE_TIME_DONE_DAYS;
  return new Date(completed + days * DAY_MS);
};

export const formatContentStatus = (idea: ContentLifecycle): string => {
  const ready = contentReadyAt(idea);
  if (!ready) return '';
  const label = ready.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return idea.reusable ? `Ready again ${label}` : `Removes ${label}`;
};
