const mongoose = require('mongoose');
const Task = require('../models/Task');

/**
 * verifyTaskOwnership
 * -------------------
 * Strict resource-ownership guard: a task may only be mutated by the
 * developer it is assigned to, or by an Admin. Everyone else — including
 * other logged-in developers — gets HTTP 403.
 *
 * Runs AFTER `protect`, which populates req.user = { id, role, ... }.
 * Attaches the fetched task to req.task so the controller doesn't re-query.
 */
async function verifyTaskOwnership(req, res, next) {
  try {
    const { id: taskId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({ success: false, message: 'Invalid task id' });
    }

    if (!req.user || !req.user.id) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const isOwner = task.assignedUserId.toString() === req.user.id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: `Access Denied: this task is owned by ${task.assignedDeveloper}. Only the assigned developer or an admin can update it.`,
      });
    }

    req.task = task;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = verifyTaskOwnership;
