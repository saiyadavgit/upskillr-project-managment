# UpSkillr — Team Task Tracker (ready to run)

Self-contained MERN app: Express + MongoDB backend, real JWT auth, and a
React frontend that runs straight in the browser via Babel (no `npm run build`,
no separate client server — one process, one port).

Generated from `UpSkillr_Implementation_Plan.docx` (Sections 1, 3 & 4): the
seed data is every file in the Section 4 tree, tagged with its owning
developer and the FR it maps to in the Section 3 table.

## Run it

```bash
npm install
cp .env.example .env      # then edit JWT_SECRET and MONGO_URI if needed
npm run seed               # creates the 4 dev accounts + all tasks
npm start                  # http://localhost:5000
```

Needs a MongoDB instance reachable at `MONGO_URI` (local `mongod`, Docker, or
Atlas — any works, just point the URI at it).

## Log in

| Dev slot | Email | Role | Password |
|---|---|---|---|
| Dev 1 | dev1@upskillr.dev | admin | Password123! |
| Dev 2 | dev2@upskillr.dev | instructor | Password123! |
| Dev 3 | dev3@upskillr.dev | instructor | Password123! |
| Dev 4 | dev4@upskillr.dev | learner | Password123! |

Log in as Dev 2, for example: you can freely change status on Course/Lesson
tasks, but every other column shows the dropdown disabled with a 🔒 badge.
Log in as Dev 1 (admin) and everything is editable.

## Folder layout

```
upskillr-tracker/
  server.js                       Express entrypoint, serves API + frontend
  config/db.js                    Mongo connection
  models/User.js                  Auth user (bcrypt-hashed password)
  models/Task.js                  Task schema (4 status stages)
  middleware/authMiddleware.js    JWT verify -> req.user
  middleware/verifyTaskOwnership.js   403s any non-owner/non-admin write
  controllers/authController.js   login / me
  controllers/taskController.js   list / update status / update notes
  routes/authRoutes.js
  routes/taskRoutes.js
  seed/seedTasks.js               4 dev users + full file matrix from the SRS
  public/index.html               Loads React/Babel/axios from CDN + the
                                   whole frontend (auth, login, board, cards),
                                   inlined directly in a <script type="text/babel">
                                   block — no external file fetch, no build step
  public/app.jsx                  Same app code as a standalone file, kept for
                                   easier editing/diffing — not loaded by
                                   index.html directly (see note below)
  public/styles.css
  package.json
  .env.example
```

## How ownership is enforced

- **Server (the real boundary):** `PATCH /api/tasks/:id/status` runs
  `protect` (verifies the JWT) → `verifyTaskOwnership` (403 unless
  `req.user.id === task.assignedUserId` or `req.user.role === 'admin'`) →
  the controller. A non-owner can't get through even by editing the request
  directly.
- **Client (UX only):** `TaskCard` mirrors that same check to disable the
  dropdown and show the 🔒 badge before the request is ever sent — but it's
  just sugar, not the security boundary.

## Notes / next steps

- The frontend intentionally skips a build step (Babel Standalone transforms
  JSX in-browser) so the whole thing runs from one `npm start`. The app code
  is inlined directly into `public/index.html` rather than loaded via
  `<script src="/app.jsx">` — Babel Standalone has to `fetch()` an external
  script file before it can transform it, and that extra request is a common
  source of `Cannot use import statement outside a module` errors (wrong
  path, wrong `Content-Type`, or opening the HTML file via `file://` instead
  of through the running server). Inlining removes that failure mode
  entirely. If you edit the app, edit the `<script type="text/babel">` block
  in `index.html` directly — `public/app.jsx` is kept only as an easier-to-
  read copy of the same code for reference/diffing.
- **Always load the app via `http://localhost:5000` after `npm start`** —
  never by double-clicking `index.html` in a file browser. Opening it as
  `file://` breaks the CDN script loading and any relative API calls to
  `/api/...`.
- If you'd rather have a proper Vite build for the client later, the inlined
  script can be split into real component files and ported over largely
  as-is — the logic doesn't change, only the import/export syntax.
- This tracker is deliberately separate from UpSkillr's own Course/Lesson/
  Enrollment models — it only needs `User` for auth, so it can be dropped
  into the main repo without touching the LMS domain models at all.
