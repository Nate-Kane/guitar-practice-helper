import { FC, FormEvent, useEffect, useRef, useState } from 'react';
import CurriculumEditor from '../../components/admin/CurriculumEditor';
import { ADMIN_PAGE, BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, ERROR_BANNER, INPUT_LIGHT, LABEL_LIGHT, TEXTAREA_LIGHT } from '../../admin/ui';
import {
  CurriculumSection,
  StudentDraft,
  StudentRecord,
  addStudent,
  compareStudentsByName,
  curriculumTopicIds,
  deleteStudent,
  emptyStudentDraft,
  getCurriculum,
  listStudents,
  saveCurriculum,
  updateStudent,
} from '../../services/studentService';

const draftFromStudent = (student: StudentRecord): StudentDraft => ({
  name: student.name,
  workedOn: student.workedOn,
  nextLesson: student.nextLesson,
  lessonsRemaining: student.lessonsRemaining,
  notes: student.notes,
});

const draftKey = (draft: StudentDraft): string =>
  JSON.stringify({
    name: draft.name.trim(),
    workedOn: draft.workedOn,
    nextLesson: draft.nextLesson,
    lessonsRemaining: Number(draft.lessonsRemaining),
    notes: draft.notes,
  });

type SaveStatus = 'idle' | 'saving' | 'saved';

const StudentsPage: FC = () => {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [curriculum, setCurriculum] = useState<CurriculumSection[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<StudentDraft>(emptyStudentDraft);
  const [newStudentName, setNewStudentName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSavingCurriculum, setIsSavingCurriculum] = useState(false);
  const [curriculumError, setCurriculumError] = useState('');

  const selected = students.find((student) => student.id === selectedId) ?? null;
  const draftRef = useRef(draft);
  const selectedIdRef = useRef(selectedId);
  const savedKeys = useRef<Record<string, string>>({});
  const saveGeneration = useRef(0);
  draftRef.current = draft;
  selectedIdRef.current = selectedId;

  const rememberSaved = (student: StudentRecord) => {
    savedKeys.current[student.id] = draftKey(draftFromStudent(student));
  };

  const persistDraft = async (studentId: string, next: StudentDraft) => {
    const name = next.name.trim();
    const lessonsRemaining = Number(next.lessonsRemaining);
    if (!name) {
      setError('A student needs a name.');
      return;
    }
    if (!Number.isInteger(lessonsRemaining) || lessonsRemaining < 0) {
      setError('Paid lessons left should be a whole number, 0 or more.');
      return;
    }

    const payload: StudentDraft = { ...next, name, lessonsRemaining };
    const key = draftKey(payload);
    if (savedKeys.current[studentId] === key) return;

    const generation = ++saveGeneration.current;
    setSaveStatus('saving');
    setError('');
    try {
      await updateStudent(studentId, payload);
      if (generation !== saveGeneration.current) return;
      savedKeys.current[studentId] = key;
      setStudents((current) =>
        current
          .map((student) => (student.id === studentId ? { ...student, ...payload } : student))
          .sort(compareStudentsByName)
      );
      setSaveStatus('saved');
    } catch (err) {
      console.error('Failed to save student:', err);
      if (generation !== saveGeneration.current) return;
      setSaveStatus('idle');
      setError('Could not save that student.');
    }
  };

  const persistRef = useRef(persistDraft);
  persistRef.current = persistDraft;

  const load = async (nextSelectedId?: string | null, quiet = false) => {
    if (!quiet) setIsLoading(true);
    setError('');
    try {
      const [studentRows, curriculumRows] = await Promise.all([listStudents(), getCurriculum()]);
      studentRows.forEach(rememberSaved);
      setStudents(studentRows);
      setCurriculum(curriculumRows);
      const id = nextSelectedId === undefined ? selectedId : nextSelectedId;
      const match = studentRows.find((student) => student.id === id) ?? studentRows[0] ?? null;
      setSelectedId(match?.id ?? null);
      setDraft(match ? draftFromStudent(match) : emptyStudentDraft());
    } catch (err) {
      console.error('Failed to load students:', err);
      setError('Could not load students.');
    } finally {
      if (!quiet) setIsLoading(false);
    }
  };

  useEffect(() => {
    load(null);
    // Initial load only. Later refreshes pass the selected student explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const studentId = selectedId;
    const next = draft;
    const handle = window.setTimeout(() => {
      void persistRef.current(studentId, next);
    }, 600);
    return () => window.clearTimeout(handle);
  }, [draft, selectedId]);

  useEffect(() => {
    const flush = () => {
      const studentId = selectedIdRef.current;
      if (!studentId) return;
      void persistRef.current(studentId, draftRef.current);
    };
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('beforeunload', flush);
      flush();
    };
  }, []);

  const selectStudent = (student: StudentRecord) => {
    if (selectedId && selectedId !== student.id) {
      void persistRef.current(selectedId, draftRef.current);
    }
    setSaveStatus('idle');
    setSelectedId(student.id);
    setDraft(draftFromStudent(student));
  };

  const handleAddStudent = async (event: FormEvent) => {
    event.preventDefault();
    const name = newStudentName.trim();
    if (!name) return;
    setError('');
    try {
      const id = await addStudent(name);
      setNewStudentName('');
      await load(id, true);
    } catch (err) {
      console.error('Failed to add student:', err);
      setError('Could not add that student.');
    }
  };

  const handleDeleteStudent = async () => {
    if (!selected) return;
    if (!window.confirm(`Delete ${selected.name}?`)) return;
    setError('');
    try {
      await deleteStudent(selected.id);
      await load(null, true);
    } catch (err) {
      console.error('Failed to delete student:', err);
      setError('Could not delete that student.');
    }
  };

  const handleToggleItem = async (itemId: string) => {
    if (!selected) return;
    const completed = selected.completedItemIds.includes(itemId)
      ? selected.completedItemIds.filter((id) => id !== itemId)
      : [...selected.completedItemIds, itemId];
    setStudents((current) =>
      current.map((student) =>
        student.id === selected.id ? { ...student, completedItemIds: completed } : student
      )
    );
    try {
      await updateStudent(selected.id, { completedItemIds: completed });
    } catch (err) {
      console.error('Failed to update checklist:', err);
      setError('Could not update the checklist.');
      await load(selected.id, true);
    }
  };

  const handleSaveCurriculum = async (next: CurriculumSection[]) => {
    const removedIds = curriculumTopicIds(curriculum).filter(
      (id) => !curriculumTopicIds(next).includes(id)
    );
    setIsSavingCurriculum(true);
    setCurriculumError('');
    try {
      await saveCurriculum(next);
      const affected = students.filter((student) =>
        student.completedItemIds.some((id) => removedIds.includes(id))
      );
      await Promise.all(
        affected.map((student) =>
          updateStudent(student.id, {
            completedItemIds: student.completedItemIds.filter((id) => !removedIds.includes(id)),
          })
        )
      );
      setCurriculum(next);
      if (removedIds.length > 0) {
        setStudents((current) =>
          current.map((student) => ({
            ...student,
            completedItemIds: student.completedItemIds.filter((id) => !removedIds.includes(id)),
          }))
        );
      }
      setIsEditorOpen(false);
    } catch (err) {
      console.error('Failed to save curriculum:', err);
      setCurriculumError('Could not save the curriculum.');
    } finally {
      setIsSavingCurriculum(false);
    }
  };

  return (
    <main className={ADMIN_PAGE}>
      <div>
        <h1 className="text-2xl font-bold text-amber-900">Students</h1>
        <p className="text-amber-800/80 text-sm mt-1">
          Lesson notes, paid lessons left, and the curriculum checklist for each student.
        </p>
      </div>

      {error && <p className={ERROR_BANNER}>{error}</p>}

      {isLoading ? (
        <p className="text-center text-amber-900 py-8">Loading students...</p>
      ) : students.length === 0 ? (
        <p className="text-center text-amber-900 py-8">No students yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4">
          <ul className="space-y-2">
            {students.map((student) => {
              const active = student.id === selectedId;
              return (
                <li key={student.id}>
                  <button
                    type="button"
                    onClick={() => selectStudent(student)}
                    className={`w-full text-left rounded-lg px-3 py-2 text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-amber-900 text-stone-50'
                        : 'bg-white border border-amber-900/15 text-amber-900 hover:bg-amber-100'
                    }`}
                  >
                    {student.name || 'Unnamed student'}
                  </button>
                </li>
              );
            })}
          </ul>

          {selected && (
            <form
              onSubmit={(event) => event.preventDefault()}
              className="rounded-lg bg-white border border-amber-900/15 shadow p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-amber-800/70">
                  {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved' : 'Changes save automatically'}
                </p>
              </div>
              <div>
                <label htmlFor="student-name" className={LABEL_LIGHT}>Name</label>
                <input
                  id="student-name"
                  value={draft.name}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  className={INPUT_LIGHT}
                  required
                />
              </div>
              <div>
                <label htmlFor="lessons-remaining" className={LABEL_LIGHT}>Paid lessons left</label>
                <input
                  id="lessons-remaining"
                  type="number"
                  min={0}
                  step={1}
                  value={draft.lessonsRemaining}
                  onChange={(event) =>
                    setDraft({ ...draft, lessonsRemaining: Number(event.target.value) })
                  }
                  className={INPUT_LIGHT}
                />
              </div>
              <div>
                <label htmlFor="worked-on" className={LABEL_LIGHT}>What we worked on</label>
                <textarea
                  id="worked-on"
                  value={draft.workedOn}
                  onChange={(event) => setDraft({ ...draft, workedOn: event.target.value })}
                  className={TEXTAREA_LIGHT}
                />
              </div>
              <div>
                <label htmlFor="next-lesson" className={LABEL_LIGHT}>Next lesson</label>
                <textarea
                  id="next-lesson"
                  value={draft.nextLesson}
                  onChange={(event) => setDraft({ ...draft, nextLesson: event.target.value })}
                  className={TEXTAREA_LIGHT}
                />
              </div>
              <div>
                <label htmlFor="student-notes" className={LABEL_LIGHT}>Notes</label>
                <textarea
                  id="student-notes"
                  value={draft.notes}
                  onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
                  className={TEXTAREA_LIGHT}
                />
              </div>
              <fieldset className="space-y-4">
                <legend className={LABEL_LIGHT}>Curriculum</legend>
                {curriculum.length === 0 ? (
                  <p className="text-sm text-amber-800/70">
                    No topics yet. Use Edit curriculum at the bottom of the page.
                  </p>
                ) : (
                  curriculum.map((section) => (
                    <div key={section.id} className="space-y-2">
                      <p className="text-sm font-semibold text-amber-900">{section.title}</p>
                      {section.topics.map((topic) => (
                        <label key={topic.id} className="flex items-start gap-2 text-sm text-amber-900 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selected.completedItemIds.includes(topic.id)}
                            onChange={() => handleToggleItem(topic.id)}
                            className="mt-0.5 h-4 w-4 accent-amber-800"
                          />
                          <span>{topic.label}</span>
                        </label>
                      ))}
                    </div>
                  ))
                )}
              </fieldset>
              <div className="pt-2">
                <button type="button" className={BTN_DANGER} onClick={handleDeleteStudent}>
                  Delete student
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {!isLoading && (
        <div className="space-y-4 border-t border-amber-900/15 pt-8">
          <form onSubmit={handleAddStudent} className="rounded-lg bg-white border border-amber-900/15 shadow p-5 space-y-3">
            <h2 className="text-lg font-bold text-amber-900">Add a student</h2>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={newStudentName}
                onChange={(event) => setNewStudentName(event.target.value)}
                placeholder="Student name"
                className={INPUT_LIGHT}
                aria-label="Student name"
              />
              <button type="submit" className={BTN_PRIMARY}>
                Add student
              </button>
            </div>
          </form>

          <section className="rounded-lg bg-white border border-amber-900/15 shadow p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-amber-900">Curriculum</h2>
              <p className="text-sm text-amber-800/80 mt-1">
                {curriculum.length === 0
                  ? 'No sections yet.'
                  : curriculum
                      .map((section) => `${section.title} (${section.topics.length})`)
                      .join(' · ')}
              </p>
            </div>
            <button type="button" className={BTN_SECONDARY} onClick={() => setIsEditorOpen(true)}>
              Edit curriculum
            </button>
          </section>
        </div>
      )}

      {isEditorOpen && (
        <CurriculumEditor
          sections={curriculum}
          isSaving={isSavingCurriculum}
          error={curriculumError}
          onClose={() => {
            if (!isSavingCurriculum) {
              setCurriculumError('');
              setIsEditorOpen(false);
            }
          }}
          onSave={handleSaveCurriculum}
        />
      )}
    </main>
  );
};

export default StudentsPage;
