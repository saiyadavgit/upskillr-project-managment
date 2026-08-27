/**
 * seedTasks.js
 * ------------
 * Seeds 4 developer accounts and every file from UpSkillr_Implementation_Plan.docx
 * (Section 1: role table, Section 3: FR table, Section 4: file architecture).
 *
 * Run:
 *   npm run seed          # idempotent — skips files/users that already exist
 *   npm run seed:fresh    # wipes the Task collection first, then seeds
 */

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');

const isFresh = process.argv.includes('--fresh');

// Login with any of these to try each role (password is the same for all: "Password123!")
const DEV_USERS = [
  { devSlot: 'Dev 1', name: 'Developer One', email: 'dev1@upskillr.dev', password: 'Password123!', role: 'admin' },
  { devSlot: 'Dev 2', name: 'Developer Two', email: 'dev2@upskillr.dev', password: 'Password123!', role: 'instructor' },
  { devSlot: 'Dev 3', name: 'Developer Three', email: 'dev3@upskillr.dev', password: 'Password123!', role: 'instructor' },
  { devSlot: 'Dev 4', name: 'Developer Four', email: 'dev4@upskillr.dev', password: 'Password123!', role: 'learner' },
];

const TASKS = [
  // ---- Dev 1 — Backend Core & Auth Lead (FR-01, FR-02, FR-10) ----
  { title: 'Project & DB bootstrap', fileName: 'server.js', module: 'server/', slot: 'Dev 1', fr: '' },
  { title: 'MongoDB connection config', fileName: 'db.js', module: 'server/config/', slot: 'Dev 1', fr: '' },
  { title: 'User schema (auth + roles)', fileName: 'User.js', module: 'server/models/', slot: 'Dev 1', fr: 'FR-01' },
  { title: 'JWT auth + role middleware', fileName: 'authMiddleware.js', module: 'server/middleware/', slot: 'Dev 1', fr: 'FR-02' },
  { title: 'Global error handler', fileName: 'errorMiddleware.js', module: 'server/middleware/', slot: 'Dev 1', fr: '' },
  { title: 'Login/register logic', fileName: 'authController.js', module: 'server/controllers/', slot: 'Dev 1', fr: 'FR-01' },
  { title: 'Auth endpoints', fileName: 'authRoutes.js', module: 'server/routes/', slot: 'Dev 1', fr: 'FR-01' },
  { title: 'Admin stats module', fileName: 'adminController.js', module: 'server/controllers/', slot: 'Dev 1', fr: 'FR-10' },
  { title: 'Admin endpoints', fileName: 'adminRoutes.js', module: 'server/routes/', slot: 'Dev 1', fr: 'FR-10' },
  { title: 'Auth state/context provider', fileName: 'AuthContext.jsx', module: 'client/src/context/', slot: 'Dev 1', fr: 'FR-01' },
  { title: 'Login page', fileName: 'Login.jsx', module: 'client/src/pages/', slot: 'Dev 1', fr: 'FR-01' },
  { title: 'Register page', fileName: 'Register.jsx', module: 'client/src/pages/', slot: 'Dev 1', fr: 'FR-01' },
  { title: 'Admin dashboard UI', fileName: 'AdminDashboard.jsx', module: 'client/src/pages/', slot: 'Dev 1', fr: 'FR-10' },

  // ---- Dev 2 — Course & Lesson Module Lead (FR-03, FR-04) ----
  { title: 'Course schema (draft/published)', fileName: 'Course.js', module: 'server/models/', slot: 'Dev 2', fr: 'FR-03' },
  { title: 'Lesson schema (content/resources/quiz)', fileName: 'Lesson.js', module: 'server/models/', slot: 'Dev 2', fr: 'FR-04' },
  { title: 'Course CRUD + publish logic', fileName: 'courseController.js', module: 'server/controllers/', slot: 'Dev 2', fr: 'FR-03' },
  { title: 'Lesson/resource/quiz logic', fileName: 'lessonController.js', module: 'server/controllers/', slot: 'Dev 2', fr: 'FR-04' },
  { title: 'Course endpoints', fileName: 'courseRoutes.js', module: 'server/routes/', slot: 'Dev 2', fr: 'FR-03' },
  { title: 'Lesson endpoints', fileName: 'lessonRoutes.js', module: 'server/routes/', slot: 'Dev 2', fr: 'FR-04' },
  { title: 'Instructor dashboard UI', fileName: 'InstructorDashboard.jsx', module: 'client/src/pages/', slot: 'Dev 2', fr: 'FR-03' },
  { title: 'Course/lesson editor UI', fileName: 'CourseEditor.jsx', module: 'client/src/pages/', slot: 'Dev 2', fr: 'FR-04' },

  // ---- Dev 3 — Enrollment & Progress Lead (FR-06, FR-07, FR-08, FR-09) ----
  { title: 'Enrollment schema', fileName: 'Enrollment.js', module: 'server/models/', slot: 'Dev 3', fr: 'FR-06' },
  { title: '1-click enroll + progress calc', fileName: 'enrollmentController.js', module: 'server/controllers/', slot: 'Dev 3', fr: 'FR-07' },
  { title: 'Enrollment endpoints', fileName: 'enrollmentRoutes.js', module: 'server/routes/', slot: 'Dev 3', fr: 'FR-06' },
  { title: 'Learner dashboard (progress bars/badges)', fileName: 'LearnerDashboard.jsx', module: 'client/src/pages/', slot: 'Dev 3', fr: 'FR-08' },
  { title: 'Lesson playback + completion UI', fileName: 'LearningPlayer.jsx', module: 'client/src/pages/', slot: 'Dev 3', fr: 'FR-07' },
  { title: 'Quiz assessment component', fileName: 'AssessmentQuiz.jsx', module: 'client/src/components/', slot: 'Dev 3', fr: 'FR-04' },
  { title: 'Rating/review modal', fileName: 'RatingModal.jsx', module: 'client/src/components/', slot: 'Dev 3', fr: 'FR-09' },

  // ---- Dev 4 — Frontend UI/UX Integrator (FR-05, FR-11) ----
  { title: 'Glassmorphism/dark-mode design system', fileName: 'index.css', module: 'client/src/', slot: 'Dev 4', fr: 'FR-11' },
  { title: 'Axios API client wrapper', fileName: 'api.js', module: 'client/src/services/', slot: 'Dev 4', fr: '' },
  { title: 'Global navbar', fileName: 'Navbar.jsx', module: 'client/src/components/', slot: 'Dev 4', fr: 'FR-11' },
  { title: 'Global footer', fileName: 'Footer.jsx', module: 'client/src/components/', slot: 'Dev 4', fr: 'FR-11' },
  { title: 'Route guard', fileName: 'ProtectedRoute.jsx', module: 'client/src/components/', slot: 'Dev 4', fr: 'FR-02' },
  { title: 'Course card component', fileName: 'CourseCard.jsx', module: 'client/src/components/', slot: 'Dev 4', fr: 'FR-05' },
  { title: 'Landing page', fileName: 'Home.jsx', module: 'client/src/pages/', slot: 'Dev 4', fr: 'FR-11' },
  { title: 'Searchable/filterable course catalog', fileName: 'CourseCatalog.jsx', module: 'client/src/pages/', slot: 'Dev 4', fr: 'FR-05' },
  { title: 'Course detail page', fileName: 'CourseDetail.jsx', module: 'client/src/pages/', slot: 'Dev 4', fr: 'FR-05' },
  { title: 'App shell & routing', fileName: 'App.jsx', module: 'client/src/', slot: 'Dev 4', fr: 'FR-11' },
];

async function seed() {
  await connectDB();

  if (isFresh) {
    await Task.deleteMany({});
    console.log('Cleared existing tasks (--fresh)');
  }

  const slotToUserId = {};

  for (const dev of DEV_USERS) {
    let user = await User.findOne({ email: dev.email });
    if (!user) {
      user = await User.create(dev);
      console.log(`Created user ${dev.devSlot} -> ${dev.email} (password: ${dev.password})`);
    } else {
      console.log(`Found existing user for ${dev.devSlot} -> ${dev.email}`);
    }
    slotToUserId[dev.devSlot] = user._id;
  }

  const toInsert = [];
  for (const t of TASKS) {
    const exists = await Task.findOne({ fileName: t.fileName, assignedDeveloper: t.slot });
    if (exists) continue;
    toInsert.push({
      title: t.title,
      fileName: t.fileName,
      module: t.module,
      assignedDeveloper: t.slot,
      assignedUserId: slotToUserId[t.slot],
      functionalRequirement: t.fr,
      status: 'Not Started',
    });
  }

  if (toInsert.length) {
    await Task.insertMany(toInsert);
    console.log(`Inserted ${toInsert.length} tasks`);
  } else {
    console.log('No new tasks to insert — already seeded');
  }

  console.log(`Task collection now has ${await Task.countDocuments()} documents`);
  console.log('\nLogin credentials (all roles, password: Password123!):');
  DEV_USERS.forEach((d) => console.log(`  ${d.devSlot.padEnd(6)} ${d.email}  (${d.role})`));

  await mongoose.disconnect();
  console.log('\nDone.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
