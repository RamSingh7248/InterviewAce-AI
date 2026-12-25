import mongoose from 'mongoose';
import UserNote from '../models/UserNote.js';
import SavedList from '../models/SavedList.js';
import CodeSnippet from '../models/CodeSnippet.js';
import DsaProgress from '../models/DsaProgress.js';
import DsaSubmission from '../models/DsaSubmission.js';
import SqlProgress from '../models/SqlProgress.js';
import AptitudeProgress from '../models/AptitudeProgress.js';
import AptitudeAttempt from '../models/AptitudeAttempt.js';
import Interview from '../models/Interview.js';
import PrepHubProgress from '../models/PrepHubProgress.js';
import CodingProblem from '../models/CodingProblem.js';
import { SQL_PROBLEMS } from '../data/sqlProblems.js';
import { QUESTION_MAP as APTITUDE_MAP } from '../data/aptitude/index.js';
import { executeCode, isCodeExecutionConfigured, getCodeRunnerInfo } from '../services/codeExecution.service.js';

const SQL_MAP = new Map(SQL_PROBLEMS.map((p) => [p.slug, p]));
const VALID_NOTE_CATEGORIES = new Set(['General', 'DSA', 'SQL', 'System Design', 'Core CS', 'Aptitude', 'Interview']);
const VALID_LANGUAGES = new Set(['javascript', 'python', 'java', 'cpp']);
const VALID_ITEM_TYPES = new Set(['dsa', 'sql', 'aptitude', 'prep_hub', 'custom']);

const escapeRegex = (s) => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeTags = (raw, max = 6) => {
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : [];
  return [
    ...new Set(
      list
        .map((t) => String(t || '').trim().toLowerCase().replace(/[^a-z0-9+#._-]/g, '').slice(0, 24))
        .filter(Boolean)
    )
  ].slice(0, max);
};

const isSafeUrl = (raw) => {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

/**
 * GET /api/my-space/overview
 */
export const getMySpaceOverview = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [
      notesCount,
      dsaNotesCount,
      listsCount,
      snippetsCount,
      dsaBookmarks,
      aptBookmarks,
      sqlSavedCountRows,
      dsaSubsCount,
      sqlAttemptedCount,
      aptAttemptsCount,
      interviewsCount,
      dsaSolvedCount,
      sqlSolvedCount,
      prepHubDoc
    ] = await Promise.all([
      UserNote.countDocuments({ userId }),
      DsaProgress.countDocuments({ userId, notes: { $regex: /\S/ } }),
      SavedList.countDocuments({ userId }),
      CodeSnippet.countDocuments({ userId }),
      DsaProgress.countDocuments({ userId, bookmarked: true }),
      AptitudeProgress.countDocuments({ userId, bookmarked: true }),
      SqlProgress.find({ userId, 'savedQueries.0': { $exists: true } }).select('savedQueries').lean(),
      DsaSubmission.countDocuments({ userId }),
      SqlProgress.countDocuments({ userId, status: { $in: ['attempted', 'solved'] } }),
      AptitudeAttempt.countDocuments({ userId }),
      Interview.countDocuments({ userId, status: 'completed' }),
      DsaProgress.countDocuments({ userId, status: 'solved' }),
      SqlProgress.countDocuments({ userId, status: 'solved' }),
      PrepHubProgress.findOne({ userId }).select('completedTopics').lean()
    ]);

    const sqlSavedCount = sqlSavedCountRows.reduce((sum, r) => sum + (r.savedQueries?.length || 0), 0);
    const runnerInfo = getCodeRunnerInfo();

    return res.status(200).json({
      status: 'success',
      data: {
        notesCount: notesCount + dsaNotesCount,
        personalNotesCount: notesCount,
        dsaNotesCount,
        listsCount,
        snippetsCount,
        bookmarksCount: dsaBookmarks + aptBookmarks + sqlSavedCount,
        submissionsCount: dsaSubsCount + sqlAttemptedCount + aptAttemptsCount,
        learningEventsCount:
          interviewsCount +
          dsaSolvedCount +
          sqlSolvedCount +
          (prepHubDoc?.completedTopics?.length || 0) +
          aptAttemptsCount,
        runnerAvailable: isCodeExecutionConfigured(),
        runnerLabel: runnerInfo.label
      }
    });
  } catch (error) {
    next(error);
  }
};

/* ===========================
 * 1. MY NOTES
 * =========================== */
export const listNotes = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { search = '', category = '' } = req.query;
    const filter = { userId };
    if (category && VALID_NOTE_CATEGORIES.has(category)) {
      filter.category = category;
    }
    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: rx }, { content: rx }, { tags: rx }];
    }

    const [notes, dsaNotesRaw] = await Promise.all([
      UserNote.find(filter).sort({ pinned: -1, updatedAt: -1 }).lean(),
      DsaProgress.find({ userId, notes: { $regex: /\S/ } }).sort({ updatedAt: -1 }).lean()
    ]);

    let problemTitleMap = new Map();
    if (dsaNotesRaw.length > 0) {
      const slugs = dsaNotesRaw.map((d) => d.problemSlug);
      const probs = await CodingProblem.find({ slug: { $in: slugs } }).select('slug title difficulty').lean();
      problemTitleMap = new Map(probs.map((p) => [p.slug, p]));
    }

    const searchLower = search.trim().toLowerCase();
    const dsaNotes = dsaNotesRaw
      .filter((d) => {
        if (category && category !== 'DSA') return false;
        if (!searchLower) return true;
        const p = problemTitleMap.get(d.problemSlug);
        return `${d.problemSlug} ${p?.title || ''} ${d.notes}`.toLowerCase().includes(searchLower);
      })
      .map((d) => {
        const p = problemTitleMap.get(d.problemSlug);
        return {
          problemSlug: d.problemSlug,
          title: p?.title || d.problemSlug,
          difficulty: p?.difficulty || '',
          notes: d.notes,
          updatedAt: d.updatedAt
        };
      });

    return res.status(200).json({
      status: 'success',
      data: {
        notes: notes.map((n) => ({
          id: String(n._id),
          title: n.title,
          content: n.content,
          category: n.category,
          tags: n.tags || [],
          pinned: Boolean(n.pinned),
          createdAt: n.createdAt,
          updatedAt: n.updatedAt
        })),
        dsaNotes
      }
    });
  } catch (error) {
    next(error);
  }
};

export const createNote = async (req, res, next) => {
  try {
    const { title = '', content = '', category = 'General', tags = [], pinned = false } = req.body || {};
    const cleanTitle = String(title || '').trim();
    const cleanContent = String(content || '').trim();
    if (!cleanTitle || cleanTitle.length > 140) {
      return res.status(400).json({ status: 'error', message: 'Note title is required (up to 140 chars).' });
    }
    if (!cleanContent || cleanContent.length > 15000) {
      return res.status(400).json({ status: 'error', message: 'Note content is required (up to 15,000 chars).' });
    }
    const safeCat = VALID_NOTE_CATEGORIES.has(category) ? category : 'General';
    const note = await UserNote.create({
      userId: req.user._id,
      title: cleanTitle,
      content: cleanContent,
      category: safeCat,
      tags: normalizeTags(tags, 8),
      pinned: Boolean(pinned)
    });
    return res.status(201).json({
      status: 'success',
      data: {
        note: {
          id: String(note._id),
          title: note.title,
          content: note.content,
          category: note.category,
          tags: note.tags,
          pinned: note.pinned,
          createdAt: note.createdAt,
          updatedAt: note.updatedAt
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid note ID.' });
    }
    const note = await UserNote.findOne({ _id: id, userId: req.user._id });
    if (!note) {
      return res.status(404).json({ status: 'error', message: 'Note not found.' });
    }
    const { title, content, category, tags, pinned } = req.body || {};
    if (typeof title === 'string') {
      const clean = title.trim();
      if (!clean || clean.length > 140) {
        return res.status(400).json({ status: 'error', message: 'Note title must be 1–140 chars.' });
      }
      note.title = clean;
    }
    if (typeof content === 'string') {
      const clean = content.trim();
      if (!clean || clean.length > 15000) {
        return res.status(400).json({ status: 'error', message: 'Note content must be 1–15,000 chars.' });
      }
      note.content = clean;
    }
    if (typeof category === 'string' && VALID_NOTE_CATEGORIES.has(category)) note.category = category;
    if (tags !== undefined) note.tags = normalizeTags(tags, 8);
    if (typeof pinned === 'boolean') note.pinned = pinned;
    await note.save();
    return res.status(200).json({
      status: 'success',
      data: {
        note: {
          id: String(note._id),
          title: note.title,
          content: note.content,
          category: note.category,
          tags: note.tags,
          pinned: note.pinned,
          createdAt: note.createdAt,
          updatedAt: note.updatedAt
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteNote = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid note ID.' });
    }
    const deleted = await UserNote.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!deleted) {
      return res.status(404).json({ status: 'error', message: 'Note not found.' });
    }
    return res.status(200).json({ status: 'success', message: 'Note deleted.' });
  } catch (error) {
    next(error);
  }
};

/* ===========================
 * 2. SAVED LISTS
 * =========================== */
const serializeList = (l) => ({
  id: String(l._id),
  name: l.name,
  description: l.description || '',
  items: (l.items || []).map((it) => ({
    id: String(it._id),
    itemType: it.itemType,
    refId: it.refId || '',
    title: it.title,
    url: it.url || '',
    note: it.note || '',
    addedAt: it.addedAt
  })),
  createdAt: l.createdAt,
  updatedAt: l.updatedAt
});

export const listSavedLists = async (req, res, next) => {
  try {
    const lists = await SavedList.find({ userId: req.user._id }).sort({ updatedAt: -1 }).lean();
    return res.status(200).json({ status: 'success', data: { lists: lists.map(serializeList) } });
  } catch (error) {
    next(error);
  }
};

export const createSavedList = async (req, res, next) => {
  try {
    const { name = '', description = '' } = req.body || {};
    const cleanName = String(name || '').trim();
    if (!cleanName || cleanName.length > 100) {
      return res.status(400).json({ status: 'error', message: 'List name is required (up to 100 chars).' });
    }
    const list = await SavedList.create({
      userId: req.user._id,
      name: cleanName,
      description: String(description || '').trim().slice(0, 400),
      items: []
    });
    return res.status(201).json({ status: 'success', data: { list: serializeList(list) } });
  } catch (error) {
    next(error);
  }
};

export const updateSavedList = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid list ID.' });
    }
    const list = await SavedList.findOne({ _id: id, userId: req.user._id });
    if (!list) return res.status(404).json({ status: 'error', message: 'Saved list not found.' });
    const { name, description } = req.body || {};
    if (typeof name === 'string') {
      const clean = name.trim();
      if (!clean || clean.length > 100) {
        return res.status(400).json({ status: 'error', message: 'List name must be 1–100 chars.' });
      }
      list.name = clean;
    }
    if (typeof description === 'string') list.description = description.trim().slice(0, 400);
    await list.save();
    return res.status(200).json({ status: 'success', data: { list: serializeList(list) } });
  } catch (error) {
    next(error);
  }
};

export const deleteSavedList = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid list ID.' });
    }
    const deleted = await SavedList.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!deleted) return res.status(404).json({ status: 'error', message: 'Saved list not found.' });
    return res.status(200).json({ status: 'success', message: 'Saved list deleted.' });
  } catch (error) {
    next(error);
  }
};

export const addSavedListItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid list ID.' });
    }
    const list = await SavedList.findOne({ _id: id, userId: req.user._id });
    if (!list) return res.status(404).json({ status: 'error', message: 'Saved list not found.' });

    const { itemType = 'custom', refId = '', title = '', url = '', note = '' } = req.body || {};
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle || cleanTitle.length > 140) {
      return res.status(400).json({ status: 'error', message: 'Item title is required (up to 140 chars).' });
    }
    if (!isSafeUrl(url)) {
      return res.status(400).json({ status: 'error', message: 'Item URL must be a relative path or http(s) URL.' });
    }
    if ((list.items || []).length >= 100) {
      return res.status(400).json({ status: 'error', message: 'Lists can contain at most 100 items.' });
    }
    list.items.push({
      itemType: VALID_ITEM_TYPES.has(itemType) ? itemType : 'custom',
      refId: String(refId || '').trim().slice(0, 120),
      title: cleanTitle,
      url: String(url || '').trim().slice(0, 300),
      note: String(note || '').trim().slice(0, 400),
      addedAt: new Date()
    });
    await list.save();
    return res.status(201).json({ status: 'success', data: { list: serializeList(list) } });
  } catch (error) {
    next(error);
  }
};

export const removeSavedListItem = async (req, res, next) => {
  try {
    const { id, itemId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({ status: 'error', message: 'Invalid list or item ID.' });
    }
    const list = await SavedList.findOne({ _id: id, userId: req.user._id });
    if (!list) return res.status(404).json({ status: 'error', message: 'Saved list not found.' });
    const item = list.items.id(itemId);
    if (!item) return res.status(404).json({ status: 'error', message: 'Item not found.' });
    item.deleteOne();
    await list.save();
    return res.status(200).json({ status: 'success', data: { list: serializeList(list) } });
  } catch (error) {
    next(error);
  }
};

/* ===========================
 * 3. CODESPACE / ONLINE IDE
 * =========================== */
const serializeSnippet = (s) => ({
  id: String(s._id),
  title: s.title,
  language: s.language,
  code: s.code,
  stdin: s.stdin || '',
  notes: s.notes || '',
  tags: s.tags || [],
  createdAt: s.createdAt,
  updatedAt: s.updatedAt
});

export const listSnippets = async (req, res, next) => {
  try {
    const { search = '', language = '' } = req.query;
    const filter = { userId: req.user._id };
    if (language && VALID_LANGUAGES.has(language)) filter.language = language;
    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: rx }, { notes: rx }, { tags: rx }];
    }
    const snippets = await CodeSnippet.find(filter).sort({ updatedAt: -1 }).lean();
    return res.status(200).json({
      status: 'success',
      data: {
        snippets: snippets.map(serializeSnippet),
        runnerAvailable: isCodeExecutionConfigured(),
        runnerLabel: getCodeRunnerInfo().label
      }
    });
  } catch (error) {
    next(error);
  }
};

export const createSnippet = async (req, res, next) => {
  try {
    const { title = '', language = 'javascript', code = '', stdin = '', notes = '', tags = [] } = req.body || {};
    const cleanTitle = String(title || '').trim();
    if (!cleanTitle || cleanTitle.length > 120) {
      return res.status(400).json({ status: 'error', message: 'Snippet title is required (up to 120 chars).' });
    }
    if (!VALID_LANGUAGES.has(language)) {
      return res.status(400).json({ status: 'error', message: 'Unsupported language.' });
    }
    const snippet = await CodeSnippet.create({
      userId: req.user._id,
      title: cleanTitle,
      language,
      code: String(code || '').slice(0, 30000),
      stdin: String(stdin || '').slice(0, 4000),
      notes: String(notes || '').trim().slice(0, 2000),
      tags: normalizeTags(tags, 6)
    });
    return res.status(201).json({ status: 'success', data: { snippet: serializeSnippet(snippet) } });
  } catch (error) {
    next(error);
  }
};

export const updateSnippet = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid snippet ID.' });
    }
    const snippet = await CodeSnippet.findOne({ _id: id, userId: req.user._id });
    if (!snippet) return res.status(404).json({ status: 'error', message: 'Snippet not found.' });
    const { title, language, code, stdin, notes, tags } = req.body || {};
    if (typeof title === 'string') {
      const clean = title.trim();
      if (!clean || clean.length > 120) {
        return res.status(400).json({ status: 'error', message: 'Snippet title must be 1–120 chars.' });
      }
      snippet.title = clean;
    }
    if (typeof language === 'string' && VALID_LANGUAGES.has(language)) snippet.language = language;
    if (typeof code === 'string') snippet.code = code.slice(0, 30000);
    if (typeof stdin === 'string') snippet.stdin = stdin.slice(0, 4000);
    if (typeof notes === 'string') snippet.notes = notes.trim().slice(0, 2000);
    if (tags !== undefined) snippet.tags = normalizeTags(tags, 6);
    await snippet.save();
    return res.status(200).json({ status: 'success', data: { snippet: serializeSnippet(snippet) } });
  } catch (error) {
    next(error);
  }
};

export const deleteSnippet = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid snippet ID.' });
    }
    const deleted = await CodeSnippet.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!deleted) return res.status(404).json({ status: 'error', message: 'Snippet not found.' });
    return res.status(200).json({ status: 'success', message: 'Snippet deleted.' });
  } catch (error) {
    next(error);
  }
};

export const runSnippetCode = async (req, res, next) => {
  try {
    if (!isCodeExecutionConfigured()) {
      return res.status(503).json({
        status: 'error',
        code: 'CODE_RUNNER_UNAVAILABLE',
        message: 'Live code execution requires configuring an isolated remote runner (Judge0, Piston, Codapi, or Wandbox).'
      });
    }
    const { code = '', language = 'javascript', stdin = '' } = req.body || {};
    if (typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ status: 'error', message: 'Code is required to run.' });
    }
    if (!VALID_LANGUAGES.has(language)) {
      return res.status(400).json({ status: 'error', message: 'Unsupported language.' });
    }

    const exec = await executeCode({
      code: code.slice(0, 30000),
      language,
      stdin: String(stdin || '').slice(0, 4000),
      timeout: 8000
    });

    if (exec.provider === 'none' || exec.status === 'no_provider') {
      return res.status(503).json({ status: 'error', code: 'CODE_RUNNER_UNAVAILABLE', message: exec.stderr || 'Remote runner unavailable.' });
    }
    if (['rate_limited', 'auth_error', 'timeout', 'error'].includes(exec.status)) {
      const codeStatus = exec.httpStatus || (exec.status === 'rate_limited' ? 429 : exec.status === 'timeout' ? 504 : 502);
      return res.status(codeStatus).json({ status: 'error', provider: exec.provider, message: exec.stderr || 'Remote execution failed.' });
    }
    return res.status(200).json({ status: 'success', data: { execution: exec } });
  } catch (error) {
    next(error);
  }
};

/* ===========================
 * 4. BOOKMARKS (AGGREGATED)
 * =========================== */
export const listBookmarks = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [dsaRows, aptRows, sqlRows] = await Promise.all([
      DsaProgress.find({ userId, bookmarked: true }).sort({ updatedAt: -1 }).lean(),
      AptitudeProgress.find({ userId, bookmarked: true }).sort({ updatedAt: -1 }).lean(),
      SqlProgress.find({ userId, 'savedQueries.0': { $exists: true } }).sort({ updatedAt: -1 }).lean()
    ]);

    const dsaSlugs = dsaRows.map((d) => d.problemSlug);
    const dsaProbs = dsaSlugs.length
      ? await CodingProblem.find({ slug: { $in: dsaSlugs } }).select('slug title difficulty primaryTopic').lean()
      : [];
    const dsaMap = new Map(dsaProbs.map((p) => [p.slug, p]));

    const dsa = dsaRows.map((r) => {
      const p = dsaMap.get(r.problemSlug);
      return {
        kind: 'dsa',
        slug: r.problemSlug,
        title: p?.title || r.problemSlug,
        difficulty: p?.difficulty || '',
        topic: p?.primaryTopic || 'DSA',
        status: r.status,
        url: `/dsa/${r.problemSlug}`,
        updatedAt: r.updatedAt
      };
    });

    const aptitude = aptRows.map((r) => {
      const q = APTITUDE_MAP.get(r.questionSlug);
      return {
        kind: 'aptitude',
        slug: r.questionSlug,
        title: q?.question ? q.question.slice(0, 110) + (q.question.length > 110 ? '…' : '') : r.questionSlug,
        difficulty: q?.difficulty || '',
        topic: r.topic || q?.topic || r.section,
        section: r.section,
        status: r.isSolved ? 'solved' : 'attempted',
        url: `/aptitude/${r.section}?topic=${encodeURIComponent(r.topic || '')}`,
        updatedAt: r.updatedAt
      };
    });

    const sql = [];
    for (const r of sqlRows) {
      const prob = SQL_MAP.get(r.problemSlug);
      for (const sq of r.savedQueries || []) {
        sql.push({
          kind: 'sql',
          slug: r.problemSlug,
          queryId: String(sq._id),
          label: sq.label,
          sql: sq.sql,
          title: prob?.title || r.problemSlug,
          topic: prob?.topic || 'SQL',
          url: `/sql/${r.problemSlug}`,
          updatedAt: sq.savedAt || r.updatedAt
        });
      }
    }

    return res.status(200).json({ status: 'success', data: { dsa, aptitude, sql } });
  } catch (error) {
    next(error);
  }
};

export const removeBookmark = async (req, res, next) => {
  try {
    const { kind, slug } = req.params;
    const userId = req.user._id;
    if (kind === 'dsa') {
      const updated = await DsaProgress.findOneAndUpdate(
        { userId, problemSlug: slug },
        { $set: { bookmarked: false } },
        { new: true }
      );
      if (!updated) return res.status(404).json({ status: 'error', message: 'DSA bookmark not found.' });
      return res.status(200).json({ status: 'success', message: 'Bookmark removed.' });
    }
    if (kind === 'aptitude') {
      const updated = await AptitudeProgress.findOneAndUpdate(
        { userId, questionSlug: slug },
        { $set: { bookmarked: false } },
        { new: true }
      );
      if (!updated) return res.status(404).json({ status: 'error', message: 'Aptitude bookmark not found.' });
      return res.status(200).json({ status: 'success', message: 'Bookmark removed.' });
    }
    return res.status(400).json({ status: 'error', message: 'Unsupported bookmark kind.' });
  } catch (error) {
    next(error);
  }
};

/* ===========================
 * 5. SUBMISSION HISTORY
 * =========================== */
export const listSubmissions = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [dsaSubs, sqlRows, aptAttempts] = await Promise.all([
      DsaSubmission.find({ userId }).sort({ createdAt: -1 }).limit(50).lean(),
      SqlProgress.find({ userId, status: { $in: ['attempted', 'solved'] } }).sort({ updatedAt: -1 }).limit(30).lean(),
      AptitudeAttempt.find({ userId }).sort({ createdAt: -1 }).limit(30).lean()
    ]);

    return res.status(200).json({
      status: 'success',
      data: {
        dsa: dsaSubs.map((s) => ({
          id: String(s._id),
          problemSlug: s.problemSlug,
          problemTitle: s.problemTitle || s.problemSlug,
          difficulty: s.difficulty || '',
          language: s.language,
          verdict: s.verdict,
          testsPassed: s.testsPassed,
          totalTests: s.totalTests,
          runtimeMs: s.runtimeMs,
          createdAt: s.createdAt
        })),
        sql: sqlRows.map((r) => {
          const prob = SQL_MAP.get(r.problemSlug);
          return {
            slug: r.problemSlug,
            title: prob?.title || r.problemSlug,
            topic: prob?.topic || 'SQL',
            difficulty: prob?.difficulty || '',
            status: r.status,
            savedCount: r.savedQueries?.length || 0,
            updatedAt: r.lastCheckedAt || r.updatedAt
          };
        }),
        aptitude: aptAttempts.map((a) => ({
          id: String(a._id),
          section: a.section,
          topicFilter: a.topicFilter,
          status: a.status,
          score: a.score,
          totalQuestions: a.totalQuestions,
          accuracy: a.accuracy,
          elapsedSeconds: a.elapsedSeconds,
          createdAt: a.submittedAt || a.startedAt
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

/* ===========================
 * 6. LEARNING HISTORY
 * =========================== */
export const listLearningHistory = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [interviews, dsaSolved, sqlSolved, aptAttempts, prepHub] = await Promise.all([
      Interview.find({ userId, status: 'completed' }).sort({ completedAt: -1 }).limit(20).select('category difficulty finalScore targetRole completedAt updatedAt').lean(),
      DsaProgress.find({ userId, status: 'solved' }).sort({ solvedAt: -1, updatedAt: -1 }).limit(25).lean(),
      SqlProgress.find({ userId, status: 'solved' }).sort({ solvedAt: -1, updatedAt: -1 }).limit(25).lean(),
      AptitudeAttempt.find({ userId, status: 'completed' }).sort({ submittedAt: -1 }).limit(20).lean(),
      PrepHubProgress.findOne({ userId }).lean()
    ]);

    const dsaProbs = dsaSolved.length
      ? await CodingProblem.find({ slug: { $in: dsaSolved.map((d) => d.problemSlug) } }).select('slug title difficulty').lean()
      : [];
    const dsaMap = new Map(dsaProbs.map((p) => [p.slug, p]));

    const events = [];

    for (const i of interviews) {
      events.push({
        id: `int-${i._id}`,
        kind: 'interview',
        title: `${i.category} Mock Interview`,
        subtitle: `${i.difficulty} • Score: ${i.finalScore || 0}%`,
        url: `/interview/${i._id}/results`,
        timestamp: i.completedAt || i.updatedAt
      });
    }
    for (const d of dsaSolved) {
      const p = dsaMap.get(d.problemSlug);
      events.push({
        id: `dsa-${d.problemSlug}`,
        kind: 'dsa',
        title: `Solved DSA: ${p?.title || d.problemSlug}`,
        subtitle: p?.difficulty || 'DSA',
        url: `/dsa/${d.problemSlug}`,
        timestamp: d.solvedAt || d.updatedAt
      });
    }
    for (const s of sqlSolved) {
      const p = SQL_MAP.get(s.problemSlug);
      events.push({
        id: `sql-${s.problemSlug}`,
        kind: 'sql',
        title: `Solved SQL: ${p?.title || s.problemSlug}`,
        subtitle: p?.topic || 'SQL',
        url: `/sql/${s.problemSlug}`,
        timestamp: s.solvedAt || s.updatedAt
      });
    }
    for (const a of aptAttempts) {
      const secLabel = a.section ? a.section.charAt(0).toUpperCase() + a.section.slice(1) : 'Aptitude';
      events.push({
        id: `apt-${a._id}`,
        kind: 'aptitude',
        title: `Completed ${secLabel} Mock (${a.score}/${a.totalQuestions})`,
        subtitle: `${a.accuracy}% accuracy • ${a.topicFilter}`,
        url: `/aptitude/${a.section}?tab=analytics`,
        timestamp: a.submittedAt || a.startedAt
      });
    }
    for (const ct of prepHub?.completedTopics || []) {
      events.push({
        id: `hub-${ct.categoryId}-${ct.topicId}`,
        kind: 'prep_hub',
        title: `Completed Prep Hub Topic`,
        subtitle: `${ct.categoryId} • ${ct.topicId}`,
        url: `/prep-hub/${ct.categoryId}?topic=${encodeURIComponent(ct.topicId)}`,
        timestamp: ct.completedAt
      });
    }

    events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return res.status(200).json({
      status: 'success',
      data: {
        events: events.slice(0, 60)
      }
    });
  } catch (error) {
    next(error);
  }
};
