import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Clock,
  Code2,
  History,
  ListChecks,
  NotebookPen,
  Sparkles
} from 'lucide-react';
import api from '../services/api';
import WorkspaceShell from '../components/WorkspaceShell';
import NotesPanel from '../components/myspace/NotesPanel';
import SavedListsPanel from '../components/myspace/SavedListsPanel';
import CodeSpacePanel from '../components/myspace/CodeSpacePanel';
import {
  BookmarksPanel,
  SubmissionsPanel,
  LearningHistoryPanel
} from '../components/myspace/ActivityPanels';
import '../styles/dsa.css';
import '../styles/myspace.css';

const TABS = [
  { id: 'notes', label: 'My Notes', to: '/my-space/notes', icon: NotebookPen, statKey: 'notesCount' },
  { id: 'lists', label: 'Saved Lists', to: '/my-space/lists', icon: ListChecks, statKey: 'listsCount' },
  { id: 'codespace', label: 'CodeSpace', to: '/my-space/codespace', icon: Code2, statKey: 'snippetsCount' },
  { id: 'bookmarks', label: 'Bookmarks', to: '/my-space/bookmarks', icon: Bookmark, statKey: 'bookmarksCount' },
  { id: 'submissions', label: 'Submissions', to: '/my-space/submissions', icon: History, statKey: 'submissionsCount' },
  { id: 'history', label: 'Learning History', to: '/my-space/history', icon: Clock, statKey: 'learningEventsCount' }
];

export default function MySpacePage({ activeTab = 'notes', isIdeRoute = false }) {
  const [overview, setOverview] = useState({
    notesCount: 0,
    listsCount: 0,
    snippetsCount: 0,
    bookmarksCount: 0,
    submissionsCount: 0,
    learningEventsCount: 0
  });

  const refreshOverview = useCallback(async () => {
    try {
      const res = await api.get('/my-space/overview');
      if (res.data?.data) setOverview(res.data.data);
    } catch {
      // Non-fatal: individual panels report errors explicitly
    }
  }, []);

  useEffect(() => {
    refreshOverview();
  }, [refreshOverview]);

  const title = isIdeRoute ? 'Online IDE & CodeSpace' : 'My Space';
  const subtitle = isIdeRoute
    ? 'Write, run in an isolated remote sandbox, and save personal snippets across JavaScript, Python, Java, and C++.'
    : 'Your private workspace for notes, custom revision lists, saved snippets, bookmarks, submissions, and learning history.';

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId="myspace-nav-search">
      <div className="dsa-container">
        <section className="ms-hero">
          <div className="ms-hero-copy">
            <span className="dsa-eyebrow">
              <Sparkles size={13} /> Private Workspace
            </span>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
        </section>

        <section className="ms-stats-row" aria-label="My Space summary">
          {TABS.map((tab) => (
            <Link
              key={tab.id}
              to={tab.to}
              className={`ms-stat-card${activeTab === tab.id ? ' is-active' : ''}`}
            >
              <small>{tab.label}</small>
              <strong>{overview[tab.statKey] ?? 0}</strong>
            </Link>
          ))}
        </section>

        <nav className="ms-tabs" aria-label="My Space tools">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.id}
                to={tab.to}
                className={`ms-tab${activeTab === tab.id ? ' is-active' : ''}`}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>

        {activeTab === 'notes' && <NotesPanel onCountsChange={refreshOverview} />}
        {activeTab === 'lists' && <SavedListsPanel onCountsChange={refreshOverview} />}
        {activeTab === 'codespace' && <CodeSpacePanel onCountsChange={refreshOverview} />}
        {activeTab === 'bookmarks' && <BookmarksPanel onCountsChange={refreshOverview} />}
        {activeTab === 'submissions' && <SubmissionsPanel />}
        {activeTab === 'history' && <LearningHistoryPanel />}
      </div>
    </WorkspaceShell>
  );
}
