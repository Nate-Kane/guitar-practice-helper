import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { dueDates, previousDay, type Cadence, type SubscriptionSchedule } from '../admin/subscriptionSchedule';
import { app } from '../firebase';

export type TransactionType = 'lesson' | 'income' | 'expense';

export type BusinessTransaction = {
  id: string;
  type: TransactionType;
  amountCents: number;
  topic: string;
  date: string;
  note: string;
  studentId: string;
  subscriptionId: string;
  occurrenceKey: string;
};

export type SubscriptionType = 'income' | 'expense';

export type Subscription = SubscriptionSchedule & {
  id: string;
  type: SubscriptionType;
  topic: string;
  amountCents: number;
  note: string;
  active: boolean;
  skippedOccurrenceKeys: string[];
};

export type SubscriptionInput = Omit<Subscription, 'id' | 'active' | 'skippedOccurrenceKeys'>;

const db = getFirestore(app);
const transactionsCollection = collection(db, 'transactions');
const subscriptionsCollection = collection(db, 'subscriptions');

// One subscription can only add a few dozen missed dates in one visit.
// A longer gap means the start date is probably sitting on months already typed in by hand.
export const SUBSCRIPTION_POST_LIMIT = 24;

const mapType = (value: unknown): TransactionType => {
  if (value === 'expense' || value === 'lesson' || value === 'income') return value;
  return 'income';
};

const mapTransaction = (id: string, data: Record<string, unknown>): BusinessTransaction => ({
  id,
  type: mapType(data.type),
  amountCents: typeof data.amountCents === 'number' ? data.amountCents : 0,
  topic: typeof data.topic === 'string' ? data.topic : '',
  date: typeof data.date === 'string' ? data.date : '',
  note: typeof data.note === 'string' ? data.note : '',
  studentId: typeof data.studentId === 'string' ? data.studentId : '',
  subscriptionId: typeof data.subscriptionId === 'string' ? data.subscriptionId : '',
  occurrenceKey: typeof data.occurrenceKey === 'string' ? data.occurrenceKey : '',
});

const mapCadence = (value: unknown): Cadence =>
  value === 'week' || value === 'month' || value === 'year' ? value : 'month';

const clamp = (value: unknown, min: number, max: number, fallback: number): number => {
  if (typeof value !== 'number' || !Number.isInteger(value)) return fallback;
  return Math.min(max, Math.max(min, value));
};

const mapSubscription = (id: string, data: Record<string, unknown>): Subscription => ({
  id,
  type: data.type === 'income' ? 'income' : 'expense',
  topic: typeof data.topic === 'string' ? data.topic : '',
  amountCents: typeof data.amountCents === 'number' ? data.amountCents : 0,
  note: typeof data.note === 'string' ? data.note : '',
  cadence: mapCadence(data.cadence),
  weekday: clamp(data.weekday, 0, 6, 0),
  dayOfMonth: clamp(data.dayOfMonth, 1, 31, 1),
  month: clamp(data.month, 1, 12, 1),
  startDate: typeof data.startDate === 'string' ? data.startDate : '',
  active: data.active !== false,
  skippedOccurrenceKeys: Array.isArray(data.skippedOccurrenceKeys)
    ? data.skippedOccurrenceKeys.filter((item): item is string => typeof item === 'string')
    : [],
});

export const dollarsToCents = (value: string): number | null => {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, fraction = ''] = trimmed.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents <= 0) return null;
  return cents;
};

export const centsToAmountInput = (cents: number): string => {
  const dollars = Math.floor(Math.abs(cents) / 100);
  const remainder = String(Math.abs(cents) % 100).padStart(2, '0');
  return `${dollars}.${remainder}`;
};

export const formatCents = (cents: number): string => {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(cents);
  const dollars = Math.floor(absolute / 100);
  const remainder = String(absolute % 100).padStart(2, '0');
  return `${sign}$${dollars.toLocaleString('en-US')}.${remainder}`;
};

export const listTransactions = async (): Promise<BusinessTransaction[]> => {
  const snapshot = await getDocs(transactionsCollection);
  return snapshot.docs
    .map((entry) => mapTransaction(entry.id, entry.data()))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
};

export const addTransaction = async (
  transaction: Omit<BusinessTransaction, 'id'>
): Promise<string> => {
  const docRef = await addDoc(transactionsCollection, {
    ...transaction,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
};

export const deleteTransaction = async (
  entry: Pick<BusinessTransaction, 'id' | 'subscriptionId' | 'occurrenceKey'>
): Promise<void> => {
  // Remember a skipped date on the subscription first. Otherwise the next visit
  // would see the date is still due and write the entry again.
  if (entry.subscriptionId && entry.occurrenceKey) {
    const subscriptionRef = doc(db, 'subscriptions', entry.subscriptionId);
    const subscription = await getDoc(subscriptionRef);
    if (subscription.exists()) {
      await updateDoc(subscriptionRef, {
        skippedOccurrenceKeys: arrayUnion(entry.occurrenceKey),
      });
    }
  }
  await deleteDoc(doc(db, 'transactions', entry.id));
};

export const listSubscriptions = async (): Promise<Subscription[]> => {
  const snapshot = await getDocs(subscriptionsCollection);
  return snapshot.docs
    .map((entry) => mapSubscription(entry.id, entry.data()))
    .sort((a, b) => a.topic.localeCompare(b.topic, undefined, { sensitivity: 'base' }));
};

export const addSubscription = async (input: SubscriptionInput): Promise<string> => {
  const docRef = await addDoc(subscriptionsCollection, {
    ...input,
    active: true,
    skippedOccurrenceKeys: [],
    createdAt: serverTimestamp(),
  });
  return docRef.id;
};

export const updateSubscription = async (id: string, input: SubscriptionInput): Promise<void> => {
  await updateDoc(doc(db, 'subscriptions', id), { ...input });
};

export const setSubscriptionActive = async (
  subscription: Subscription,
  active: boolean,
  today: string
): Promise<void> => {
  const ref = doc(db, 'subscriptions', subscription.id);
  if (active) {
    // The paused gap stays empty. Dates before today are marked skipped so resuming
    // does not backfill the months the subscription was turned off.
    const missed = dueDates(subscription, previousDay(today)).filter(
      (date) => !subscription.skippedOccurrenceKeys.includes(date)
    );
    await updateDoc(
      ref,
      missed.length > 0 ? { active: true, skippedOccurrenceKeys: arrayUnion(...missed) } : { active: true }
    );
    return;
  }
  await updateDoc(ref, { active: false });
};

export const deleteSubscription = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, 'subscriptions', id));
};

export const postDueSubscriptions = async (
  subscriptions: Subscription[],
  transactions: BusinessTransaction[],
  today: string
): Promise<{ created: number; warnings: string[] }> => {
  const posted = new Set(
    transactions
      .filter((entry) => entry.subscriptionId && entry.occurrenceKey)
      .map((entry) => `${entry.subscriptionId}_${entry.occurrenceKey}`)
  );
  let created = 0;
  const warnings: string[] = [];

  for (const subscription of subscriptions) {
    if (!subscription.active) continue;
    const skipped = new Set(subscription.skippedOccurrenceKeys);
    const missing = dueDates(subscription, today).filter((date) => {
      const key = `${subscription.id}_${date}`;
      return !posted.has(key) && !skipped.has(date);
    });
    if (missing.length > SUBSCRIPTION_POST_LIMIT) {
      warnings.push(
        `${subscription.topic} was not added, because ${missing.length} dates are already due. Move its starting date closer to today if those months are already in the list.`
      );
      continue;
    }

    for (const date of missing) {
      const key = `${subscription.id}_${date}`;
      const ref = doc(db, 'transactions', key);
      const wrote = await runTransaction(db, async (tx) => {
        const existing = await tx.get(ref);
        if (existing.exists()) return false;
        tx.set(ref, {
          type: subscription.type,
          amountCents: subscription.amountCents,
          topic: subscription.topic,
          date,
          note: subscription.note,
          studentId: '',
          subscriptionId: subscription.id,
          occurrenceKey: date,
          createdAt: serverTimestamp(),
        });
        return true;
      });
      if (wrote) {
        posted.add(key);
        created += 1;
      }
    }
  }

  return { created, warnings };
};
