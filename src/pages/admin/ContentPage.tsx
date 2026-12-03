import { FC, FormEvent, useEffect, useId, useState } from 'react';
import ContentGoalsSection from '../../components/admin/ContentGoalsSection';
import { formatContentStatus } from '../../admin/contentIdeas';
import { ADMIN_PAGE, BTN_PRIMARY, BTN_SECONDARY, ERROR_BANNER, INPUT_LIGHT, LABEL_LIGHT, TEXTAREA_LIGHT } from '../../admin/ui';
import {
  CONTENT_TAGS,
  ContentIdea,
  ContentIdeaInput,
  ContentPlatform,
  ContentTag,
  addContentIdea,
  compareContentIdeas,
  deleteContentIdea,
  loadContentIdeas,
  setContentCompleted,
  setContentReusable,
  updateContentIdea,
} from '../../services/contentService';

type Bullet = { id: string; text: string };

type IdeaForm = {
  title: string;
  platform: ContentPlatform | null;
  tags: ContentTag[];
  layout: Bullet[];
  mainPoints: Bullet[];
  notes: string;
  reusable: boolean;
};

const newBullet = (text = ''): Bullet => ({ id: crypto.randomUUID(), text });

const bulletsFrom = (points: string[]): Bullet[] =>
  (points.length > 0 ? points : ['']).map((text) => newBullet(text));

const emptyForm = (): IdeaForm => ({
  title: '',
  platform: null,
  tags: [],
  layout: [newBullet()],
  mainPoints: [newBullet()],
  notes: '',
  reusable: false,
});

const formFromIdea = (idea: ContentIdea): IdeaForm => ({
  title: idea.title,
  platform: idea.platform,
  tags: idea.tags,
  layout: bulletsFrom(idea.layout),
  mainPoints: bulletsFrom(idea.mainPoints),
  notes: idea.notes,
  reusable: idea.reusable,
});

const toInput = (form: IdeaForm): ContentIdeaInput | null => {
  if (!form.platform) return null;
  return {
    title: form.title,
    platform: form.platform,
    tags: form.tags,
    layout: form.layout.map((point) => point.text),
    mainPoints: form.mainPoints.map((point) => point.text),
    notes: form.notes,
    reusable: form.reusable,
  };
};

const toggleTag = (tags: ContentTag[], tag: ContentTag): ContentTag[] =>
  CONTENT_TAGS.map((option) => option.id).filter((id) => (id === tag ? !tags.includes(id) : tags.includes(id)));

const moveBullet = (points: Bullet[], index: number, direction: -1 | 1): Bullet[] => {
  const target = index + direction;
  if (target < 0 || target >= points.length) return points;
  const next = [...points];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
};

const ContentPage: FC = () => {
  const [ideas, setIdeas] = useState<ContentIdea[]>([]);
  const [draft, setDraft] = useState(emptyForm);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState(emptyForm);
  const [error, setError] = useState('');
  const [addError, setAddError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [tagFilter, setTagFilter] = useState<ContentTag | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      setIdeas(await loadContentIdeas());
    } catch (err) {
      console.error('Failed to load content ideas:', err);
      setError('Could not load content ideas.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setDraft(emptyForm());
    setAddError('');
    setIsAdding(true);
  };

  const closeAdd = () => {
    if (isSaving) return;
    setIsAdding(false);
    setAddError('');
  };

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.title.trim()) {
      setAddError('Add a title for this idea.');
      return;
    }
    const input = toInput(draft);
    if (!input) {
      setAddError('Choose IG or YT.');
      return;
    }
    setIsSaving(true);
    setAddError('');
    try {
      await addContentIdea(input);
      setIsAdding(false);
      setIdeas(await loadContentIdeas());
    } catch (err) {
      console.error('Failed to add content idea:', err);
      setAddError('Could not save that idea.');
    } finally {
      setIsSaving(false);
    }
  };

  const startEdit = (idea: ContentIdea) => {
    setEditingId(idea.id);
    setEditDraft(formFromIdea(idea));
    setError('');
  };

  const handleEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingId) return;
    if (!editDraft.title.trim()) {
      setError('An idea needs a title.');
      return;
    }
    const input = toInput(editDraft);
    if (!input) {
      setError('Choose IG or YT.');
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      await updateContentIdea(editingId, input);
      setEditingId(null);
      setIdeas(await loadContentIdeas());
    } catch (err) {
      console.error('Failed to update content idea:', err);
      setError('Could not save those changes.');
    } finally {
      setIsSaving(false);
    }
  };

  const markDone = async (idea: ContentIdea, done: boolean) => {
    const completedAt = done ? new Date().toISOString() : '';
    setIdeas((current) =>
      current
        .map((item) => (item.id === idea.id ? { ...item, completedAt } : item))
        .sort(compareContentIdeas)
    );
    setError('');
    try {
      await setContentCompleted(idea.id, done);
    } catch (err) {
      console.error('Failed to update content idea:', err);
      setError('Could not update that idea.');
      setIdeas(await loadContentIdeas());
    }
  };

  const markReusable = async (idea: ContentIdea, reusable: boolean) => {
    setIdeas((current) => current.map((item) => (item.id === idea.id ? { ...item, reusable } : item)));
    setError('');
    try {
      await setContentReusable(idea.id, reusable);
    } catch (err) {
      console.error('Failed to update content idea:', err);
      setError('Could not update that idea.');
      setIdeas(await loadContentIdeas());
    }
  };

  const handleDelete = async (idea: ContentIdea) => {
    if (!window.confirm(`Delete "${idea.title}"?`)) return;
    setError('');
    try {
      await deleteContentIdea(idea.id);
      if (editingId === idea.id) setEditingId(null);
      setIdeas((current) => current.filter((item) => item.id !== idea.id));
    } catch (err) {
      console.error('Failed to delete content idea:', err);
      setError('Could not delete that idea.');
    }
  };

  const visibleIdeas = tagFilter ? ideas.filter((idea) => idea.tags.includes(tagFilter)) : ideas;
  const openIdeas = visibleIdeas.filter((idea) => !idea.completedAt);
  const doneIdeas = visibleIdeas.filter((idea) => idea.completedAt);
  const activeTag = CONTENT_TAGS.find((tag) => tag.id === tagFilter);

  return (
    <main className={ADMIN_PAGE}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-amber-900">Content</h1>
          <p className="text-amber-800/80 text-sm mt-1">
            Ideas and scripts. Checking one off starts its timer. The next time you open this page, a one-time
            idea that has been done for 7 days is removed, and a reusable idea is unchecked again after 45 days.
          </p>
        </div>
        <button type="button" className={BTN_PRIMARY} onClick={openAdd}>
          New idea
        </button>
      </div>

      <ContentGoalsSection />

      {error && <p className={ERROR_BANNER}>{error}</p>}

      {!isLoading && ideas.length > 0 && <TagFilter value={tagFilter} onChange={setTagFilter} />}

      {isLoading ? (
        <p className="text-center text-amber-900 py-8">Loading ideas...</p>
      ) : ideas.length === 0 ? (
        <p className="text-center text-amber-900 py-8">No content ideas yet.</p>
      ) : openIdeas.length === 0 && doneIdeas.length === 0 ? (
        <p className="text-center text-amber-900 py-8">No ideas tagged {activeTag?.label}.</p>
      ) : (
        <div className="space-y-8">
          {openIdeas.length > 0 && (
            <ul className="space-y-3">
              {openIdeas.map((idea) => (
                <IdeaCard
                  key={idea.id}
                  idea={idea}
                  isEditing={editingId === idea.id}
                  editDraft={editDraft}
                  isSaving={isSaving}
                  onEditDraft={setEditDraft}
                  onStartEdit={() => startEdit(idea)}
                  onCancelEdit={() => setEditingId(null)}
                  onSave={handleEdit}
                  onDone={(done) => markDone(idea, done)}
                  onReusable={(reusable) => markReusable(idea, reusable)}
                  onDelete={() => handleDelete(idea)}
                />
              ))}
            </ul>
          )}
          {doneIdeas.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-amber-900">Done</h2>
              <ul className="space-y-3">
                {doneIdeas.map((idea) => (
                  <IdeaCard
                    key={idea.id}
                    idea={idea}
                    isEditing={editingId === idea.id}
                    editDraft={editDraft}
                    isSaving={isSaving}
                    onEditDraft={setEditDraft}
                    onStartEdit={() => startEdit(idea)}
                    onCancelEdit={() => setEditingId(null)}
                    onSave={handleEdit}
                    onDone={(done) => markDone(idea, done)}
                    onReusable={(reusable) => markReusable(idea, reusable)}
                    onDelete={() => handleDelete(idea)}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {isAdding && (
        <ContentIdeaDialog
          draft={draft}
          error={addError}
          isSaving={isSaving}
          onChange={setDraft}
          onClose={closeAdd}
          onSubmit={handleAdd}
        />
      )}
    </main>
  );
};

const ContentIdeaDialog: FC<{
  draft: IdeaForm;
  error: string;
  isSaving: boolean;
  onChange: (next: IdeaForm) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
}> = ({ draft, error, isSaving, onChange, onClose, onSubmit }) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSaving, onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/50 px-4 py-8 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-content-title"
        className="mx-auto max-w-[720px] rounded-lg bg-stone-50 shadow-xl border border-amber-900/15"
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-amber-900/15">
          <h2 id="add-content-title" className="text-xl font-bold text-amber-900">
            New idea
          </h2>
          <button type="button" className={BTN_SECONDARY} onClick={onClose} disabled={isSaving}>
            Cancel
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="px-5 py-4 space-y-4 max-h-[65vh] overflow-y-auto">
            {error && <p className={ERROR_BANNER}>{error}</p>}
            <div>
              <label htmlFor="content-title" className={LABEL_LIGHT}>Title</label>
              <input
                id="content-title"
                placeholder="How to practice string bends"
                value={draft.title}
                onChange={(event) => onChange({ ...draft, title: event.target.value })}
                className={INPUT_LIGHT}
                autoFocus
              required
            />
          </div>
          <PlatformPicker
            value={draft.platform}
            onChange={(platform) => onChange({ ...draft, platform })}
          />
          <TagPicker tags={draft.tags} onChange={(tags) => onChange({ ...draft, tags })} />
          <IdeaFields idPrefix="content" value={draft} onChange={(next) => onChange({ ...draft, ...next })} />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-5 py-4 border-t border-amber-900/15">
            <ReusableToggle
              checked={draft.reusable}
              onChange={(reusable) => onChange({ ...draft, reusable })}
            />
            <button type="submit" className={BTN_PRIMARY} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Add idea'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const IdeaFields: FC<{
  idPrefix: string;
  value: Pick<IdeaForm, 'layout' | 'mainPoints' | 'notes'>;
  onChange: (next: Pick<IdeaForm, 'layout' | 'mainPoints' | 'notes'>) => void;
}> = ({ idPrefix, value, onChange }) => (
  <>
    <BulletListEditor
      label="Layout"
      addLabel="Add layout point"
      placeholder="Hook, demo, recap"
      points={value.layout}
      onChange={(layout) => onChange({ ...value, layout })}
    />
    <BulletListEditor
      label="Main points"
      addLabel="Add main point"
      placeholder="A beat you want to hit"
      points={value.mainPoints}
      onChange={(mainPoints) => onChange({ ...value, mainPoints })}
    />
    <div>
      <label htmlFor={`${idPrefix}-notes`} className={LABEL_LIGHT}>Extra notes</label>
      <textarea
        id={`${idPrefix}-notes`}
        placeholder="Links, B-roll, things to remember"
        value={value.notes}
        onChange={(event) => onChange({ ...value, notes: event.target.value })}
        className={TEXTAREA_LIGHT}
      />
    </div>
  </>
);

const BulletListEditor: FC<{
  label: string;
  addLabel: string;
  placeholder: string;
  points: Bullet[];
  onChange: (points: Bullet[]) => void;
}> = ({ label, addLabel, placeholder, points, onChange }) => (
  <div className="space-y-2">
    <p className={LABEL_LIGHT}>{label}</p>
    <ul className="space-y-2">
      {points.map((point, index) => (
        <li key={point.id} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            value={point.text}
            onChange={(event) =>
              onChange(points.map((item) => (item.id === point.id ? { ...item, text: event.target.value } : item)))
            }
            aria-label={`${label} point ${index + 1}`}
            placeholder={placeholder}
            className={INPUT_LIGHT}
          />
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              className={`${BTN_SECONDARY} h-8 px-3`}
              onClick={() => onChange(moveBullet(points, index, -1))}
              disabled={index === 0}
            >
              Up
            </button>
            <button
              type="button"
              className={`${BTN_SECONDARY} h-8 px-3`}
              onClick={() => onChange(moveBullet(points, index, 1))}
              disabled={index === points.length - 1}
            >
              Down
            </button>
            <button
              type="button"
              aria-label={`Delete ${label.toLowerCase()} point ${index + 1}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-400 hover:bg-red-50 hover:text-red-500 cursor-pointer"
              onClick={() => onChange(points.filter((item) => item.id !== point.id))}
            >
              <TrashIcon />
            </button>
          </div>
        </li>
      ))}
    </ul>
    <button type="button" className={BTN_SECONDARY} onClick={() => onChange([...points, newBullet()])}>
      {addLabel}
    </button>
  </div>
);

const PLATFORMS: { id: ContentPlatform; label: string; name: string }[] = [
  { id: 'ig', label: 'IG', name: 'Instagram' },
  { id: 'yt', label: 'YT', name: 'YouTube' },
];

const TagFilter: FC<{ value: ContentTag | null; onChange: (tag: ContentTag | null) => void }> = ({
  value,
  onChange,
}) => (
  <div className="flex flex-wrap gap-2" role="group" aria-label="Filter ideas">
    <button
      type="button"
      aria-pressed={value === null}
      className={value === null ? BTN_PRIMARY : BTN_SECONDARY}
      onClick={() => onChange(null)}
    >
      All
    </button>
    {CONTENT_TAGS.map((tag) => (
      <button
        key={tag.id}
        type="button"
        aria-pressed={value === tag.id}
        className={value === tag.id ? BTN_PRIMARY : BTN_SECONDARY}
        onClick={() => onChange(value === tag.id ? null : tag.id)}
      >
        {tag.label}
      </button>
    ))}
  </div>
);

const TagPicker: FC<{ tags: ContentTag[]; onChange: (tags: ContentTag[]) => void }> = ({ tags, onChange }) => (
  <div>
    <p className={LABEL_LIGHT}>Tags</p>
    <div className="flex flex-wrap gap-2">
      {CONTENT_TAGS.map((tag) => {
        const selected = tags.includes(tag.id);
        return (
          <button
            key={tag.id}
            type="button"
            aria-pressed={selected}
            className={selected ? BTN_PRIMARY : BTN_SECONDARY}
            onClick={() => onChange(toggleTag(tags, tag.id))}
          >
            {tag.label}
          </button>
        );
      })}
    </div>
  </div>
);

const PlatformPicker: FC<{ value: ContentPlatform | null; onChange: (platform: ContentPlatform) => void }> = ({
  value,
  onChange,
}) => (
  <div>
    <p className={LABEL_LIGHT}>Platform</p>
    <div className="flex flex-wrap gap-2">
      {PLATFORMS.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          aria-label={option.name}
          className={`${value === option.id ? BTN_PRIMARY : BTN_SECONDARY} gap-2`}
          onClick={() => onChange(option.id)}
        >
          <PlatformLogo platform={option.id} />
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

const PlatformLogo: FC<{ platform: ContentPlatform }> = ({ platform }) => {
  const gradientId = useId().replace(/:/g, '');
  if (platform === 'yt') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
        <rect x="1" y="5" width="22" height="14" rx="4" fill="#FF0033" />
        <path d="M10 8.8v6.4l6-3.2-6-3.2z" fill="#fff" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#f9ce34" />
          <stop offset="0.5" stopColor="#ee2a7b" />
          <stop offset="1" stopColor="#6228d7" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="6" fill={`url(#${gradientId})`} />
      <circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" strokeWidth="1.7" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="#fff" />
    </svg>
  );
};

const ReusableToggle: FC<{ checked: boolean; onChange: (checked: boolean) => void }> = ({
  checked,
  onChange,
}) => (
  <label className="inline-flex items-center gap-2 text-sm font-medium text-amber-900 cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      className="h-4 w-4 accent-amber-900"
    />
    Reusable
  </label>
);

const IdeaCard: FC<{
  idea: ContentIdea;
  isEditing: boolean;
  editDraft: IdeaForm;
  isSaving: boolean;
  onEditDraft: (next: IdeaForm) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSave: (event: FormEvent) => void;
  onDone: (done: boolean) => void;
  onReusable: (reusable: boolean) => void;
  onDelete: () => void;
}> = ({
  idea,
  isEditing,
  editDraft,
  isSaving,
  onEditDraft,
  onStartEdit,
  onCancelEdit,
  onSave,
  onDone,
  onReusable,
  onDelete,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const done = Boolean(idea.completedAt);
  const open = isOpen || isEditing;
  return (
    <li className={`rounded-lg border border-amber-900/15 shadow px-4 ${open ? 'py-4 space-y-3' : 'py-3'} ${done ? 'bg-stone-100' : 'bg-white'}`}>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
        aria-expanded={open}
        onClick={() => {
          if (!isEditing) setIsOpen((current) => !current);
        }}
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-lg font-bold text-amber-900">
          {idea.platform && (
            <span title={idea.platform === 'ig' ? 'Instagram' : 'YouTube'}>
              <PlatformLogo platform={idea.platform} />
              <span className="sr-only">{idea.platform === 'ig' ? 'Instagram' : 'YouTube'}</span>
            </span>
          )}
          <span className={done ? 'line-through decoration-amber-900/40' : ''}>{idea.title}</span>
          {idea.tags.map((tagId) => {
            const tag = CONTENT_TAGS.find((option) => option.id === tagId);
            if (!tag) return null;
            return (
              <span
                key={tag.id}
                className="rounded-full border border-amber-900/20 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800"
              >
                {tag.label}
              </span>
            );
          })}
        </span>
        <ChevronIcon open={open} />
      </button>

      {open && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-amber-900 cursor-pointer">
              <input
                type="checkbox"
                checked={done}
                onChange={(event) => onDone(event.target.checked)}
                className="h-4 w-4 accent-amber-900"
              />
              Done
            </label>
            {!isEditing && <ReusableToggle checked={idea.reusable} onChange={onReusable} />}
            {done && <p className="text-sm text-amber-800/70">{formatContentStatus(idea)}</p>}
          </div>
          <div className="flex items-center gap-2">
            {!isEditing && (
              <button type="button" className={`${BTN_SECONDARY} h-8 px-3`} onClick={onStartEdit}>
                Edit
              </button>
            )}
            <button
              type="button"
              aria-label={`Delete ${idea.title}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-red-400 hover:bg-red-50 hover:text-red-500 cursor-pointer"
              onClick={onDelete}
            >
              <TrashIcon />
            </button>
          </div>
        </div>
      )}

      {open && isEditing ? (
        <form onSubmit={onSave} className="space-y-4">
          <div>
            <label htmlFor={`edit-title-${idea.id}`} className={LABEL_LIGHT}>Title</label>
            <input
              id={`edit-title-${idea.id}`}
              value={editDraft.title}
              onChange={(event) => onEditDraft({ ...editDraft, title: event.target.value })}
              className={INPUT_LIGHT}
              required
            />
          </div>
          <PlatformPicker
            value={editDraft.platform}
            onChange={(platform) => onEditDraft({ ...editDraft, platform })}
          />
          <TagPicker tags={editDraft.tags} onChange={(tags) => onEditDraft({ ...editDraft, tags })} />
          <IdeaFields
            idPrefix={`edit-${idea.id}`}
            value={editDraft}
            onChange={(next) => onEditDraft({ ...editDraft, ...next })}
          />
          <ReusableToggle
            checked={editDraft.reusable}
            onChange={(reusable) => onEditDraft({ ...editDraft, reusable })}
          />
          <div className="flex justify-end gap-2">
            <button type="button" className={BTN_SECONDARY} onClick={onCancelEdit}>
              Cancel
            </button>
            <button type="submit" className={BTN_PRIMARY} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      ) : (
        open && <IdeaBody idea={idea} />
      )}
    </li>
  );
};

const IdeaBody: FC<{ idea: ContentIdea }> = ({ idea }) => {
  const sections = [
    { label: 'Layout', points: idea.layout },
    { label: 'Main points', points: idea.mainPoints },
  ].filter((section) => section.points.length > 0);
  const hasNotes = idea.notes.trim().length > 0;
  if (sections.length === 0 && !hasNotes) return null;
  return (
    <div className="space-y-3">
      {sections.map((section) => (
        <div key={section.label}>
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800/70">{section.label}</p>
          <ul className="list-disc pl-5 mt-1 space-y-1">
            {section.points.map((point, index) => (
              <li key={`${section.label}-${index}`} className="text-sm text-amber-900">
                {point}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {hasNotes && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800/70">Extra notes</p>
          <p className="text-sm text-amber-900 whitespace-pre-wrap mt-1">{idea.notes}</p>
        </div>
      )}
    </div>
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
    className={`h-4 w-4 shrink-0 text-amber-900 transition-transform ${open ? 'rotate-90' : ''}`}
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

export default ContentPage;
