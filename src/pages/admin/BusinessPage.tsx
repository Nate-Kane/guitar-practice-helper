import { FC, FormEvent, useEffect, useMemo, useState } from 'react';
import { PeriodView, formatDay, isInPeriod, periodLabel, shiftPeriod } from '../../admin/period';
import { ADMIN_PAGE, BTN_PRIMARY, BTN_SECONDARY, ERROR_BANNER, INPUT_LIGHT, LABEL_LIGHT } from '../../admin/ui';
import SubscriptionsSection from '../../components/admin/SubscriptionsSection';
import {
  BusinessTransaction,
  Subscription,
  TransactionType,
  addTransaction,
  centsToAmountInput,
  deleteTransaction,
  dollarsToCents,
  formatCents,
  listSubscriptions,
  listTransactions,
  postDueSubscriptions,
} from '../../services/businessService';
import { StudentRecord, listStudents, updateStudent } from '../../services/studentService';

const VIEWS: { id: PeriodView; label: string }[] = [
  { id: 'month', label: 'Month' },
  { id: 'quarter', label: 'Quarter' },
  { id: 'year', label: 'Year' },
];

const today = () => formatDay(new Date());

const lessonTopic = (name: string) => `Lesson for ${name}`;

const lastLessonAmount = (transactions: BusinessTransaction[], student: StudentRecord): number | null => {
  if (typeof student.lessonAmountCents === 'number') return student.lessonAmountCents;
  const previous = transactions.find((entry) => {
    if (entry.type !== 'lesson') return false;
    if (entry.studentId) return entry.studentId === student.id;
    return entry.topic === lessonTopic(student.name);
  });
  return previous?.amountCents ?? null;
};

const BusinessPage: FC = () => {
  const [transactions, setTransactions] = useState<BusinessTransaction[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [view, setView] = useState<PeriodView>('month');
  const [anchor, setAnchor] = useState(() => new Date());
  const [type, setType] = useState<TransactionType>('lesson');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [topic, setTopic] = useState('Lesson for ');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingPreset, setIsSavingPreset] = useState(false);

  const load = async (quiet = false) => {
    if (!quiet) setIsLoading(true);
    setError('');
    try {
      const [transactionRows, studentRows, subscriptionRows] = await Promise.all([
        listTransactions(),
        listStudents(),
        listSubscriptions(),
      ]);
      const posted = await postDueSubscriptions(subscriptionRows, transactionRows, today());
      setTransactions(posted.created > 0 ? await listTransactions() : transactionRows);
      setStudents(studentRows);
      setSubscriptions(subscriptionRows);
      if (posted.warnings.length > 0) setError(posted.warnings.join(' '));
    } catch (err) {
      console.error('Failed to load transactions:', err);
      setError('Could not load income and expenses.');
    } finally {
      if (!quiet) setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visible = useMemo(
    () => transactions.filter((entry) => isInPeriod(entry.date, view, anchor)),
    [transactions, view, anchor]
  );

  const incomeCents = visible
    .filter((entry) => entry.type === 'income' || entry.type === 'lesson')
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  const expenseCents = visible
    .filter((entry) => entry.type === 'expense')
    .reduce((sum, entry) => sum + entry.amountCents, 0);
  const profitCents = incomeCents - expenseCents;

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    const amountCents = dollarsToCents(amount);
    if (amountCents === null) {
      setError('Enter an amount greater than 0, with up to two decimal places.');
      return;
    }
    if (!topic.trim()) {
      setError('Add a topic for this entry.');
      return;
    }
    if (!date) {
      setError('Choose a date.');
      return;
    }

    if (type === 'lesson' && !selectedStudentId) {
      setError('Choose which student this lesson was for.');
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      await addTransaction({
        type,
        amountCents,
        topic: topic.trim(),
        date,
        note: note.trim(),
        studentId: type === 'lesson' ? selectedStudentId || '' : '',
        subscriptionId: '',
        occurrenceKey: '',
      });
      if (type === 'lesson' && selectedStudentId) {
        await updateStudent(selectedStudentId, { lessonAmountCents: amountCents });
        setStudents((current) =>
          current.map((student) =>
            student.id === selectedStudentId ? { ...student, lessonAmountCents: amountCents } : student
          )
        );
      }
      setAmount('');
      setNote('');
      setDate(today());
      setSelectedStudentId(null);
      setTopic(type === 'lesson' ? 'Lesson for ' : '');
      await load();
    } catch (err) {
      console.error('Failed to add transaction:', err);
      setError('Could not save that entry.');
    } finally {
      setIsSaving(false);
    }
  };

  const selectedStudent = students.find((student) => student.id === selectedStudentId) ?? null;
  const rememberedCents = selectedStudent ? lastLessonAmount(transactions, selectedStudent) : null;
  const enteredCents = dollarsToCents(amount);
  const presetMatches = rememberedCents !== null && enteredCents === rememberedCents;

  const chooseType = (next: TransactionType) => {
    setType(next);
    setError('');
    if (next === 'lesson') {
      setSelectedStudentId(null);
      setTopic('Lesson for ');
      setAmount('');
      return;
    }
    setSelectedStudentId(null);
    if (topic.startsWith('Lesson for')) {
      setTopic('');
      setAmount('');
    }
  };

  const chooseStudent = (student: StudentRecord) => {
    const cents = lastLessonAmount(transactions, student);
    setSelectedStudentId(student.id);
    setTopic(lessonTopic(student.name));
    setAmount(cents === null ? '' : centsToAmountInput(cents));
    setError('');
  };

  const savePreset = async () => {
    if (!selectedStudent || enteredCents === null) {
      setError('Enter an amount before saving it for this student.');
      return;
    }
    setIsSavingPreset(true);
    setError('');
    try {
      await updateStudent(selectedStudent.id, { lessonAmountCents: enteredCents });
      setStudents((current) =>
        current.map((student) =>
          student.id === selectedStudent.id ? { ...student, lessonAmountCents: enteredCents } : student
        )
      );
    } catch (err) {
      console.error('Failed to save lesson amount:', err);
      setError('Could not save that lesson amount.');
    } finally {
      setIsSavingPreset(false);
    }
  };

  const handleDelete = async (entry: BusinessTransaction) => {
    if (!window.confirm('Delete this entry?')) return;
    setError('');
    try {
      await deleteTransaction(entry);
      setTransactions((current) => current.filter((item) => item.id !== entry.id));
    } catch (err) {
      console.error('Failed to delete transaction:', err);
      setError('Could not delete that entry.');
    }
  };

  return (
    <main className={ADMIN_PAGE}>
      <div>
        <h1 className="text-2xl font-bold text-amber-900">Business</h1>
        <p className="text-amber-800/80 text-sm mt-1">
          Income, expenses, and profit for the period you are viewing.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1">
          {VIEWS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={view === option.id ? BTN_PRIMARY : BTN_SECONDARY}
              onClick={() => setView(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={BTN_SECONDARY}
            onClick={() => setAnchor((current) => shiftPeriod(view, current, -1))}
          >
            Previous
          </button>
          <p className="min-w-36 text-center text-sm font-semibold text-amber-900">
            {periodLabel(view, anchor)}
          </p>
          <button
            type="button"
            className={BTN_SECONDARY}
            onClick={() => setAnchor((current) => shiftPeriod(view, current, 1))}
          >
            Next
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <TotalCard label="Income" value={formatCents(incomeCents)} tone="income" />
        <TotalCard label="Expenses" value={formatCents(expenseCents)} tone="expense" />
        <TotalCard
          label="Profit"
          value={formatCents(profitCents)}
          tone={profitCents < 0 ? 'expense' : 'income'}
        />
      </div>

      {error && <p className={ERROR_BANNER}>{error}</p>}

      <form onSubmit={handleAdd} className="rounded-lg bg-white border border-amber-900/15 shadow p-5 space-y-4">
        <h2 className="text-lg font-bold text-amber-900">Add entry</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={type === 'lesson' ? BTN_PRIMARY : BTN_SECONDARY}
            onClick={() => chooseType('lesson')}
          >
            Lesson
          </button>
          <button
            type="button"
            className={type === 'income' ? BTN_PRIMARY : BTN_SECONDARY}
            onClick={() => chooseType('income')}
          >
            Income
          </button>
          <button
            type="button"
            className={type === 'expense' ? BTN_PRIMARY : BTN_SECONDARY}
            onClick={() => chooseType('expense')}
          >
            Expense
          </button>
        </div>
        {type === 'lesson' && (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-amber-900">Who was the lesson for?</p>
            {students.length === 0 ? (
              <p className="text-sm text-amber-800/70">Add students on the Students page first.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {students.map((student) => (
                  <button
                    key={student.id}
                    type="button"
                    className={student.id === selectedStudentId ? BTN_PRIMARY : BTN_SECONDARY}
                    onClick={() => chooseStudent(student)}
                  >
                    {student.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="amount" className={LABEL_LIGHT}>Amount</label>
            <input
              id="amount"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className={INPUT_LIGHT}
              required
            />
          </div>
          <div>
            <label htmlFor="topic" className={LABEL_LIGHT}>Topic</label>
            <input
              id="topic"
              placeholder="Lessons, strings, rent"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              className={INPUT_LIGHT}
              required
            />
          </div>
          <div>
            <label htmlFor="entry-date" className={LABEL_LIGHT}>Date</label>
            <input
              id="entry-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={INPUT_LIGHT}
              required
            />
          </div>
        </div>
        {type === 'lesson' && selectedStudent && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-amber-800/80">
              {rememberedCents === null
                ? `Save this amount to reuse it the next time ${selectedStudent.name} has a lesson.`
                : presetMatches
                  ? `Using ${selectedStudent.name}'s saved lesson amount.`
                  : `This is different from ${selectedStudent.name}'s saved amount.`}
            </p>
            <button
              type="button"
              className={BTN_SECONDARY}
              onClick={savePreset}
              disabled={isSavingPreset || enteredCents === null || presetMatches}
            >
              {isSavingPreset ? 'Saving amount...' : `Save amount for ${selectedStudent.name}`}
            </button>
          </div>
        )}
        <div>
          <label htmlFor="entry-note" className={LABEL_LIGHT}>Note</label>
          <input
            id="entry-note"
            placeholder="Optional"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className={INPUT_LIGHT}
          />
        </div>
        <div className="flex justify-end">
          <button type="submit" className={BTN_PRIMARY} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Add'}
          </button>
        </div>
      </form>

      <SubscriptionsSection subscriptions={subscriptions} onChanged={() => load(true)} />

      {isLoading ? (
        <p className="text-center text-amber-900 py-8">Loading entries...</p>
      ) : visible.length === 0 ? (
        <p className="text-center text-amber-900 py-8">No entries in {periodLabel(view, anchor)}.</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((entry) => {
            const isExpense = entry.type === 'expense';
            return (
              <li
                key={entry.id}
                className={`rounded-lg border shadow px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
                  isExpense
                    ? 'bg-[#faf6f6] border-red-900/10'
                    : 'bg-[#f4faf6] border-emerald-900/10'
                }`}
              >
                <div>
                  <p className="font-semibold text-amber-900">
                    {entry.topic}
                    <span className="ml-2 text-xs font-medium uppercase tracking-wide text-amber-800/70">
                      {entry.type}
                      {entry.subscriptionId ? ' · subscription' : ''}
                    </span>
                  </p>
                  <p className="text-sm text-amber-800/80 mt-1">
                    {entry.date}
                    {entry.note ? ` · ${entry.note}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className={`font-bold ${isExpense ? 'text-red-700' : 'text-emerald-700'}`}>
                    {isExpense ? '−' : '+'}
                    {formatCents(entry.amountCents)}
                  </p>
                  <button
                    type="button"
                    aria-label={`Delete ${entry.topic}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-400 hover:bg-red-50 hover:text-red-500 cursor-pointer"
                    onClick={() => handleDelete(entry)}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
};

const TotalCard: FC<{ label: string; value: string; tone: 'income' | 'expense' }> = ({
  label,
  value,
  tone,
}) => (
  <div
    className={`rounded-lg border shadow px-4 py-4 ${
      tone === 'expense' ? 'bg-[#faf6f6] border-red-900/10' : 'bg-[#f4faf6] border-emerald-900/10'
    }`}
  >
    <p className="text-sm text-amber-800/80">{label}</p>
    <p className={`text-2xl font-bold mt-1 ${tone === 'expense' ? 'text-red-700' : 'text-emerald-700'}`}>
      {value}
    </p>
  </div>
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

export default BusinessPage;
