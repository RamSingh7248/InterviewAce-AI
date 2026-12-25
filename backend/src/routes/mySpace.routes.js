import express from 'express';
import authenticate from '../middleware/authenticate.js';
import {
  getMySpaceOverview,
  listNotes,
  createNote,
  updateNote,
  deleteNote,
  listSavedLists,
  createSavedList,
  updateSavedList,
  deleteSavedList,
  addSavedListItem,
  removeSavedListItem,
  listSnippets,
  createSnippet,
  updateSnippet,
  deleteSnippet,
  runSnippetCode,
  listBookmarks,
  removeBookmark,
  listSubmissions,
  listLearningHistory
} from '../controllers/mySpace.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/overview', getMySpaceOverview);

// Notes
router.get('/notes', listNotes);
router.post('/notes', createNote);
router.patch('/notes/:id', updateNote);
router.delete('/notes/:id', deleteNote);

// Saved Lists
router.get('/lists', listSavedLists);
router.post('/lists', createSavedList);
router.patch('/lists/:id', updateSavedList);
router.delete('/lists/:id', deleteSavedList);
router.post('/lists/:id/items', addSavedListItem);
router.delete('/lists/:id/items/:itemId', removeSavedListItem);

// CodeSpace & Online IDE
router.get('/snippets', listSnippets);
router.post('/snippets', createSnippet);
router.patch('/snippets/:id', updateSnippet);
router.delete('/snippets/:id', deleteSnippet);
router.post('/snippets/run', runSnippetCode);

// Aggregated Bookmarks, Submissions & Learning History
router.get('/bookmarks', listBookmarks);
router.delete('/bookmarks/:kind/:slug', removeBookmark);
router.get('/submissions', listSubmissions);
router.get('/learning-history', listLearningHistory);

export default router;
