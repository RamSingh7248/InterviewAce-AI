import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  NotebookPen,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Button from '../ui/Button';

const NOTE_CATEGORIES = ['All', 'General', 'DSA', 'SQL', 'System Design', 'Core CS', 'Aptitude', 'Interview'];
const FORM_CATEGORIES = NOTE_CATEGORIES.filter((c) => c !== 'All');

const formatDate = (val) =>
  val ? new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

export default function NotesPanel({ onCountsChange }) {
  const { showToast } = useToast();
  const [notes, setNotes] = useState([]);
  const [dsaNotes, setDsaNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [category, setCategory] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [formCategory, setFormCategory] = useState('General');
  const [tagsText, setTagsText] = useState('');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {};
      if (category !== 'All') params.category = category;
      if (debouncedSearch) params.search = debouncedSearch;
      const res = await api.get('/my-space/notes', { params });
      setNotes(res.data?.data?.notes || []);
      setDsaNotes(res.data?.data?.dsaNotes || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load notes.');
    } finally {
      setLoading(false);
    }
  }, [category, debouncedSearch]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setFormCategory('General');
    setTagsText('');
    setPinned(false);
    setShowForm(false);
  };

  const openEdit = (note) => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setFormCategory(note.category || 'General');
    setTagsText((note.tags || []).join(', '));
    setPinned(Boolean(note.pinned));
    setShowForm(true);
    setConfirmDeleteId(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      showToast('Please enter both a note title and content.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        category: formCategory,
        tags: tagsText,
        pinned
      };
      if (editingId) {
        await api.patch(`/my-space/notes/${editingId}`, payload);
        showToast('Note updated.', 'success');
      } else {
        await api.post('/my-space/notes', payload);
        showToast('Note created.', 'success');
      }
      resetForm();
      await loadNotes();
      onCountsChange?.();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save note.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (note) => {
    try {
      await api.patch(`/my-space/notes/${note.id}`, { pinned: !note.pinned });
      showToast(note.pinned ? 'Note unpinned.' : 'Note pinned to top.', 'success');
      await loadNotes();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update pin state.', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/my-space/notes/${id}`);
      setConfirmDeleteId(null);
      if (editingId === id) resetForm();
      showToast('Note deleted.', 'success');
      await loadNotes();
      onCountsChange?.();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not delete note.', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="ms-toolbar">
        <div className="ms-search-wrap">
          <Search size={15} aria-hidden="true" />
          <input
            id="ms-notes-search"
            name="notesSearch"
            className="ms-input"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search personal notes and DSA notes..."
            aria-label="Search notes"
          />
        </div>
        <select
          id="ms-notes-category-filter"
          name="notesCategoryFilter"
          className="ms-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter notes by category"
        >
          {NOTE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'All' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
        {(category !== 'All' || searchInput) && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            fullWidth={false}
            icon={<RotateCcw size={14} />}
            onClick={() => {
              setCategory('All');
              setSearchInput('');
            }}
          >
            Reset
          </Button>
        )}
        <Button
          type="button"
          variant="primary"
          size="sm"
          fullWidth={false}
          icon={showForm && !editingId ? <X size={14} /> : <Plus size={14} />}
          onClick={() => {
            if (showForm && !editingId) {
              resetForm();
            } else {
              resetForm();
              setShowForm(true);
            }
          }}
        >
          {showForm && !editingId ? 'Close' : 'New Note'}
        </Button>
      </div>

      {showForm && (
        <form className="ms-form-panel" onSubmit={handleSave}>
          <div className="ms-card-head">
            <h2 className="ms-card-title">{editingId ? 'Edit Note' : 'Create Personal Note'}</h2>
            <button type="button" className="ms-icon-btn" onClick={resetForm} aria-label="Close note form">
              <X size={14} />
              Cancel
            </button>
          </div>
          <div className="ms-form-row">
            <div className="ms-field">
              <label htmlFor="ms-note-title">Title</label>
              <input
                id="ms-note-title"
                name="noteTitle"
                className="ms-input"
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sliding Window Invariant"
                required
              />
            </div>
            <div className="ms-field">
              <label htmlFor="ms-note-category">Category</label>
              <select
                id="ms-note-category"
                name="noteCategory"
                className="ms-select"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
              >
                {FORM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="ms-field">
            <label htmlFor="ms-note-content">Content</label>
            <textarea
              id="ms-note-content"
              name="noteContent"
              className="ms-textarea"
              maxLength={15000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write patterns, edge cases, complexity trade-offs, or interview reminders..."
              required
            />
          </div>
          <div className="ms-field">
            <label htmlFor="ms-note-tags">Tags (comma-separated, optional)</label>
            <input
              id="ms-note-tags"
              name="noteTags"
              className="ms-input"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="e.g. two-pointers, dp, sql-joins"
            />
          </div>
          <div className="ms-form-actions">
            <label className="ms-checkbox-label" htmlFor="ms-note-pinned">
              <input
                id="ms-note-pinned"
                name="notePinned"
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
              />
              Pin this note to the top
            </label>
            <div className="ms-btn-group">
              <Button type="button" variant="outline" size="sm" fullWidth={false} onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" fullWidth={false} loading={saving}>
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Note'}
              </Button>
            </div>
          </div>
        </form>
      )}

      {errorMsg && (
        <div className="ms-alert-error" role="alert">
          <AlertTriangle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="ms-empty">
          <Loader2 size={24} className="animate-spin" />
          <p>Loading your notes...</p>
        </div>
      ) : (
        <>
          {notes.length === 0 ? (
            <div className="ms-empty">
              <NotebookPen size={28} />
              <h3>{debouncedSearch || category !== 'All' ? 'No matching personal notes' : 'No personal notes yet'}</h3>
              <p>
                {debouncedSearch || category !== 'All'
                  ? 'Try adjusting your search query or category filter.'
                  : 'Capture key algorithms, SQL patterns, system design notes, and interview takeaways — visible only to you.'}
              </p>
              {!showForm && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  fullWidth={false}
                  icon={<Plus size={14} />}
                  onClick={() => setShowForm(true)}
                >
                  Create your first note
                </Button>
              )}
            </div>
          ) : (
            <div className="ms-notes-grid">
              {notes.map((note) => (
                <article key={note.id} className="ms-card">
                  <div className="ms-card-head">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <h3 className="ms-card-title">{note.title}</h3>
                      <div className="ms-badge-row" style={{ marginTop: '6px' }}>
                        <span className="ms-badge ms-badge-primary">{note.category}</span>
                        {note.pinned && (
                          <span className="ms-badge ms-badge-warn">
                            <Pin size={11} /> Pinned
                          </span>
                        )}
                        <span className="ms-small">Updated {formatDate(note.updatedAt)}</span>
                      </div>
                    </div>
                    <div className="ms-btn-group">
                      <button
                        type="button"
                        className={`ms-icon-btn${note.pinned ? ' is-active' : ''}`}
                        onClick={() => handleTogglePin(note)}
                        aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                        title={note.pinned ? 'Unpin note' : 'Pin note'}
                      >
                        <Pin size={13} />
                      </button>
                      <button
                        type="button"
                        className="ms-icon-btn"
                        onClick={() => openEdit(note)}
                        aria-label="Edit note"
                        title="Edit note"
                      >
                        <Pencil size={13} />
                      </button>
                      {confirmDeleteId === note.id ? (
                        <>
                          <button
                            type="button"
                            className="ms-icon-btn is-danger"
                            onClick={() => handleDelete(note.id)}
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            className="ms-icon-btn"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="ms-icon-btn is-danger"
                          onClick={() => setConfirmDeleteId(note.id)}
                          aria-label="Delete note"
                          title="Delete note"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="ms-note-body">{note.content}</p>
                  {note.tags?.length > 0 && (
                    <div className="ms-badge-row">
                      {note.tags.map((tag) => (
                        <span key={tag} className="ms-badge">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          {dsaNotes.length > 0 && (
            <section className="ms-card" style={{ marginTop: '6px' }}>
              <div className="ms-card-head">
                <div>
                  <h2 className="ms-card-title">DSA Problem Notes ({dsaNotes.length})</h2>
                  <p className="ms-muted" style={{ margin: '4px 0 0' }}>
                    Notes saved while practicing problems inside DSA Studio.
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {dsaNotes.map((dn) => (
                  <div key={dn.problemSlug} className="ms-entry-row">
                    <div className="ms-entry-main">
                      <div className="ms-badge-row">
                        <Link to={`/dsa/${dn.problemSlug}`} className="ms-entry-link">
                          {dn.title}
                        </Link>
                        {dn.difficulty && <span className="ms-badge">{dn.difficulty}</span>}
                      </div>
                      <p className="ms-note-body" style={{ fontSize: '0.84rem' }}>
                        {dn.notes}
                      </p>
                      <span className="ms-small">Updated {formatDate(dn.updatedAt)}</span>
                    </div>
                    <Link to={`/dsa/${dn.problemSlug}`} className="ms-icon-btn">
                      <ExternalLink size={13} />
                      Open Problem
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
