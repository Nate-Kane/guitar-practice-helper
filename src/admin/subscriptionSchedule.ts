export type Cadence = 'week' | 'month' | 'year';

export type SubscriptionSchedule = {
  cadence: Cadence;
  weekday: number;
  dayOfMonth: number;
  month: number;
  startDate: string;
};

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const parseDay = (value: string): Date | null => {
  if (!DAY.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
};

const formatDay = (date: Date): string => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const previousDay = (value: string): string => {
  const parsed = parseDay(value);
  if (!parsed) return value;
  return formatDay(new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() - 1));
};

const lastDayOfMonth = (year: number, monthIndex: number): number =>
  new Date(year, monthIndex + 1, 0).getDate();

const ordinal = (day: number): string => {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  const mod10 = day % 10;
  if (mod10 === 1) return `${day}st`;
  if (mod10 === 2) return `${day}nd`;
  if (mod10 === 3) return `${day}rd`;
  return `${day}th`;
};

// Dates the rule should have run, from its start through `today`.
// A short month uses its last day, so the 31st in February lands on the 28th or 29th.
export const dueDates = (schedule: SubscriptionSchedule, today: string): string[] => {
  const end = parseDay(today);
  const start = parseDay(schedule.startDate);
  if (!end || !start || schedule.startDate > today) return [];

  const dates: string[] = [];

  if (schedule.cadence === 'week') {
    const weekday = ((schedule.weekday % 7) + 7) % 7;
    const cursor = new Date(start);
    cursor.setDate(cursor.getDate() + ((weekday - cursor.getDay() + 7) % 7));
    let guard = 0;
    while (cursor <= end && guard < 400) {
      dates.push(formatDay(cursor));
      cursor.setDate(cursor.getDate() + 7);
      guard += 1;
    }
    return dates;
  }

  if (schedule.cadence === 'year') {
    const monthIndex = Math.min(Math.max(schedule.month, 1), 12) - 1;
    const wanted = Math.min(Math.max(schedule.dayOfMonth, 1), 31);
    for (let year = start.getFullYear(); year <= end.getFullYear() && dates.length < 400; year += 1) {
      const day = Math.min(wanted, lastDayOfMonth(year, monthIndex));
      const key = formatDay(new Date(year, monthIndex, day));
      if (key >= schedule.startDate && key <= today) dates.push(key);
    }
    return dates;
  }

  const wanted = Math.min(Math.max(schedule.dayOfMonth, 1), 31);
  let year = start.getFullYear();
  let monthIndex = start.getMonth();
  let guard = 0;
  while (guard < 400) {
    const monthStart = new Date(year, monthIndex, 1);
    if (monthStart > end) break;
    const day = Math.min(wanted, lastDayOfMonth(year, monthIndex));
    const key = formatDay(new Date(year, monthIndex, day));
    if (key >= schedule.startDate && key <= today) dates.push(key);
    monthIndex += 1;
    if (monthIndex > 11) {
      monthIndex = 0;
      year += 1;
    }
    guard += 1;
  }
  return dates;
};

export const nextRun = (schedule: SubscriptionSchedule, today: string): string | null => {
  const start = parseDay(schedule.startDate);
  const end = parseDay(today);
  if (!start || !end) return null;
  const horizon = formatDay(new Date(end.getFullYear() + 3, end.getMonth(), end.getDate()));
  const dates = dueDates({ ...schedule, startDate: schedule.startDate < today ? today : schedule.startDate }, horizon);
  // dueDates includes `today` when today itself is a run. The next one is the run after today,
  // unless the schedule has not started yet.
  const upcoming = dates.find((date) => date > today);
  if (upcoming) return upcoming;
  const first = dueDates(schedule, horizon)[0];
  return first && first >= today ? first : null;
};

export const describeSchedule = (schedule: SubscriptionSchedule): string => {
  if (schedule.cadence === 'week') {
    const weekday = WEEKDAYS[((schedule.weekday % 7) + 7) % 7];
    return `Every ${weekday}`;
  }
  if (schedule.cadence === 'year') {
    const month = MONTHS[Math.min(Math.max(schedule.month, 1), 12) - 1];
    return `Every ${month} ${ordinal(schedule.dayOfMonth)}`;
  }
  return `The ${ordinal(schedule.dayOfMonth)} of every month`;
};
