const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Note = require('../models/Note');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { stats } = require('../events/listeners');

const router = express.Router();
router.use(verifyToken, authorizeRoles('admin')); // RBAC: admin only

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    res.json(await User.find().select('-password'));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid user id' });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    await Note.deleteMany({ owner: user._id });
    res.json({ message: 'User and their notes deleted' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/stats  (values collected by EventEmitter listeners)
router.get('/stats', (req, res) => res.json(stats));

module.exports = router;
