import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ExternalLink,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Button from '../ui/Button';

const ITEM_TYPES = [
  { id: 'dsa', label: 'DSA Problem' },
  { id: 'sql', label: 'SQL Question' },
  { id: 'aptitude', label: 'Aptitude' },
  { id: 'prep_hub', label: 'Prep Hub Topic' },
  { id: 'custom', label: 'Custom Link' }
];

const ITEM_TYPE_LABELS = Object.fromEntries(ITEM_TYPES.map((t) => [t.id, t.label]));

const isInternalPath = (url = '') => url.startsWith('/') && !url.startsWith('//');

export default function SavedListsPanel({ onCountsChange }) {
  const { showToast } = useToast();
  const [lists, setLists] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Create / rename list form
  const [showCreateList, setShowCreateList] = useState(false);
  const [listName, setListName] = useState('');
  const [listDesc, setListDesc] = useState('');
  const [creatingList, setCreatingList] = useState(false);

  const [editingList, setEditingList] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [confirmDeleteListId, setConfirmDeleteListId] = useState(null);

  // Add item form
  const [itemType, setItemType] = useState('dsa');
  const [itemTitle, setItemTitle] = useState('');
  const [itemUrl, setItemUrl] = useState('');
  const [itemNote, setItemNote] = useState('');
  const [addingItem, setAddingItem] = useState(false);

  const loadLists = useCallback(async (preferredId = null) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/my-space/lists');
      const rows = res.data?.data?.lists || [];
      setLists(rows);
      setSelectedId((prev) => {
        const target = preferredId || prev;
        if (target && rows.some((l) => l.id === target)) return target;
        return rows[0]?.id || '';
      });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load saved lists.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLists();
  }, [loadLists]);

  const activeList = lists.find((l) => l.id === selectedId) || null;

  const handleCreateList = async (e) => {
    e.preventDefault();
    if (!listName.trim()) {
      showToast('List name is required.', 'error');
      return;
    }
    setCreatingList(true);
    try {
      const res = await api.post('/my-space/lists', {
        name: listName.trim(),
        description: listDesc.trim()
      });
      const created = res.data?.data?.list;
      setListName('');
      setListDesc('');
      setShowCreateList(false);
      showToast('Saved list created.', 'success');
      await loadLists(created?.id);
      onCountsChange?.();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create list.', 'error');
    } finally {
      setCreatingList(false);
    }
  };

  const handleUpdateList = async (e) => {
    e.preventDefault();
    if (!activeList || !editName.trim()) return;
    try {
      const res = await api.patch(`/my-space/lists/${activeList.id}`, {
        name: editName.trim(),
        description: editDesc.trim()
      });
      const updated = res.data?.data?.list;
      setLists((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setEditingList(false);
      showToast('List updated.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update list.', 'error');
    }
  };

  const handleDeleteList = async (id) => {
    try {
      await api.delete(`/my-space/lists/${id}`);
      setConfirmDeleteListId(null);
      setEditingList(false);
      showToast('List deleted.', 'success');
      await loadLists();
      onCountsChange?.();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete list.', 'error');
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!activeList) return;
    if (!itemTitle.trim()) {
      showToast('Item title is required.', 'error');
      return;
    }
    setAddingItem(true);
    try {
      const res = await api.post(`/my-space/lists/${activeList.id}/items`, {
        itemType,
        title: itemTitle.trim(),
        url: itemUrl.trim(),
        note: itemNote.trim()
      });
      const updated = res.data?.data?.list;
      setLists((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setItemTitle('');
      setItemUrl('');
      setItemNote('');
      showToast('Item added to list.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add item.', 'error');
    } finally {
      setAddingItem(false);
    }
  };

  const handleRemoveItem = async (itemId) => {
    if (!activeList) return;
    try {
      const res = await api.delete(`/my-space/lists/${activeList.id}/items/${itemId}`);
      const updated = res.data?.data?.list;
      setLists((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      showToast('Item removed.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove item.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="ms-empty">
        <Loader2 size={24} className="animate-spin" />
        <p>Loading your saved lists...</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {errorMsg && (
        <div className="ms-alert-error" role="alert">
          <AlertTriangle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="ms-split">
        <aside className="ms-card">
          <div className="ms-card-head">
            <h2 className="ms-card-title">Your Lists ({lists.length})</h2>
            <Button
              type="button"
              variant="primary"
              size="sm"
              fullWidth={false}
              icon={showCreateList ? <X size={13} /> : <Plus size={13} />}
              onClick={() => setShowCreateList((v) => !v)}
            >
              {showCreateList ? 'Close' : 'New List'}
            </Button>
          </div>

          {showCreateList && (
            <form onSubmit={handleCreateList} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div className="ms-field">
                <label htmlFor="ms-new-list-name">List name</label>
                <input
                  id="ms-new-list-name"
                  name="newListName"
                  className="ms-input"
                  maxLength={100}
                  value={listName}
                  onChange={(e) => setListName(e.target.value)}
                  placeholder="e.g. Blind 75 Revision"
                  required
                />
              </div>
              <div className="ms-field">
                <label htmlFor="ms-new-list-desc">Description (optional)</label>
                <input
                  id="ms-new-list-desc"
                  name="newListDesc"
                  className="ms-input"
                  maxLength={400}
                  value={listDesc}
                  onChange={(e) => setListDesc(e.target.value)}
                  placeholder="Short focus or goal"
                />
              </div>
              <Button type="submit" variant="primary" size="sm" fullWidth={false} loading={creatingList}>
                {creatingList ? 'Creating...' : 'Create List'}
              </Button>
            </form>
          )}

          {lists.length === 0 ? (
            <p className="ms-muted" style={{ margin: 0 }}>
              No lists yet. Group problems, SQL questions, or study links into custom revision collections.
            </p>
          ) : (
            <div className="ms-sidebar-list">
              {lists.map((list) => (
                <button
                  key={list.id}
                  type="button"
                  className={`ms-list-item-btn${list.id === selectedId ? ' is-active' : ''}`}
                  onClick={() => {
                    setSelectedId(list.id);
                    setEditingList(false);
                    setConfirmDeleteListId(null);
                  }}
                >
                  <div className="ms-list-item-top">
                    <strong>{list.name}</strong>
                    <span className="ms-badge">{list.items?.length || 0}</span>
                  </div>
                  {list.description && (
                    <span className="ms-small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {list.description}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
          {!activeList ? (
            <div className="ms-empty">
              <ListChecks size={28} />
              <h3>Create a saved list to get started</h3>
              <p>Organize DSA problems, SQL drills, Prep Hub topics, and interview resources into private checklists.</p>
              <Button
                type="button"
                variant="primary"
                size="sm"
                fullWidth={false}
                icon={<Plus size={14} />}
                onClick={() => setShowCreateList(true)}
              >
                New List
              </Button>
            </div>
          ) : (
            <>
              <section className="ms-card">
                {editingList ? (
                  <form onSubmit={handleUpdateList} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div className="ms-form-row">
                      <div className="ms-field">
                        <label htmlFor="ms-edit-list-name">List name</label>
                        <input
                          id="ms-edit-list-name"
                          name="editListName"
                          className="ms-input"
                          maxLength={100}
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="ms-field">
                        <label htmlFor="ms-edit-list-desc">Description</label>
                        <input
                          id="ms-edit-list-desc"
                          name="editListDesc"
                          className="ms-input"
                          maxLength={400}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="ms-btn-group">
                      <Button type="submit" variant="primary" size="sm" fullWidth={false}>
                        Save Changes
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        fullWidth={false}
                        onClick={() => setEditingList(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="ms-card-head">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <h2 className="ms-card-title">{activeList.name}</h2>
                      <p className="ms-muted" style={{ margin: '4px 0 0' }}>
                        {activeList.description || 'Personal revision list'} · {activeList.items?.length || 0} item
                        {(activeList.items?.length || 0) === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="ms-btn-group">
                      <button
                        type="button"
                        className="ms-icon-btn"
                        onClick={() => {
                          setEditName(activeList.name);
                          setEditDesc(activeList.description || '');
                          setEditingList(true);
                        }}
                      >
                        <Pencil size={13} />
                        Rename
                      </button>
                      {confirmDeleteListId === activeList.id ? (
                        <>
                          <button
                            type="button"
                            className="ms-icon-btn is-danger"
                            onClick={() => handleDeleteList(activeList.id)}
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            className="ms-icon-btn"
                            onClick={() => setConfirmDeleteListId(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="ms-icon-btn is-danger"
                          onClick={() => setConfirmDeleteListId(activeList.id)}
                        >
                          <Trash2 size={13} />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <form
                  onSubmit={handleAddItem}
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}
                >
                  <strong style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>Add item to list</strong>
                  <div className="ms-form-row">
                    <div className="ms-field">
                      <label htmlFor="ms-item-title">Item title</label>
                      <input
                        id="ms-item-title"
                        name="itemTitle"
                        className="ms-input"
                        maxLength={140}
                        value={itemTitle}
                        onChange={(e) => setItemTitle(e.target.value)}
                        placeholder="e.g. Array Leader Elements"
                        required
                      />
                    </div>
                    <div className="ms-field">
                      <label htmlFor="ms-item-type">Type</label>
                      <select
                        id="ms-item-type"
                        name="itemType"
                        className="ms-select"
                        value={itemType}
                        onChange={(e) => setItemType(e.target.value)}
                      >
                        {ITEM_TYPES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="ms-form-row">
                    <div className="ms-field">
                      <label htmlFor="ms-item-url">Path or URL (optional)</label>
                      <input
                        id="ms-item-url"
                        name="itemUrl"
                        className="ms-input"
                        maxLength={300}
                        value={itemUrl}
                        onChange={(e) => setItemUrl(e.target.value)}
                        placeholder="/dsa/array-leader-elements or https://..."
                      />
                    </div>
                    <div className="ms-field">
                      <label htmlFor="ms-item-note">Quick note (optional)</label>
                      <input
                        id="ms-item-note"
                        name="itemNote"
                        className="ms-input"
                        maxLength={400}
                        value={itemNote}
                        onChange={(e) => setItemNote(e.target.value)}
                        placeholder="Key idea or reminder"
                      />
                    </div>
                  </div>
                  <div>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      fullWidth={false}
                      icon={<Plus size={14} />}
                      loading={addingItem}
                    >
                      {addingItem ? 'Adding...' : 'Add Item'}
                    </Button>
                  </div>
                </form>
              </section>

              <section className="ms-card">
                <h3 className="ms-card-title">Items ({activeList.items?.length || 0})</h3>
                {(activeList.items?.length || 0) === 0 ? (
                  <p className="ms-muted" style={{ margin: 0 }}>
                    This list is empty. Add your first problem, SQL question, or custom resource above.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {activeList.items.map((item) => (
                      <div key={item.id} className="ms-entry-row">
                        <div className="ms-entry-main">
                          <div className="ms-badge-row">
                            <span className="ms-badge ms-badge-primary">
                              {ITEM_TYPE_LABELS[item.itemType] || item.itemType}
                            </span>
                            {item.url ? (
                              isInternalPath(item.url) ? (
                                <Link to={item.url} className="ms-entry-link">
                                  {item.title}
                                </Link>
                              ) : (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="ms-entry-link"
                                >
                                  {item.title}
                                </a>
                              )
                            ) : (
                              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{item.title}</span>
                            )}
                          </div>
                          {item.note && <span className="ms-muted">{item.note}</span>}
                        </div>
                        <div className="ms-btn-group">
                          {item.url &&
                            (isInternalPath(item.url) ? (
                              <Link to={item.url} className="ms-icon-btn">
                                <ExternalLink size={13} />
                                Open
                              </Link>
                            ) : (
                              <a
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ms-icon-btn"
                              >
                                <ExternalLink size={13} />
                                Open
                              </a>
                            ))}
                          <button
                            type="button"
                            className="ms-icon-btn is-danger"
                            onClick={() => handleRemoveItem(item.id)}
                            aria-label={`Remove ${item.title}`}
                          >
                            <Trash2 size={13} />
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
