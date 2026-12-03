import { FC, useEffect, useState } from 'react';
import { BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, INPUT_LIGHT } from '../../admin/ui';
import { CurriculumSection } from '../../services/studentService';

type CurriculumEditorProps = {
  sections: CurriculumSection[];
  isSaving: boolean;
  error: string;
  onClose: () => void;
  onSave: (sections: CurriculumSection[]) => void;
};

const newId = (): string => crypto.randomUUID();

const moveItem = <T,>(items: T[], index: number, direction: -1 | 1): T[] => {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
};

const CurriculumEditor: FC<CurriculumEditorProps> = ({
  sections,
  isSaving,
  error,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<CurriculumSection[]>(() => structuredClone(sections));
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSaving, onClose]);

  const updateSection = (sectionId: string, update: (section: CurriculumSection) => CurriculumSection) => {
    setDraft((current) => current.map((section) => (section.id === sectionId ? update(section) : section)));
  };

  const moveTopic = (sectionIndex: number, topicIndex: number, direction: -1 | 1) => {
    setDraft((current) => {
      const next = structuredClone(current);
      const section = next[sectionIndex];
      const target = topicIndex + direction;
      if (target >= 0 && target < section.topics.length) {
        section.topics = moveItem(section.topics, topicIndex, direction);
        return next;
      }
      const neighborIndex = sectionIndex + direction;
      const neighbor = next[neighborIndex];
      if (!neighbor) return current;
      const [topic] = section.topics.splice(topicIndex, 1);
      if (direction === -1) neighbor.topics.push(topic);
      else neighbor.topics.unshift(topic);
      return next;
    });
  };

  const handleSave = () => {
    const cleaned = draft
      .map((section) => ({
        ...section,
        title: section.title.trim(),
        topics: section.topics.map((topic) => ({ ...topic, label: topic.label.trim() })),
      }))
      .filter((section) => section.title || section.topics.length > 0);

    if (cleaned.some((section) => !section.title)) {
      setLocalError('Every section needs a name.');
      return;
    }
    if (cleaned.some((section) => section.topics.some((topic) => !topic.label))) {
      setLocalError('Every topic needs a name.');
      return;
    }
    setLocalError('');
    onSave(cleaned);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/50 px-4 py-8 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="curriculum-editor-title"
        className="mx-auto max-w-[720px] rounded-lg bg-stone-50 shadow-xl border border-amber-900/15"
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-amber-900/15">
          <div>
            <h2 id="curriculum-editor-title" className="text-xl font-bold text-amber-900">
              Edit curriculum
            </h2>
            <p className="text-sm text-amber-800/80 mt-1">
              Sections group the topics. Up and down changes their order.
            </p>
          </div>
          <button type="button" className={BTN_SECONDARY} onClick={onClose} disabled={isSaving}>
            Cancel
          </button>
        </div>

        <div className="px-5 py-4 space-y-4 max-h-[65vh] overflow-y-auto">
          {(localError || error) && (
            <p className="rounded-lg bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-sm font-medium">
              {localError || error}
            </p>
          )}

          {draft.length === 0 && (
            <p className="text-sm text-amber-800/70">No sections yet. Add one to start the list.</p>
          )}

          {draft.map((section, sectionIndex) => (
            <section key={section.id} className="rounded-lg bg-white border border-amber-900/15 p-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  value={section.title}
                  onChange={(event) =>
                    updateSection(section.id, (current) => ({ ...current, title: event.target.value }))
                  }
                  aria-label={`Section ${sectionIndex + 1} name`}
                  placeholder="Section name"
                  className={INPUT_LIGHT}
                />
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    className={BTN_SECONDARY}
                    onClick={() => setDraft((current) => moveItem(current, sectionIndex, -1))}
                    disabled={sectionIndex === 0}
                  >
                    Up
                  </button>
                  <button
                    type="button"
                    className={BTN_SECONDARY}
                    onClick={() => setDraft((current) => moveItem(current, sectionIndex, 1))}
                    disabled={sectionIndex === draft.length - 1}
                  >
                    Down
                  </button>
                  <button
                    type="button"
                    className={BTN_DANGER}
                    onClick={() => setDraft((current) => current.filter((item) => item.id !== section.id))}
                  >
                    Remove
                  </button>
                </div>
              </div>

              <ul className="space-y-2">
                {section.topics.map((topic, topicIndex) => (
                  <li key={topic.id} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      value={topic.label}
                      onChange={(event) =>
                        updateSection(section.id, (current) => ({
                          ...current,
                          topics: current.topics.map((item) =>
                            item.id === topic.id ? { ...item, label: event.target.value } : item
                          ),
                        }))
                      }
                      aria-label={`${section.title || 'Section'} topic ${topicIndex + 1}`}
                      placeholder="Topic"
                      className={INPUT_LIGHT}
                    />
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        className={BTN_SECONDARY}
                        onClick={() => moveTopic(sectionIndex, topicIndex, -1)}
                        disabled={sectionIndex === 0 && topicIndex === 0}
                      >
                        Up
                      </button>
                      <button
                        type="button"
                        className={BTN_SECONDARY}
                        onClick={() => moveTopic(sectionIndex, topicIndex, 1)}
                        disabled={
                          sectionIndex === draft.length - 1 && topicIndex === section.topics.length - 1
                        }
                      >
                        Down
                      </button>
                      <button
                        type="button"
                        className={BTN_DANGER}
                        onClick={() =>
                          updateSection(section.id, (current) => ({
                            ...current,
                            topics: current.topics.filter((item) => item.id !== topic.id),
                          }))
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                className={BTN_SECONDARY}
                onClick={() =>
                  updateSection(section.id, (current) => ({
                    ...current,
                    topics: [...current.topics, { id: newId(), label: '' }],
                  }))
                }
              >
                Add topic
              </button>
            </section>
          ))}

          <button
            type="button"
            className={BTN_SECONDARY}
            onClick={() =>
              setDraft((current) => [...current, { id: newId(), title: '', topics: [] }])
            }
          >
            Add section
          </button>
        </div>

        <div className="flex justify-end gap-2 px-5 py-4 border-t border-amber-900/15">
          <button type="button" className={BTN_SECONDARY} onClick={onClose} disabled={isSaving}>
            Cancel
          </button>
          <button type="button" className={BTN_PRIMARY} onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save curriculum'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CurriculumEditor;
