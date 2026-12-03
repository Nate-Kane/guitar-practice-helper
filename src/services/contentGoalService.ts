import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { goalPeriodKey, type GoalCadence } from '../admin/contentGoals';
import { app } from '../firebase';

export type ContentGoal = {
  id: string;
  label: string;
  cadence: GoalCadence;
  count: number;
  done: boolean[];
  periodKey: string;
  order: number;
};

const db = getFirestore(app);
const goalsCollection = collection(db, 'contentGoals');

const asString = (value: unknown): string => (typeof value === 'string' ? value : '');

const asCount = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isInteger(value)) return 1;
  return Math.min(12, Math.max(1, value));
};

const asDone = (value: unknown, count: number): boolean[] => {
  const stored = Array.isArray(value) ? value.map((item) => item === true) : [];
  return Array.from({ length: count }, (_, index) => stored[index] === true);
};

const mapGoal = (id: string, data: Record<string, unknown>): ContentGoal => {
  const count = asCount(data.count);
  return {
    id,
    label: asString(data.label),
    cadence: data.cadence === 'month' ? 'month' : 'week',
    count,
    done: asDone(data.done, count),
    periodKey: asString(data.periodKey),
    order: typeof data.order === 'number' ? data.order : 0,
  };
};

const readGoals = async (): Promise<ContentGoal[]> => {
  const snapshot = await getDocs(goalsCollection);
  return snapshot.docs.map((entry) => mapGoal(entry.id, entry.data()));
};

export const loadContentGoals = async (now = new Date()): Promise<ContentGoal[]> => {
  const goals = await readGoals();
  let changed = false;
  for (const goal of goals) {
    const periodKey = goalPeriodKey(goal.cadence, now);
    if (goal.periodKey === periodKey) continue;
    changed = true;
    await updateDoc(doc(db, 'contentGoals', goal.id), {
      periodKey,
      done: Array.from({ length: goal.count }, () => false),
    });
  }
  const current = changed ? await readGoals() : goals;
  return current.sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
};

export const addContentGoal = async (label: string, cadence: GoalCadence, count: number): Promise<void> => {
  const safeCount = Math.min(12, Math.max(1, Math.round(count)));
  await addDoc(goalsCollection, {
    label: label.trim(),
    cadence,
    count: safeCount,
    done: Array.from({ length: safeCount }, () => false),
    periodKey: goalPeriodKey(cadence, new Date()),
    order: Date.now(),
    createdAt: serverTimestamp(),
  });
};

export const setContentGoalDone = async (id: string, done: boolean[]): Promise<void> => {
  await updateDoc(doc(db, 'contentGoals', id), { done });
};

export const deleteContentGoal = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, 'contentGoals', id));
};
