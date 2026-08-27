const Task = require('../models/Task');

/**
 * @route GET /api/tasks
 * @desc  Fetch all tasks (readable by any authenticated user)
 */
exports.getAllTasks = async (req, res, next) => {
  try {
    const { developer, status, fr } = req.query;
    const filter = {};
    if (developer) filter.assignedDeveloper = developer;
    if (status) filter.status = status;
    if (fr) filter.functionalRequirement = fr;

    const tasks = await Task.find(filter)
      .populate('assignedUserId', 'name email role devSlot')
      .sort({ assignedDeveloper: 1, createdAt: 1 });

    return res.status(200).json({ success: true, count: tasks.length, data: tasks });
  } catch (err) {
    next(err);
  }
};

/** @route GET /api/tasks/:id */
exports.getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).populate(
      'assignedUserId',
      'name email role devSlot'
    );
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    return res.status(200).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

/**
 * @route PATCH /api/tasks/:id/status
 * @desc  Protected by `protect` + `verifyTaskOwnership` in the route —
 *        req.task is already the verified, owned-or-admin document.
 */
exports.updateTaskStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = Task.STATUSES;

    if (!status || !allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `status must be one of: ${allowed.join(', ')}`,
      });
    }

    const task = req.task;
    task.status = status;
    await task.save();

    return res.status(200).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};

/** @route PATCH /api/tasks/:id/notes — owner/admin only, same gate as status */
exports.updateTaskNotes = async (req, res, next) => {
  try {
    const { notes } = req.body;
    const task = req.task;
    task.notes = typeof notes === 'string' ? notes.slice(0, 500) : task.notes;
    await task.save();
    return res.status(200).json({ success: true, data: task });
  } catch (err) {
    next(err);
  }
};
