const express = require('express');
const router = express.Router();

const {
  getAllTasks,
  getTaskById,
  updateTaskStatus,
  updateTaskNotes,
} = require('../controllers/taskController');

const verifyTaskOwnership = require('../middleware/verifyTaskOwnership');
const { protect } = require('../middleware/authMiddleware');

// Read: any authenticated user (whole team sees the board)
router.get('/', protect, getAllTasks);
router.get('/:id', protect, getTaskById);

// Write: auth THEN strict ownership/RBAC check, in that order
router.patch('/:id/status', protect, verifyTaskOwnership, updateTaskStatus);
router.patch('/:id/notes', protect, verifyTaskOwnership, updateTaskNotes);

module.exports = router;
