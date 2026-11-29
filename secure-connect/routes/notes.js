const express = require('express');
const mongoose = require('mongoose');
const Note = require('../models/Note');
const { verifyToken } = require('../middleware/auth');
const appEvents = require('../events/appEvents');

const router = express.Router();
router.use(verifyToken); // every notes route is protected

// Loads a note and makes sure the logged-in user owns it
async function findOwnedNote(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ message: 'Invalid note id' });
    return null;
  }
  const note = await Note.findById(req.params.id);
  if (!note) {
    res.status(404).json({ message: 'Note not found' });
    return null;
  }
  if (note.owner.toString() !== req.user.id) {
    res.status(403).json({ message: 'You do not own this note' });
    return null;
  }
  return note;
}

// POST /api/notes
router.post('/', async (req, res, next) => {
  try {
    const { title, content } = req.body || {};
    if (!title || !content) {
      return res.status(400).json({ message: 'title and content are required' });
    }
    const note = await Note.create({ title, content, owner: req.user.id });
    appEvents.emit('note:created', note);
    res.status(201).json(note);
  } catch (err) {
    next(err);
  }
});

// GET /api/notes  (only the caller's notes)
router.get('/', async (req, res, next) => {
  try {
    const notes = await Note.find({ owner: req.user.id }).sort({ createdAt: 1 });
    res.json(notes);
  } catch (err) {
    next(err);
  }
});

// GET /api/notes/:id
router.get('/:id', async (req, res, next) => {
  try {
    const note = await findOwnedNote(req, res);
    if (note) res.json(note);
  } catch (err) {
    next(err);
  }
});

// PUT /api/notes/:id
router.put('/:id', async (req, res, next) => {
  try {
    const note = await findOwnedNote(req, res);
    if (!note) return;
    const { title, content } = req.body || {};
    if (title !== undefined) note.title = title;
    if (content !== undefined) note.content = content;
    await note.save();
    res.json(note);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/notes/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const note = await findOwnedNote(req, res);
    if (!note) return;
    await note.deleteOne();
    appEvents.emit('note:deleted', note);
    res.json({ message: 'Note deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
