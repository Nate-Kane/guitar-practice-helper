import { FC, FormEvent, useEffect, useState } from 'react';
import { BTN_SECONDARY, ERROR_BANNER, INPUT_LIGHT } from '../../admin/ui';
import {
  ContentGoal,
  addContentGoal,
  deleteContentGoal,
  loadContentGoals,
  setContentGoalDone,
} from '../../services/contentGoalService';
import type { GoalCadence } from '../../admin/contentGoals';

const ContentGoalsSection: FC = () => {
  const [goals, setGoals] = useState<ContentGoal[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      setGoals(await loadContentGoals());
    } catch (err) {
      console.error('Failed to load content goals:', err);
      setError('Could not load content goals.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async (goal: ContentGoal, index: number) => {
    const done = goal.done.map((checked, itemIndex) => (itemIndex === index ? !checked : checked));
    setGoals((current) => current.map((item) => (item.id === goal.id ? { ...item, done } : item)));
    setError('');
    try {
      await setContentGoalDone(goal.id, done);
    } catch (err) {
      console.error('Failed to update content goal:', err);
      setError('Could not update that goal.');
      setGoals(await loadContentGoals());
    }
  };

  const remove = async (goal: ContentGoal) => {
    if (!window.confirm(`Remove "${goal.label}"?`)) return;
    setError('');
    try {
      await deleteContentGoal(goal.id);
      setGoals((current) => current.filter((item) => item.id !== goal.id));
    } catch (err) {
      console.error('Failed to delete content goal:', err);
      setError('Could not remove that goal.');
    }
  };

  const add = async (cadence: GoalCadence, label: string, count: number) => {
    await addContentGoal(label, cadence, count);
    setGoals(await loadContentGoals());
  };

  return (
    <section className="rounded-lg bg-white border border-amber-900/15 shadow p-5 space-y-4">
      <div>
        <h2 className="text-lg font-bold text-amber-900">Goals</h2>
        <p className="text-sm text-amber-800/80 mt-1">
          Checks clear when the next week or month starts, the next time you open this page. Weeks start on Monday.
        </p>
      </div>
      {error && <p className={ERROR_BANNER}>{error}</p>}
      {isLoading ? (
        <p className="text-sm text-amber-800/70">Loading goals...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <GoalColumn
            title="Weekly"
            detail="Resets Monday"
            cadence="week"
            goals={goals.filter((goal) => goal.cadence === 'week')}
            onToggle={toggle}
            onRemove={remove}
            onAdd={add}
          />
          <GoalColumn
            title="Monthly"
            detail="Resets on the 1st"
            cadence="month"
            goals={goals.filter((goal) => goal.cadence === 'month')}
            onToggle={toggle}
            onRemove={remove}
            onAdd={add}
          />
        </div>
      )}
    </section>
  );
};

const GoalColumn: FC<{
  title: string;
  detail: string;
  cadence: GoalCadence;
  goals: ContentGoal[];
  onToggle: (goal: ContentGoal, index: number) => void;
  onRemove: (goal: ContentGoal) => void;
  onAdd: (cadence: GoalCadence, label: string, count: number) => Promise<void>;
}> = ({ title, detail, cadence, goals, onToggle, onRemove, onAdd }) => {
  const [label, setLabel] = useState('');
  const [count, setCount] = useState('1');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = label.trim();
    const amount = Number(count);
    if (!trimmed) {
      setError('Name this goal.');
      return;
    }
    if (!Number.isInteger(amount) || amount < 1 || amount > 12) {
      setError('How many should be from 1 to 12.');
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      await onAdd(cadence, trimmed, amount);
      setLabel('');
      setCount('1');
    } catch (err) {
      console.error('Failed to add content goal:', err);
      setError('Could not add that goal.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-bold text-amber-900">{title}</h3>
        <p className="text-xs text-amber-800/70">{detail}</p>
      </div>
      {goals.length === 0 ? (
        <p className="text-sm text-amber-800/70">No {title.toLowerCase()} goals yet.</p>
      ) : (
        <ul className="space-y-2">
          {goals.map((goal) => {
            const finished = goal.done.filter(Boolean).length;
            return (
              <li key={goal.id} className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  {goal.done.map((checked, index) => (
                    <input
                      key={`${goal.id}-${index}`}
                      type="checkbox"
                      checked={checked}
                      aria-label={`${goal.label} ${index + 1} of ${goal.count}`}
                      onChange={() => onToggle(goal, index)}
                      className="h-4 w-4 accent-amber-900"
                    />
                  ))}
                </div>
                <span className={`flex-1 text-sm text-amber-900 ${finished === goal.count ? 'line-through decoration-amber-900/40' : ''}`}>
                  {goal.label}
                  {goal.count > 1 ? ` (${finished} of ${goal.count})` : ''}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${goal.label}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-400 hover:bg-red-50 hover:text-red-500 cursor-pointer"
                  onClick={() => onRemove(goal)}
                >
                  <TrashIcon />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={handleAdd} className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder={cadence === 'week' ? 'Instructional post' : 'YouTube video'}
          aria-label={`${title} goal`}
          className={INPUT_LIGHT}
        />
        <input
          value={count}
          onChange={(event) => setCount(event.target.value)}
          type="number"
          min={1}
          max={12}
          aria-label={`How many ${title.toLowerCase()}`}
          className={`${INPUT_LIGHT} sm:w-16`}
        />
        <button type="submit" className={BTN_SECONDARY} disabled={isSaving}>
          {isSaving ? 'Adding...' : 'Add'}
        </button>
      </form>
      {error && <p className="text-sm font-medium text-red-800">{error}</p>}
    </div>
  );
};

const TrashIcon: FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-4 w-4"
    aria-hidden="true"
  >
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M19 6l-1 14H6L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
  </svg>
);

export default ContentGoalsSection;
