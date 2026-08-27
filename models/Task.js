const mongoose = require('mongoose');

const DEVELOPERS = ['Dev 1', 'Dev 2', 'Dev 3', 'Dev 4'];
const STATUSES = ['Not Started', 'In Progress', 'PR Submitted', 'Merged to Dev Branch'];

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    fileName: { type: String, required: true, trim: true },
    module: { type: String, trim: true, default: '' }, // e.g. "server/models/"
    assignedDeveloper: {
      type: String,
      enum: { values: DEVELOPERS, message: '{VALUE} is not a valid developer slot' },
      required: true,
    },
    assignedUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: '{VALUE} is not a valid status' },
      default: 'Not Started',
    },
    functionalRequirement: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

taskSchema.index({ assignedDeveloper: 1, status: 1 });

taskSchema.statics.DEVELOPERS = DEVELOPERS;
taskSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('Task', taskSchema);
