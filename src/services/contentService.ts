import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { contentFollowUp } from '../admin/contentIdeas';
import { app } from '../firebase';

export type ContentPlatform = 'ig' | 'yt';

export const CONTENT_TAGS = [
  { id: 'carousel', label: 'Carousels' },
  { id: 'instruction', label: 'Instruction' },
  { id: 'playing', label: 'Playing' },
  { id: 'youtube', label: 'YouTube' },
] as const;

export type ContentTag = (typeof CONTENT_TAGS)[number]['id'];

const TAG_IDS: ContentTag[] = CONTENT_TAGS.map((tag) => tag.id);

export type ContentIdea = {
  id: string;
  title: string;
  platform: ContentPlatform | null;
  tags: ContentTag[];
  layout: string[];
  mainPoints: string[];
  notes: string;
  reusable: boolean;
  completedAt: string;
  createdAtMs: number;
};

export type ContentIdeaInput = Pick<
  ContentIdea,
  'title' | 'platform' | 'tags' | 'layout' | 'mainPoints' | 'notes' | 'reusable'
>;

const db = getFirestore(app);
const contentCollection = collection(db, 'contentIdeas');

const asString = (value: unknown): string => (typeof value === 'string' ? value : '');

const cleanBullets = (points: string[]): string[] =>
  points.map((point) => point.trim()).filter(Boolean);

const asBullets = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  if (typeof value === 'string' && value.trim()) {
    return value.split('\n').map((line) => line.trim()).filter(Boolean);
  }
  return [];
};

const toMillis = (value: unknown): number => {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
};

const mapPlatform = (value: unknown): ContentPlatform | null =>
  value === 'ig' || value === 'yt' ? value : null;

const mapTags = (value: unknown): ContentTag[] => {
  if (!Array.isArray(value)) return [];
  return TAG_IDS.filter((id) => value.includes(id));
};

const mapIdea = (id: string, data: Record<string, unknown>): ContentIdea => ({
  id,
  title: asString(data.title),
  platform: mapPlatform(data.platform),
  tags: mapTags(data.tags),
  layout: asBullets(data.layout),
  mainPoints: asBullets(data.mainPoints),
  notes: asString(data.notes),
  reusable: data.reusable === true,
  completedAt: asString(data.completedAt),
  createdAtMs: toMillis(data.createdAt),
});

export const compareContentIdeas = (a: ContentIdea, b: ContentIdea): number => {
  const aDone = a.completedAt ? 1 : 0;
  const bDone = b.completedAt ? 1 : 0;
  if (aDone !== bDone) return aDone - bDone;
  return b.createdAtMs - a.createdAtMs || a.title.localeCompare(b.title);
};

const readIdeas = async (): Promise<ContentIdea[]> => {
  const snapshot = await getDocs(contentCollection);
  return snapshot.docs.map((entry) => mapIdea(entry.id, entry.data()));
};

export const loadContentIdeas = async (): Promise<ContentIdea[]> => {
  const ideas = await readIdeas();
  const now = Date.now();
  let changed = false;
  for (const idea of ideas) {
    const action = contentFollowUp(idea, now);
    if (action === 'keep') continue;
    changed = true;
    if (action === 'delete') {
      await deleteDoc(doc(db, 'contentIdeas', idea.id));
      continue;
    }
    await updateDoc(doc(db, 'contentIdeas', idea.id), { completedAt: '' });
  }
  const current = changed ? await readIdeas() : ideas;
  return current.sort(compareContentIdeas);
};

export const addContentIdea = async (input: ContentIdeaInput): Promise<string> => {
  const docRef = await addDoc(contentCollection, {
    title: input.title.trim(),
    platform: input.platform,
    tags: mapTags(input.tags),
    layout: cleanBullets(input.layout),
    mainPoints: cleanBullets(input.mainPoints),
    notes: input.notes,
    reusable: input.reusable,
    completedAt: '',
    createdAt: serverTimestamp(),
  });
  return docRef.id;
};

export const updateContentIdea = async (id: string, input: ContentIdeaInput): Promise<void> => {
  await updateDoc(doc(db, 'contentIdeas', id), {
    title: input.title.trim(),
    platform: input.platform,
    tags: mapTags(input.tags),
    layout: cleanBullets(input.layout),
    mainPoints: cleanBullets(input.mainPoints),
    notes: input.notes,
    reusable: input.reusable,
  });
};

export const setContentCompleted = async (id: string, done: boolean): Promise<void> => {
  await updateDoc(doc(db, 'contentIdeas', id), {
    completedAt: done ? new Date().toISOString() : '',
  });
};

export const setContentReusable = async (id: string, reusable: boolean): Promise<void> => {
  await updateDoc(doc(db, 'contentIdeas', id), { reusable });
};

export const deleteContentIdea = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, 'contentIdeas', id));
};
