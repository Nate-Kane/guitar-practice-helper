import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { app } from '../firebase';

export type CurriculumTopic = {
  id: string;
  label: string;
};

export type CurriculumSection = {
  id: string;
  title: string;
  topics: CurriculumTopic[];
};

export type StudentRecord = {
  id: string;
  name: string;
  order: number;
  workedOn: string;
  nextLesson: string;
  lessonsRemaining: number;
  notes: string;
  completedItemIds: string[];
  lessonAmountCents: number | null;
};

export type StudentDraft = Omit<StudentRecord, 'id' | 'completedItemIds' | 'order' | 'lessonAmountCents'>;

const db = getFirestore(app);
const studentsCollection = collection(db, 'students');
const curriculumOutlineRef = doc(db, 'curriculum', 'outline');

const asString = (value: unknown): string => (typeof value === 'string' ? value : '');

const mapStudent = (id: string, data: Record<string, unknown>): StudentRecord => ({
  id,
  name: asString(data.name),
  order: typeof data.order === 'number' ? data.order : Number.MAX_SAFE_INTEGER,
  workedOn: asString(data.workedOn),
  nextLesson: asString(data.nextLesson),
  lessonsRemaining: typeof data.lessonsRemaining === 'number' ? data.lessonsRemaining : 0,
  notes: asString(data.notes),
  completedItemIds: Array.isArray(data.completedItemIds)
    ? data.completedItemIds.filter((item): item is string => typeof item === 'string')
    : [],
  lessonAmountCents: typeof data.lessonAmountCents === 'number' ? data.lessonAmountCents : null,
});

export const emptyStudentDraft = (): StudentDraft => ({
  name: '',
  workedOn: '',
  nextLesson: '',
  lessonsRemaining: 0,
  notes: '',
});

export const compareStudentsByName = (a: { name: string }, b: { name: string }): number =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

export const listStudents = async (): Promise<StudentRecord[]> => {
  const snapshot = await getDocs(studentsCollection);
  return snapshot.docs.map((entry) => mapStudent(entry.id, entry.data())).sort(compareStudentsByName);
};

export const addStudent = async (name: string): Promise<string> => {
  const docRef = await addDoc(studentsCollection, {
    ...emptyStudentDraft(),
    name: name.trim(),
    order: Date.now(),
    completedItemIds: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const updateStudent = async (
  id: string,
  student: Partial<Omit<StudentRecord, 'id'>>
): Promise<void> => {
  await updateDoc(doc(db, 'students', id), {
    ...student,
    updatedAt: serverTimestamp(),
  });
};

export const deleteStudent = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, 'students', id));
};

const parseTopics = (value: unknown): CurriculumTopic[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((topic) => {
    if (!topic || typeof topic !== 'object') return [];
    const record = topic as Record<string, unknown>;
    const id = asString(record.id);
    if (!id) return [];
    return [{ id, label: asString(record.label) }];
  });
};

const parseSections = (value: unknown): CurriculumSection[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((section) => {
    if (!section || typeof section !== 'object') return [];
    const record = section as Record<string, unknown>;
    const id = asString(record.id);
    if (!id) return [];
    return [{ id, title: asString(record.title), topics: parseTopics(record.topics) }];
  });
};

export const curriculumTopicIds = (sections: CurriculumSection[]): string[] =>
  sections.flatMap((section) => section.topics.map((topic) => topic.id));

export const getCurriculum = async (): Promise<CurriculumSection[]> => {
  const snapshot = await getDoc(curriculumOutlineRef);
  if (!snapshot.exists()) return [];
  return parseSections(snapshot.data().sections);
};

export const saveCurriculum = async (sections: CurriculumSection[]): Promise<void> => {
  await setDoc(curriculumOutlineRef, {
    sections,
    updatedAt: serverTimestamp(),
  });
};
