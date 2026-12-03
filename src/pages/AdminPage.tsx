import { FC, useState, useEffect } from 'react';
import { getPractices, addPractice, deletePractice, updatePractice } from '../services/practiceService';
import { Practice } from '../types/practice';
import { slugify, normalizeSlugInput } from '../utils/slug';
import {
  ADMIN_PAGE,
  BTN_DANGER,
  BTN_GHOST_ON_DARK,
  BTN_PRIMARY,
  BTN_SECONDARY,
  ERROR_BANNER,
  INPUT_DARK,
  INPUT_LIGHT,
  LABEL_DARK,
  TEXTAREA_DARK,
} from '../admin/ui';

const emptyPractice = (): Omit<Practice, 'id'> => ({
  title: '',
  slug: '',
  description: '',
  customDirections: '',
  practiceTips: [],
  hidden: false,
});

const AdminPage: FC = () => {
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [practices, setPractices] = useState<Practice[]>([]);
  const [isAddingPractice, setIsAddingPractice] = useState<boolean>(false);
  const [newPractice, setNewPractice] = useState<Omit<Practice, 'id'>>(emptyPractice());
  const [editingPracticeId, setEditingPracticeId] = useState<string | null>(null);
  const [editedPractice, setEditedPractice] = useState<Omit<Practice, 'id'>>(emptyPractice());
  const [newTip, setNewTip] = useState<string>('');
  const [editingTip, setEditingTip] = useState<string>('');

  useEffect(() => {
    fetchPractices();
  }, []);

  const fetchPractices = async () => {
    setIsLoading(true);
    try {
      const practicesData = await getPractices();
      setPractices(practicesData);
    } catch (err) {
      console.error('Error fetching practices:', err);
      setError('Failed to load practices');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddPractice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const slug = slugify(newPractice.slug || newPractice.title);
      if (!slug) {
        setError('Please add a URL slug (or a title we can turn into one)');
        setIsLoading(false);
        return;
      }
      await addPractice({ ...newPractice, slug });
      setNewPractice(emptyPractice());
      setIsAddingPractice(false);
      await fetchPractices();
    } catch (err) {
      console.error('Error adding practice:', err);
      setError(err instanceof Error ? err.message : 'Failed to add practice');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditPractice = (practice: Practice) => {
    if (!practice.id) return;
    if (editingPracticeId === practice.id) {
      setEditingPracticeId(null);
      return;
    }
    setEditingPracticeId(practice.id);
    setEditedPractice({
      title: practice.title,
      slug: practice.slug || '',
      description: practice.description,
      customDirections: practice.customDirections || '',
      practiceTips: Array.isArray(practice.practiceTips) ? practice.practiceTips : [],
      hidden: !!practice.hidden,
    });
  };

  const handleUpdatePractice = async (e: React.FormEvent, practiceId: string) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const slug = slugify(editedPractice.slug || editedPractice.title);
      if (!slug) {
        setError('Please add a URL slug (or a title we can turn into one)');
        setIsLoading(false);
        return;
      }
      await updatePractice(practiceId, { ...editedPractice, slug });
      setEditingPracticeId(null);
      await fetchPractices();
    } catch (err) {
      console.error('Error updating practice:', err);
      setError(err instanceof Error ? err.message : 'Failed to update practice');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePractice = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this practice?')) return;
    setIsLoading(true);
    try {
      await deletePractice(id);
      await fetchPractices();
    } catch (err) {
      console.error('Error deleting practice:', err);
      setError('Failed to delete practice');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddTip = () => {
    if (!newTip.trim()) return;
    setNewPractice((prev) => ({
      ...prev,
      practiceTips: [...(prev.practiceTips || []), newTip.trim()],
    }));
    setNewTip('');
  };

  const handleRemoveTip = (index: number) => {
    setNewPractice((prev) => ({
      ...prev,
      practiceTips: prev.practiceTips?.filter((_, i) => i !== index) || [],
    }));
  };

  const handleRemoveEditTip = (index: number) => {
    setEditedPractice((prev) => ({
      ...prev,
      practiceTips: prev.practiceTips?.filter((_, i) => i !== index) || [],
    }));
  };

  const handleAddEditTip = () => {
    if (!editingTip.trim()) return;
    setEditedPractice((prev) => ({
      ...prev,
      practiceTips: [...(prev.practiceTips || []), editingTip.trim()],
    }));
    setEditingTip('');
  };

  const renderTipsEditor = (
    tips: string[] | undefined,
    tipInput: string,
    setTipInput: (v: string) => void,
    onAdd: () => void,
    onRemove: (index: number) => void,
    variant: 'light' | 'dark'
  ) => (
    <div className="space-y-3">
      {tips?.map((tip, index) => (
        <div
          key={index}
          className={`flex items-start justify-between gap-3 rounded-lg px-3 py-2 ${
            variant === 'dark' ? 'bg-stone-50/10' : 'bg-amber-50'
          }`}
        >
          <span className={`text-sm flex-1 ${variant === 'dark' ? 'text-stone-50' : 'text-amber-900'}`}>
            {tip}
          </span>
          <button type="button" className={BTN_DANGER} onClick={() => onRemove(index)}>
            Remove
          </button>
        </div>
      ))}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={tipInput}
          onChange={(e) => setTipInput(e.target.value)}
          placeholder="Add a practice tip"
          className={variant === 'dark' ? INPUT_DARK : INPUT_LIGHT}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), onAdd())}
        />
        <button type="button" className={variant === 'dark' ? BTN_GHOST_ON_DARK : BTN_SECONDARY} onClick={onAdd}>
          Add Tip
        </button>
      </div>
    </div>
  );

  return (
    <main className={ADMIN_PAGE}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-amber-900">Practices</h1>
            <p className="text-amber-800/80 text-sm mt-1">
              Add and edit practices shown on the home page
            </p>
          </div>
          <button
            type="button"
            className={BTN_PRIMARY}
            onClick={() => setIsAddingPractice(!isAddingPractice)}
          >
            {isAddingPractice ? 'Cancel' : 'Add New Practice'}
          </button>
        </div>

        <div className="rounded-lg bg-amber-900 text-stone-50 p-6 text-sm leading-relaxed">
          <p className="font-semibold mb-2">Title must match a practice component in code:</p>
          <p className="text-stone-50/90">
            Sound Exploration, Fretboard Freedom, Fretboard Map, Memorize Notes
          </p>
        </div>

        {error && <p className={ERROR_BANNER}>{error}</p>}

        {isAddingPractice && (
          <div className="rounded-lg shadow overflow-hidden bg-gradient-to-br from-zinc-900 to-zinc-800 p-6 md:p-8">
            <h3 className="text-xl font-bold text-stone-50 mb-6">Add New Practice</h3>
            <form onSubmit={handleAddPractice} className="space-y-5">
              <div>
                <label htmlFor="title" className={LABEL_DARK}>
                  Title
                </label>
                <input
                  type="text"
                  id="title"
                  value={newPractice.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    const prevAuto = slugify(newPractice.title);
                    const shouldSyncSlug =
                      !newPractice.slug || newPractice.slug === prevAuto;
                    setNewPractice({
                      ...newPractice,
                      title,
                      ...(shouldSyncSlug ? { slug: slugify(title) } : {}),
                    });
                  }}
                  className={INPUT_DARK}
                  required
                />
              </div>
              <div>
                <label htmlFor="slug" className={LABEL_DARK}>
                  URL slug
                </label>
                <input
                  type="text"
                  id="slug"
                  value={newPractice.slug || ''}
                  onChange={(e) =>
                    setNewPractice({ ...newPractice, slug: normalizeSlugInput(e.target.value) })
                  }
                  className={INPUT_DARK}
                  placeholder="e.g. strumming"
                  required
                />
                <p className="text-stone-400 text-xs mt-1.5">
                  Page URL: /practice/{newPractice.slug || 'your-slug'}
                </p>
              </div>
              <div>
                <label htmlFor="description" className={LABEL_DARK}>
                  Description
                </label>
                <textarea
                  id="description"
                  value={newPractice.description}
                  onChange={(e) => setNewPractice({ ...newPractice, description: e.target.value })}
                  className={TEXTAREA_DARK}
                  required
                />
              </div>
              <div>
                <label htmlFor="customDirections" className={LABEL_DARK}>
                  Custom Directions
                </label>
                <textarea
                  id="customDirections"
                  value={newPractice.customDirections || ''}
                  onChange={(e) =>
                    setNewPractice({ ...newPractice, customDirections: e.target.value })
                  }
                  className={TEXTAREA_DARK}
                  placeholder="Shown in the amber directions block on the practice page"
                />
              </div>
              <div>
                <span className={LABEL_DARK}>Practice Tips</span>
                {renderTipsEditor(
                  newPractice.practiceTips,
                  newTip,
                  setNewTip,
                  handleAddTip,
                  handleRemoveTip,
                  'dark'
                )}
              </div>
              <div className="flex justify-end pt-2">
                <button type="submit" className={BTN_PRIMARY} disabled={isLoading}>
                  {isLoading ? 'Adding...' : 'Add Practice'}
                </button>
              </div>
            </form>
          </div>
        )}

        {isLoading && !isAddingPractice ? (
          <div className="text-center py-12 text-amber-900">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-900 mx-auto mb-4" />
            Loading practices...
          </div>
        ) : practices.length === 0 ? (
          <p className="text-center text-amber-900 py-12">No practices yet. Add your first one above.</p>
        ) : (
          <ul className="space-y-4">
            {practices.map((practice) => (
              <li
                key={practice.id}
                className="rounded-lg shadow overflow-hidden bg-gradient-to-br from-zinc-900 to-zinc-800"
              >
                {editingPracticeId !== practice.id ? (
                  <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold text-stone-50">{practice.title}</h3>
                      {practice.hidden && (
                        <p className="text-stone-400 text-sm mt-1">Hidden</p>
                      )}
                      {practice.slug ? (
                        <p className="text-amber-200/80 text-xs mt-2 font-mono">
                          /practice/{practice.slug}
                        </p>
                      ) : (
                        <p className="text-stone-500 text-xs mt-2">No URL slug set yet</p>
                      )}
                      {practice.id && (
                        <p className="text-stone-500 text-xs mt-1 font-mono">ID: {practice.id}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button type="button" className={BTN_GHOST_ON_DARK} onClick={() => handleEditPractice(practice)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className={BTN_DANGER}
                        onClick={() => practice.id && handleDeletePractice(practice.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 md:p-8 border-t border-stone-50/10">
                    <h4 className="text-lg font-bold text-stone-50 mb-6">Edit Practice</h4>
                    <form
                      onSubmit={(e) => {
                        if (practice.id) handleUpdatePractice(e, practice.id);
                      }}
                      className="space-y-5"
                    >
                      <div>
                        <label htmlFor={`title-${practice.id}`} className={LABEL_DARK}>
                          Title
                        </label>
                        <input
                          type="text"
                          id={`title-${practice.id}`}
                          value={editedPractice.title}
                          onChange={(e) =>
                            setEditedPractice({ ...editedPractice, title: e.target.value })
                          }
                          className={INPUT_DARK}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`slug-${practice.id}`} className={LABEL_DARK}>
                          URL slug
                        </label>
                        <input
                          type="text"
                          id={`slug-${practice.id}`}
                          value={editedPractice.slug || ''}
                          onChange={(e) =>
                            setEditedPractice({
                              ...editedPractice,
                              slug: normalizeSlugInput(e.target.value),
                            })
                          }
                          className={INPUT_DARK}
                          placeholder="e.g. strumming"
                          required
                        />
                        <p className="text-stone-400 text-xs mt-1.5">
                          Page URL: /practice/{editedPractice.slug || 'your-slug'}
                        </p>
                      </div>
                      <div>
                        <label htmlFor={`description-${practice.id}`} className={LABEL_DARK}>
                          Description
                        </label>
                        <textarea
                          id={`description-${practice.id}`}
                          value={editedPractice.description}
                          onChange={(e) =>
                            setEditedPractice({ ...editedPractice, description: e.target.value })
                          }
                          className={TEXTAREA_DARK}
                          required
                        />
                      </div>
                      <label className="flex items-center gap-2 text-sm text-stone-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!editedPractice.hidden}
                          onChange={(e) =>
                            setEditedPractice({ ...editedPractice, hidden: e.target.checked })
                          }
                          className="h-4 w-4 accent-amber-700"
                        />
                        Hide from the practices page
                      </label>
                      <div>
                        <label htmlFor={`customDirections-${practice.id}`} className={LABEL_DARK}>
                          Custom Directions
                        </label>
                        <textarea
                          id={`customDirections-${practice.id}`}
                          value={editedPractice.customDirections || ''}
                          onChange={(e) =>
                            setEditedPractice({
                              ...editedPractice,
                              customDirections: e.target.value,
                            })
                          }
                          className={TEXTAREA_DARK}
                        />
                      </div>
                      <div>
                        <span className={LABEL_DARK}>Practice Tips</span>
                        {renderTipsEditor(
                          editedPractice.practiceTips,
                          editingTip,
                          setEditingTip,
                          handleAddEditTip,
                          handleRemoveEditTip,
                          'dark'
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 justify-end pt-2">
                        <button
                          type="button"
                          className={BTN_GHOST_ON_DARK}
                          onClick={() => setEditingPracticeId(null)}
                        >
                          Cancel
                        </button>
                        <button type="submit" className={BTN_PRIMARY} disabled={isLoading}>
                          {isLoading ? 'Saving...' : 'Save Changes'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
    </main>
  );
};

export default AdminPage;
