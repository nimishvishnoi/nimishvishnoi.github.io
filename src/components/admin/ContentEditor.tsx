import { PortfolioDataExport } from './PortfolioDataExport';
import { PortfolioDataImport } from './PortfolioDataImport';
/**
 * ContentEditor — full CRUD admin panel for all portfolio content.
 * Reads from and writes to Firestore.
 */
import { useState, useEffect, useRef } from 'react';
import { getAuth } from 'firebase/auth';
import { useAppState } from '../../hooks/useAppState';
import { invalidateContentCache } from '../../hooks/useContent';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { getDb, getFirebaseApp } from '../../services/firebase.firestore';
import { logContentChange } from '../../services/auditLog';

// ─── Types ────────────────────────────────────────────────────────────────────

type ContentSection =
  | 'about'
  | 'summary'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'education'
  | 'achievements'
  | 'contact';

interface FirestoreDoc {
  id: string;
  [key: string]: unknown;
}

interface FieldConfig {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'array' | 'number';
  separator?: 'comma' | 'newline';
}

const SECTIONS: { key: ContentSection; label: string; icon: string }[] = [
  { key: 'about', label: 'About', icon: '👤' },
  { key: 'summary', label: 'Résumé Summary', icon: '📄' },
  { key: 'contact', label: 'Contact', icon: '📬' },
  { key: 'skills', label: 'Skills', icon: '⚡' },
  { key: 'projects', label: 'Projects', icon: '🗂️' },
  { key: 'experience', label: 'Experience', icon: '💼' },
  { key: 'education', label: 'Education', icon: '🎓' },
  { key: 'achievements', label: 'Achievements', icon: '🏆' },
];

// Singleton sections stored under /portfolio/<key>
const SINGLETON_SECTIONS: ContentSection[] = ['about', 'summary', 'contact'];

// ─── Field configs per section ────────────────────────────────────────────────

const FIELD_CONFIGS: Record<ContentSection, FieldConfig[]> = {
  about: [
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'description', label: 'Short Description', type: 'textarea' },
    {
      key: 'fullDescription',
      label: 'Full Description (one paragraph per line)',
      type: 'array',
      separator: 'newline',
    },
  ],
  summary: [
    { key: 'name', label: 'Name', type: 'text' },
    { key: 'title', label: 'Professional Title', type: 'text' },
    { key: 'bio', label: 'Résumé Bio', type: 'textarea' },
  ],
  contact: [
    { key: 'email', label: 'Email', type: 'text' },
    { key: 'phone', label: 'Phone', type: 'text' },
    { key: 'location', label: 'Location', type: 'text' },
  ],
  skills: [
    { key: 'name', label: 'Skill Name', type: 'text' },
    { key: 'category', label: 'Category (frontend/backend/database/tools)', type: 'text' },
    { key: 'proficiency', label: 'Proficiency (expert/advanced/intermediate)', type: 'text' },
  ],
  projects: [
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'year', label: 'Year', type: 'number' },
    { key: 'category', label: 'Category (app/web/card)', type: 'text' },
    { key: 'description', label: 'Description', type: 'textarea' },
    {
      key: 'technologies',
      label: 'Technologies (comma-separated)',
      type: 'array',
      separator: 'comma',
    },
    { key: 'url', label: 'URL (optional)', type: 'text' },
  ],
  experience: [
    { key: 'title', label: 'Job Title', type: 'text' },
    { key: 'company', label: 'Company', type: 'text' },
    { key: 'location', label: 'Location', type: 'text' },
    { key: 'startDate', label: 'Start Date (YYYY-MM-DD)', type: 'text' },
    { key: 'endDate', label: 'End Date (YYYY-MM-DD or leave blank for current)', type: 'text' },
    {
      key: 'description',
      label: 'Responsibilities (one per line)',
      type: 'array',
      separator: 'newline',
    },
    {
      key: 'technologies',
      label: 'Technologies (comma-separated)',
      type: 'array',
      separator: 'comma',
    },
  ],
  education: [
    { key: 'degree', label: 'Degree', type: 'text' },
    { key: 'institution', label: 'Institution', type: 'text' },
    { key: 'location', label: 'Location', type: 'text' },
    { key: 'field', label: 'Field of Study', type: 'text' },
    { key: 'periodLabel', label: 'Period (e.g. 2014 - 2018)', type: 'text' },
    { key: 'startDate', label: 'Start Date (YYYY-MM-DD)', type: 'text' },
    { key: 'endDate', label: 'End Date (YYYY-MM-DD)', type: 'text' },
  ],
  achievements: [
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'organization', label: 'Organization', type: 'text' },
    { key: 'year', label: 'Year', type: 'text' },
    { key: 'description', label: 'Description', type: 'textarea' },
  ],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function fieldToString(value: unknown, separator: 'comma' | 'newline' = 'newline'): string {
  if (Array.isArray(value)) return value.join(separator === 'comma' ? ', ' : '\n');
  if (value === null || value === undefined) return '';
  return String(value);
}

export function stringToField(
  value: string,
  type: FieldConfig['type'],
  separator: 'comma' | 'newline' = 'newline'
): unknown {
  if (type === 'array') {
    const splitter = separator === 'comma' ? /[,\n]/ : /\n/;
    return value
      .split(splitter)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (type === 'number') return value === '' ? 0 : Number(value);
  return value;
}

function getCurrentAdminInfo(): { uid: string; email: string } {
  try {
    const user = getAuth(getFirebaseApp()).currentUser;
    return { uid: user?.uid ?? 'unknown', email: user?.email ?? 'unknown' };
  } catch {
    return { uid: 'unknown', email: 'unknown' };
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ContentEditor() {
  const { state, dispatch } = useAppState();
  const [activeSection, setActiveSection] = useState<ContentSection>('about');
  const [docs, setDocs] = useState<FirestoreDoc[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [loadError, setLoadError] = useState('');
  const loadRequestRef = useRef(0);
  const [editingDoc, setEditingDoc] = useState<FirestoreDoc | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  useEffect(() => {
    void loadSection(activeSection);
    return () => {
      loadRequestRef.current += 1;
    };
  }, [activeSection]);

  if (!state.isAdmin) {
    return (
      <div className="py-8 text-center text-red-600" role="alert">
        Access denied. Admin privileges required.
      </div>
    );
  }

  async function loadSection(section: ContentSection) {
    const requestId = ++loadRequestRef.current;
    setEditingDoc(null);
    setFormValues({});
    setLoadError('');
    setIsLoadingDocs(true);
    try {
      const db = getDb();
      if (SINGLETON_SECTIONS.includes(section)) {
        const snap = await getDoc(doc(db, 'portfolio', section));
        if (requestId === loadRequestRef.current) {
          setDocs(snap.exists() ? [{ id: section, ...snap.data() }] : []);
        }
      } else {
        const snap = await getDocs(collection(db, section));
        const loaded = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
        if (requestId === loadRequestRef.current) setDocs(loaded);
      }
    } catch (err) {
      if (requestId === loadRequestRef.current) {
        setDocs([]);
        setLoadError(
          'Could not load this section. Check your connection and admin access, then retry.'
        );
        if (import.meta.env.DEV) console.error('Failed to load section:', err);
      }
    } finally {
      if (requestId === loadRequestRef.current) setIsLoadingDocs(false);
    }
  }

  function startEdit(docData: FirestoreDoc) {
    setEditingDoc(docData);
    const fields = FIELD_CONFIGS[activeSection];
    const values: Record<string, string> = {};
    for (const field of fields) {
      values[field.key] = fieldToString(docData[field.key], field.separator);
    }
    setFormValues(values);
  }

  function startNew() {
    setEditingDoc({ id: '' });
    const fields = FIELD_CONFIGS[activeSection];
    const values: Record<string, string> = {};
    for (const field of fields) values[field.key] = '';
    setFormValues(values);
  }

  async function handleSave() {
    if (!editingDoc) return;
    setIsSaving(true);
    try {
      const db = getDb();
      const fields = FIELD_CONFIGS[activeSection];
      const data: Record<string, unknown> = { updatedAt: serverTimestamp() };

      for (const field of fields) {
        const raw = formValues[field.key] ?? '';
        if (field.key === 'endDate' && raw.trim() === '') {
          data[field.key] = null;
        } else {
          data[field.key] = stringToField(raw, field.type, field.separator);
        }
      }

      const admin = getCurrentAdminInfo();
      let savedId = editingDoc.id;
      let action: 'content_created' | 'content_updated' = 'content_updated';

      if (SINGLETON_SECTIONS.includes(activeSection)) {
        savedId = `portfolio/${activeSection}`;
        await setDoc(doc(db, 'portfolio', activeSection), data, { merge: true });
      } else if (editingDoc.id) {
        data.id = editingDoc.id;
        savedId = `${activeSection}/${editingDoc.id}`;
        await setDoc(doc(db, activeSection, editingDoc.id), data, { merge: true });
      } else {
        action = 'content_created';
        const newRef = doc(collection(db, activeSection));
        data.id = newRef.id;
        await setDoc(newRef, data);
        savedId = `${activeSection}/${newRef.id}`;
      }

      void logContentChange(admin.uid, admin.email, action, savedId);
      invalidateContentCache();

      dispatch({ type: 'SET_SUCCESS_MESSAGE', payload: 'Saved successfully!' });
      setEditingDoc(null);
      setFormValues({});
      await loadSection(activeSection);
    } catch (err) {
      console.error('Save error:', err);
      dispatch({
        type: 'SET_ERROR',
        payload: {
          message: 'Failed to save. Please try again.',
          type: 'error',
          timestamp: Date.now(),
        },
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this item? This cannot be undone.')) return;
    setIsDeleting(id);
    try {
      await deleteDoc(doc(getDb(), activeSection, id));
      const admin = getCurrentAdminInfo();
      void logContentChange(admin.uid, admin.email, 'content_deleted', `${activeSection}/${id}`);
      invalidateContentCache();
      dispatch({ type: 'SET_SUCCESS_MESSAGE', payload: 'Deleted successfully.' });
      await loadSection(activeSection);
    } catch (err) {
      console.error('Delete error:', err);
      dispatch({
        type: 'SET_ERROR',
        payload: { message: 'Failed to delete.', type: 'error', timestamp: Date.now() },
      });
    } finally {
      setIsDeleting(null);
    }
  }

  const isSingleton = SINGLETON_SECTIONS.includes(activeSection);
  const fields = FIELD_CONFIGS[activeSection];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Content Manager</h1>

      <PortfolioDataExport />
      <PortfolioDataImport />

      {/* Section tabs */}
      <div className="flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <button
            type="button"
            key={s.key}
            onClick={() => setActiveSection(s.key)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              activeSection === s.key
                ? 'bg-teal-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-slate-700 dark:text-gray-300 dark:hover:bg-slate-600'
            }`}
          >
            {s.icon} {s.label}
          </button>
        ))}
      </div>

      {/* Edit form */}
      {editingDoc ? (
        <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold capitalize text-gray-900 dark:text-white">
              {editingDoc.id ? `Edit ${activeSection}` : `New ${activeSection}`}
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingDoc(null);
                setFormValues({});
              }}
              aria-label="Close"
              className="text-xl leading-none text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              ✕
            </button>
          </div>

          {fields.map((field) => (
            <div key={field.key}>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                {field.label}
              </label>
              {field.type === 'textarea' ||
              (field.type === 'array' && field.separator !== 'comma') ? (
                <textarea
                  rows={field.type === 'array' ? 4 : 3}
                  value={formValues[field.key] ?? ''}
                  onChange={(e) => setFormValues((p) => ({ ...p, [field.key]: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                />
              ) : (
                <input
                  type={field.type === 'number' ? 'number' : 'text'}
                  value={formValues[field.key] ?? ''}
                  onChange={(e) => setFormValues((p) => ({ ...p, [field.key]: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                />
              )}
            </div>
          ))}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm text-white transition-colors hover:bg-teal-700 disabled:opacity-50"
            >
              {isSaving ? 'Saving…' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingDoc(null);
                setFormValues({});
              }}
              className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-800 transition-colors hover:bg-gray-300 dark:bg-slate-600 dark:text-white dark:hover:bg-slate-500"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-gray-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold capitalize text-gray-900 dark:text-white">
              {SECTIONS.find((s) => s.key === activeSection)?.icon}{' '}
              {SECTIONS.find((s) => s.key === activeSection)?.label}
            </h2>
            {!isSingleton && (
              <button
                type="button"
                onClick={startNew}
                className="rounded-lg bg-teal-600 px-3 py-1.5 text-sm text-white transition-colors hover:bg-teal-700"
              >
                + Add New
              </button>
            )}
          </div>

          {loadError && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void loadSection(activeSection)}
                className="font-medium underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          )}

          {isLoadingDocs ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded bg-gray-100 dark:bg-slate-700" />
              ))}
            </div>
          ) : loadError ? null : docs.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              No data yet.{' '}
              {!isSingleton && (
                <button type="button" onClick={startNew} className="text-teal-600 underline">
                  Add the first item
                </button>
              )}
            </p>
          ) : (
            <div className="space-y-2">
              {docs.map((d) => {
                const label =
                  (d.title as string) ||
                  (d.name as string) ||
                  (d.degree as string) ||
                  (d.email as string) ||
                  d.id;
                return (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-lg bg-gray-50 p-3 dark:bg-slate-700"
                  >
                    <span className="mr-4 flex-1 truncate text-sm text-gray-800 dark:text-gray-200">
                      {label as string}
                    </span>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(d)}
                        className="text-sm font-medium text-teal-600 hover:text-teal-700"
                      >
                        Edit
                      </button>
                      {!isSingleton && (
                        <button
                          type="button"
                          onClick={() => handleDelete(d.id)}
                          disabled={isDeleting === d.id}
                          className="text-sm font-medium text-red-500 hover:text-red-600 disabled:opacity-50"
                        >
                          {isDeleting === d.id ? '…' : 'Delete'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
