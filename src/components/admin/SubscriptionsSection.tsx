import { FC, FormEvent, useState } from 'react';
import {
  MONTHS,
  WEEKDAYS,
  describeSchedule,
  dueDates,
  nextRun,
  type Cadence,
  type SubscriptionSchedule,
} from '../../admin/subscriptionSchedule';
import { BTN_PRIMARY, BTN_SECONDARY, ERROR_BANNER, INPUT_LIGHT, LABEL_LIGHT } from '../../admin/ui';
import { formatDay } from '../../admin/period';
import {
  Subscription,
  SubscriptionInput,
  SubscriptionType,
  addSubscription,
  centsToAmountInput,
  deleteSubscription,
  SUBSCRIPTION_POST_LIMIT,
  dollarsToCents,
  formatCents,
  setSubscriptionActive,
  updateSubscription,
} from '../../services/businessService';

const CADENCES: { id: Cadence; label: string }[] = [
  { id: 'week', label: 'Every week' },
  { id: 'month', label: 'Every month' },
  { id: 'year', label: 'Every year' },
];

const today = () => formatDay(new Date());

const formatLong = (value: string): string => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const emptyForm = () => {
  const now = new Date();
  return {
    type: 'expense' as SubscriptionType,
    topic: '',
    amount: '',
    cadence: 'month' as Cadence,
    weekday: now.getDay(),
    dayOfMonth: now.getDate(),
    month: now.getMonth() + 1,
    startDate: today(),
  };
};

type SubscriptionsSectionProps = {
  subscriptions: Subscription[];
  onChanged: () => Promise<void>;
};

const SubscriptionsSection: FC<SubscriptionsSectionProps> = ({ subscriptions, onChanged }) => {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [preservedNote, setPreservedNote] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const schedule = (): SubscriptionSchedule => ({
    cadence: form.cadence,
    weekday: form.weekday,
    dayOfMonth: form.dayOfMonth,
    month: form.month,
    startDate: form.startDate,
  });

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
    setPreservedNote('');
  };

  const startEdit = (subscription: Subscription) => {
    setEditingId(subscription.id);
    setPreservedNote(subscription.note);
    setForm({
      type: subscription.type,
      topic: subscription.topic,
      amount: centsToAmountInput(subscription.amountCents),
      cadence: subscription.cadence,
      weekday: subscription.weekday,
      dayOfMonth: subscription.dayOfMonth,
      month: subscription.month,
      startDate: subscription.startDate,
    });
    setError('');
  };

  const buildInput = (): SubscriptionInput | null => {
    const amountCents = dollarsToCents(form.amount);
    if (amountCents === null) {
      setError('Enter an amount greater than 0, with up to two decimal places.');
      return null;
    }
    if (!form.topic.trim()) {
      setError('Say what this subscription is.');
      return null;
    }
    if (!form.startDate) {
      setError('Choose the starting date.');
      return null;
    }
    if (form.cadence !== 'week' && (form.dayOfMonth < 1 || form.dayOfMonth > 31)) {
      setError('Pick a day from 1 to 31.');
      return null;
    }
    return {
      type: form.type,
      topic: form.topic.trim(),
      amountCents,
      note: preservedNote,
      cadence: form.cadence,
      weekday: form.weekday,
      dayOfMonth: form.dayOfMonth,
      month: form.month,
      startDate: form.startDate,
    };
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    const input = buildInput();
    if (!input) return;
    setIsSaving(true);
    setError('');
    try {
      if (editingId) await updateSubscription(editingId, input);
      else await addSubscription(input);
      resetForm();
      await onChanged();
    } catch (err) {
      console.error('Failed to save subscription:', err);
      setError('Could not save that subscription.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePause = async (subscription: Subscription) => {
    setError('');
    try {
      await setSubscriptionActive(subscription, !subscription.active, today());
      await onChanged();
    } catch (err) {
      console.error('Failed to pause subscription:', err);
      setError('Could not update that subscription.');
    }
  };

  const handleDelete = async (subscription: Subscription) => {
    if (!window.confirm(`Remove ${subscription.topic}? Entries already added stay in the list.`)) return;
    setError('');
    try {
      await deleteSubscription(subscription.id);
      if (editingId === subscription.id) resetForm();
      await onChanged();
    } catch (err) {
      console.error('Failed to delete subscription:', err);
      setError('Could not remove that subscription.');
    }
  };

  const current = schedule();
  const alreadyDue = form.startDate ? dueDates(current, today()) : [];
  const following = form.startDate ? nextRun(current, today()) : null;

  return (
    <section
      className={`rounded-lg bg-white border border-amber-900/15 shadow ${
        isOpen ? 'p-5 space-y-4' : 'px-5 py-3'
      }`}
    >
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="text-lg font-bold text-amber-900">Subscriptions</span>
        <span className="flex items-center gap-2 text-sm font-medium text-amber-800/70">
          {subscriptions.length > 0 ? subscriptions.length : null}
          <ChevronIcon open={isOpen} />
        </span>
      </button>

      {isOpen && (
        <p className="text-sm text-amber-800/80">
          A repeating charge, like Zoom. The next time you open this page on or after the run date, that
          entry is added for you. Set the starting date to the next bill if earlier months are already in
          the list.
        </p>
      )}

      {isOpen && error && <p className={ERROR_BANNER}>{error}</p>}

      {isOpen && (
      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(['income', 'expense'] as const).map((option) => (
            <button
              key={option}
              type="button"
              className={form.type === option ? BTN_PRIMARY : BTN_SECONDARY}
              onClick={() => setForm((currentForm) => ({ ...currentForm, type: option }))}
            >
              {option === 'income' ? 'Income' : 'Expense'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="subscription-topic" className={LABEL_LIGHT}>What is it</label>
            <input
              id="subscription-topic"
              placeholder="Zoom Pro"
              value={form.topic}
              onChange={(event) => setForm((currentForm) => ({ ...currentForm, topic: event.target.value }))}
              className={INPUT_LIGHT}
              required
            />
          </div>
          <div>
            <label htmlFor="subscription-amount" className={LABEL_LIGHT}>Amount</label>
            <input
              id="subscription-amount"
              inputMode="decimal"
              placeholder="0.00"
              value={form.amount}
              onChange={(event) => setForm((currentForm) => ({ ...currentForm, amount: event.target.value }))}
              className={INPUT_LIGHT}
              required
            />
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-amber-900">Runs</p>
          <div className="flex flex-wrap gap-2">
            {CADENCES.map((option) => (
              <button
                key={option.id}
                type="button"
                className={form.cadence === option.id ? BTN_PRIMARY : BTN_SECONDARY}
                onClick={() => setForm((currentForm) => ({ ...currentForm, cadence: option.id }))}
              >
                {option.label}
              </button>
            ))}
          </div>

          {form.cadence === 'week' ? (
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((label, index) => (
                <button
                  key={label}
                  type="button"
                  className={form.weekday === index ? BTN_PRIMARY : BTN_SECONDARY}
                  onClick={() => setForm((currentForm) => ({ ...currentForm, weekday: index }))}
                >
                  {label.slice(0, 3)}
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {form.cadence === 'year' && (
                <div>
                  <label htmlFor="subscription-month" className={LABEL_LIGHT}>Month</label>
                  <select
                    id="subscription-month"
                    value={form.month}
                    onChange={(event) =>
                      setForm((currentForm) => ({ ...currentForm, month: Number(event.target.value) }))
                    }
                    className={INPUT_LIGHT}
                  >
                    {MONTHS.map((label, index) => (
                      <option key={label} value={index + 1}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label htmlFor="subscription-day" className={LABEL_LIGHT}>Day of the month</label>
                <input
                  id="subscription-day"
                  type="number"
                  min={1}
                  max={31}
                  value={form.dayOfMonth}
                  onChange={(event) =>
                    setForm((currentForm) => ({ ...currentForm, dayOfMonth: Number(event.target.value) }))
                  }
                  className={INPUT_LIGHT}
                  required
                />
              </div>
            </div>
          )}
        </div>

        <div className="max-w-xs">
          <label htmlFor="subscription-start" className={LABEL_LIGHT}>Starting</label>
          <input
            id="subscription-start"
            type="date"
            value={form.startDate}
            onChange={(event) => setForm((currentForm) => ({ ...currentForm, startDate: event.target.value }))}
            className={INPUT_LIGHT}
            required
          />
        </div>

        <p className="text-sm text-amber-800/80">
          {alreadyDue.length > SUBSCRIPTION_POST_LIMIT
            ? `That starting date is already ${alreadyDue.length} charges behind, so nothing will be added automatically. Move it closer to today if those months are already in the list.`
            : alreadyDue.length > 0
              ? `Saving this adds ${alreadyDue.length} ${alreadyDue.length === 1 ? 'entry' : 'entries'} now, from ${formatLong(alreadyDue[0])} through ${formatLong(alreadyDue[alreadyDue.length - 1])}.`
              : following
                ? `${describeSchedule(current)}. First entry on ${formatLong(following)}. Nothing is added until then.`
                : 'Pick a starting date to see when the first entry lands.'}
        </p>

        <div className="flex justify-end gap-2">
          {editingId && (
            <button type="button" className={BTN_SECONDARY} onClick={resetForm}>
              Cancel
            </button>
          )}
          <button type="submit" className={BTN_PRIMARY} disabled={isSaving}>
            {isSaving ? 'Saving...' : editingId ? 'Save changes' : 'Add subscription'}
          </button>
        </div>
      </form>
      )}

      {isOpen && subscriptions.length > 0 && (
        <ul className="space-y-3">
          {subscriptions.map((subscription) => {
            const isExpense = subscription.type === 'expense';
            const upcoming = subscription.active ? nextRun(subscription, today()) : null;
            return (
              <li
                key={subscription.id}
                className={`rounded-lg border px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
                  isExpense ? 'bg-[#faf6f6] border-red-900/10' : 'bg-[#f4faf6] border-emerald-900/10'
                } ${editingId === subscription.id ? 'ring-2 ring-amber-900/40' : ''}`}
              >
                <div>
                  <p className="font-semibold text-amber-900">
                    {subscription.topic}
                    <span className="ml-2 text-xs font-medium uppercase tracking-wide text-amber-800/70">
                      {subscription.type}
                      {!subscription.active ? ' · paused' : ''}
                    </span>
                  </p>
                  <p className="text-sm text-amber-800/80 mt-1">
                    {describeSchedule(subscription)}
                    {upcoming ? ` · next ${formatLong(upcoming)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className={`font-bold ${isExpense ? 'text-red-700' : 'text-emerald-700'}`}>
                    {isExpense ? '−' : '+'}
                    {formatCents(subscription.amountCents)}
                  </p>
                  <button type="button" className={`${BTN_SECONDARY} h-8 px-3`} onClick={() => startEdit(subscription)}>
                    Edit
                  </button>
                  <button type="button" className={`${BTN_SECONDARY} h-8 px-3`} onClick={() => handlePause(subscription)}>
                    {subscription.active ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${subscription.topic}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-400 hover:bg-red-50 hover:text-red-500 cursor-pointer"
                    onClick={() => handleDelete(subscription)}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

const ChevronIcon: FC<{ open: boolean }> = ({ open }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`h-4 w-4 text-amber-900 transition-transform ${open ? 'rotate-90' : ''}`}
    aria-hidden="true"
  >
    <path d="M9 6l6 6-6 6" />
  </svg>
);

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

export default SubscriptionsSection;
