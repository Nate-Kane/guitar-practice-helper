export type GoalCadence = 'week' | 'month';

// The week starts Monday. The key is that Monday's date, so every day until the next
// Monday shares one checklist.
export const goalPeriodKey = (cadence: GoalCadence, now: Date): string => {
  if (cadence === 'month') {
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const month = String(monday.getMonth() + 1).padStart(2, '0');
  const date = String(monday.getDate()).padStart(2, '0');
  return `${monday.getFullYear()}-${month}-${date}`;
};
