import React, { useState, useEffect, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Copy,
  Loader2,
  Play,
  Plus,
  Save,
  Search,
  Terminal,
  Trash2
} from 'lucide-react';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import Button from '../ui/Button';

const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript (Node.js)', monaco: 'javascript' },
  { id: 'python', label: 'Python 3', monaco: 'python' },
  { id: 'java', label: 'Java (OpenJDK)', monaco: 'java' },
  { id: 'cpp', label: 'C++ (GCC)', monaco: 'cpp' }
];

const STARTER_BY_LANG = {
  javascript: `// InterviewAce AI CodeSpace (JavaScript)\nconst nums = [2, 7, 11, 15];\nconsole.log("Sum:", nums.reduce((a, b) => a + b, 0));\n`,
  python: `# InterviewAce AI CodeSpace (Python 3)\nnums = [2, 7, 11, 15]\nprint("Sum:", sum(nums))\n`,
  java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        int[] nums = {2, 7, 11, 15};\n        int sum = 0;\n        for (int n : nums) sum += n;\n        System.out.println("Sum: " + sum);\n    }\n}\n`,
  cpp: `#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> nums = {2, 7, 11, 15};\n    int sum = 0;\n    for (int n : nums) sum += n;\n    std::cout << "Sum: " << sum << std::endl;\n    return 0;\n}\n`
};

const LANG_LABEL = Object.fromEntries(LANGUAGES.map((l) => [l.id, l.label]));

export default function CodeSpacePanel({ onCountsChange }) {
  const { resolvedTheme } = useTheme();
  const { showToast } = useToast();

  const [snippets, setSnippets] = useState([]);
  const [runnerAvailable, setRunnerAvailable] = useState(false);
  const [runnerLabel, setRunnerLabel] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [langFilter, setLangFilter] = useState('all');

  const [activeId, setActiveId] = useState(null);
  const [title, setTitle] = useState('Untitled Scratchpad');
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState(STARTER_BY_LANG.javascript);
  const [stdin, setStdin] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [runError, setRunError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadSnippets = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (langFilter !== 'all') params.language = langFilter;
      const res = await api.get('/my-space/snippets', { params });
      const data = res.data?.data || {};
      setSnippets(data.snippets || []);
      setRunnerAvailable(Boolean(data.runnerAvailable));
      setRunnerLabel(data.runnerLabel || '');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load snippets.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, langFilter]);

  useEffect(() => {
    loadSnippets();
  }, [loadSnippets]);

  const startNewSnippet = (lang = 'javascript') => {
    setActiveId(null);
    setTitle('Untitled Scratchpad');
    setLanguage(lang);
    setCode(STARTER_BY_LANG[lang] || '');
    setStdin('');
    setNotes('');
    setTagsText('');
    setRunResult(null);
    setRunError('');
    setConfirmDelete(false);
  };

  const selectSnippet = (snip) => {
    setActiveId(snip.id);
    setTitle(snip.title);
    setLanguage(snip.language);
    setCode(snip.code || '');
    setStdin(snip.stdin || '');
    setNotes(snip.notes || '');
    setTagsText((snip.tags || []).join(', '));
    setRunResult(null);
    setRunError('');
    setConfirmDelete(false);
  };

  const handleLanguageChange = (nextLang) => {
    const isStarter = !activeId && Object.values(STARTER_BY_LANG).some((tpl) => tpl.trim() === code.trim());
    setLanguage(nextLang);
    if (isStarter || !code.trim()) {
      setCode(STARTER_BY_LANG[nextLang] || '');
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      showToast('Please enter a title for your snippet.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        language,
        code,
        stdin,
        notes: notes.trim(),
        tags: tagsText
      };
      if (activeId) {
        const res = await api.patch(`/my-space/snippets/${activeId}`, payload);
        const updated = res.data?.data?.snippet;
        setSnippets((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        showToast('Snippet updated.', 'success');
      } else {
        const res = await api.post('/my-space/snippets', payload);
        const created = res.data?.data?.snippet;
        setActiveId(created.id);
        await loadSnippets();
        onCountsChange?.();
        showToast('Snippet saved to CodeSpace.', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save snippet.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeId) return;
    try {
      await api.delete(`/my-space/snippets/${activeId}`);
      showToast('Snippet deleted.', 'success');
      startNewSnippet(language);
      await loadSnippets();
      onCountsChange?.();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete snippet.', 'error');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Code copied to clipboard.', 'success');
    } catch {
      showToast('Could not copy code.', 'error');
    }
  };

  const handleRun = async () => {
    if (!code.trim()) {
      showToast('Write some code before running.', 'error');
      return;
    }
    setRunning(true);
    setRunResult(null);
    setRunError('');
    try {
      const res = await api.post('/my-space/snippets/run', {
        language,
        code,
        stdin
      });
      setRunResult(res.data?.data?.execution || null);
    } catch (err) {
      setRunError(err.response?.data?.message || 'Code execution failed.');
    } finally {
      setRunning(false);
    }
  };

  const monacoLang = LANGUAGES.find((l) => l.id === language)?.monaco || 'javascript';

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
            <h2 className="ms-card-title">Snippets ({snippets.length})</h2>
            <Button
              type="button"
              variant="primary"
              size="sm"
              fullWidth={false}
              icon={<Plus size={13} />}
              onClick={() => startNewSnippet(language)}
            >
              New
            </Button>
          </div>
          <div className="ms-search-wrap" style={{ flex: 'none' }}>
            <Search size={14} aria-hidden="true" />
            <input
              id="ms-snip-search"
              name="snippetSearch"
              className="ms-input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search snippets..."
              aria-label="Search snippets"
            />
          </div>
          <select
            id="ms-snip-lang-filter"
            name="snippetLangFilter"
            className="ms-select"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            aria-label="Filter snippets by language"
          >
            <option value="all">All Languages</option>
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>

          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 0', color: 'var(--text-muted)' }}>
              <Loader2 size={16} className="animate-spin" />
              <span>Loading snippets...</span>
            </div>
          ) : snippets.length === 0 ? (
            <p className="ms-muted" style={{ margin: 0 }}>
              No saved snippets yet. Write code in the editor and click Save.
            </p>
          ) : (
            <div className="ms-sidebar-list">
              {snippets.map((snip) => (
                <button
                  key={snip.id}
                  type="button"
                  className={`ms-list-item-btn${snip.id === activeId ? ' is-active' : ''}`}
                  onClick={() => selectSnippet(snip)}
                >
                  <div className="ms-list-item-top">
                    <strong>{snip.title}</strong>
                    <span className="ms-badge">{snip.language}</span>
                  </div>
                  <span className="ms-small">
                    {new Date(snip.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </button>
              ))}
            </div>
          )}
        </aside>

        <section className="ms-card">
          <div className="ms-card-head">
            <div className="ms-badge-row">
              <Code2 size={18} style={{ color: 'var(--primary)' }} />
              <h2 className="ms-card-title">{activeId ? 'Editing Saved Snippet' : 'New Scratchpad'}</h2>
              <span className={`ms-badge ${runnerAvailable ? 'ms-badge-success' : 'ms-badge-warn'}`}>
                {runnerAvailable ? (
                  <>
                    <CheckCircle2 size={11} /> {runnerLabel || 'Remote Sandbox Ready'}
                  </>
                ) : (
                  <>
                    <AlertTriangle size={11} /> Runner Unconfigured
                  </>
                )}
              </span>
            </div>
            <div className="ms-btn-group">
              <button type="button" className="ms-icon-btn" onClick={handleCopy}>
                <Copy size={13} />
                Copy
              </button>
              {activeId &&
                (confirmDelete ? (
                  <>
                    <button type="button" className="ms-icon-btn is-danger" onClick={handleDelete}>
                      Confirm Delete
                    </button>
                    <button type="button" className="ms-icon-btn" onClick={() => setConfirmDelete(false)}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="ms-icon-btn is-danger"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 size={13} />
                    Delete
                  </button>
                ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                fullWidth={false}
                icon={<Save size={14} />}
                loading={saving}
                onClick={handleSave}
              >
                {saving ? 'Saving...' : activeId ? 'Update' : 'Save'}
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                fullWidth={false}
                icon={running ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                loading={running}
                onClick={handleRun}
              >
                {running ? 'Running...' : 'Run Code'}
              </Button>
            </div>
          </div>

          <div className="ms-form-row">
            <div className="ms-field">
              <label htmlFor="ms-snip-title">Snippet title</label>
              <input
                id="ms-snip-title"
                name="snippetTitle"
                className="ms-input"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Binary Search Template"
              />
            </div>
            <div className="ms-field">
              <label htmlFor="ms-snip-lang">Language</label>
              <select
                id="ms-snip-lang"
                name="snippetLanguage"
                className="ms-select"
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="ms-editor-frame">
            <Editor
              height="360px"
              language={monacoLang}
              theme={resolvedTheme === 'dark' ? 'vs-dark' : 'light'}
              value={code}
              onChange={(val) => setCode(val ?? '')}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                automaticLayout: true,
                padding: { top: 12, bottom: 12 }
              }}
            />
          </div>

          <div className="ms-ide-io-grid">
            <div className="ms-field">
              <label htmlFor="ms-snip-stdin">Standard Input (stdin)</label>
              <textarea
                id="ms-snip-stdin"
                name="snippetStdin"
                className="ms-textarea ms-code-textarea"
                maxLength={4000}
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                placeholder="Optional input passed to your program..."
              />
            </div>
            <div className="ms-field">
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <Terminal size={13} aria-hidden="true" /> Console Output
              </span>
              <div className="ms-console-box">
                {running ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                    <Loader2 size={15} className="animate-spin" />
                    Executing in {LANG_LABEL[language] || language} sandbox...
                  </div>
                ) : runError ? (
                  <pre className="ms-console-pre is-err">{runError}</pre>
                ) : runResult ? (
                  <>
                    <div className="ms-badge-row">
                      <span
                        className={`ms-badge ${
                          runResult.status === 'ok' || runResult.exitCode === 0
                            ? 'ms-badge-success'
                            : 'ms-badge-danger'
                        }`}
                      >
                        {runResult.status || 'completed'}
                      </span>
                      {typeof runResult.runtimeMs === 'number' && (
                        <span className="ms-small">{runResult.runtimeMs} ms</span>
                      )}
                      {runResult.provider && <span className="ms-small">via {runResult.provider}</span>}
                    </div>
                    {runResult.stdout ? (
                      <pre className="ms-console-pre">{runResult.stdout}</pre>
                    ) : !runResult.stderr && !runResult.compileOutput ? (
                      <span className="ms-small">(No output printed to stdout)</span>
                    ) : null}
                    {runResult.compileOutput && (
                      <pre className="ms-console-pre is-err">{runResult.compileOutput}</pre>
                    )}
                    {runResult.stderr && <pre className="ms-console-pre is-err">{runResult.stderr}</pre>}
                  </>
                ) : (
                  <span className="ms-small">
                    Click Run Code to execute your snippet in the isolated remote sandbox.
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="ms-form-row">
            <div className="ms-field">
              <label htmlFor="ms-snip-notes">Snippet notes (optional)</label>
              <input
                id="ms-snip-notes"
                name="snippetNotes"
                className="ms-input"
                maxLength={2000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Complexity, edge cases, or usage notes"
              />
            </div>
            <div className="ms-field">
              <label htmlFor="ms-snip-tags">Tags (comma-separated, optional)</label>
              <input
                id="ms-snip-tags"
                name="snippetTags"
                className="ms-input"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="e.g. template, bfs, dp"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
