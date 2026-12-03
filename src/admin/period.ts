export type PeriodView = 'month' | 'quarter' | 'year';

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const startOfPeriod = (view: PeriodView, anchor: Date): Date => {
  const day = startOfDay(anchor);
  if (view === 'year') return new Date(day.getFullYear(), 0, 1);
  if (view === 'quarter') {
    const quarterStartMonth = Math.floor(day.getMonth() / 3) * 3;
    return new Date(day.getFullYear(), quarterStartMonth, 1);
  }
  return new Date(day.getFullYear(), day.getMonth(), 1);
};

export const endOfPeriod = (view: PeriodView, anchor: Date): Date => {
  const start = startOfPeriod(view, anchor);
  if (view === 'year') return new Date(start.getFullYear(), 11, 31);
  if (view === 'quarter') return new Date(start.getFullYear(), start.getMonth() + 3, 0);
  return new Date(start.getFullYear(), start.getMonth() + 1, 0);
};

export const shiftPeriod = (view: PeriodView, anchor: Date, direction: -1 | 1): Date => {
  const start = startOfPeriod(view, anchor);
  if (view === 'year') return new Date(start.getFullYear() + direction, 0, 1);
  if (view === 'quarter') return new Date(start.getFullYear(), start.getMonth() + direction * 3, 1);
  return new Date(start.getFullYear(), start.getMonth() + direction, 1);
};

export const formatDay = (date: Date): string => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const periodLabel = (view: PeriodView, anchor: Date): string => {
  const start = startOfPeriod(view, anchor);
  if (view === 'year') return String(start.getFullYear());
  if (view === 'quarter') {
    const quarter = Math.floor(start.getMonth() / 3) + 1;
    return `Q${quarter} ${start.getFullYear()}`;
  }
  return start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

export const isInPeriod = (date: string, view: PeriodView, anchor: Date): boolean => {
  const start = formatDay(startOfPeriod(view, anchor));
  const end = formatDay(endOfPeriod(view, anchor));
  return date >= start && date <= end;
};
