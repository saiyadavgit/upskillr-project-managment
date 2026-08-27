const { useState, useEffect, useMemo, createContext, useContext } = React;

// ---------------------------------------------------------------------------
// API client
// ---------------------------------------------------------------------------
const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('upskillr_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ---------------------------------------------------------------------------
// Auth context
// ---------------------------------------------------------------------------
const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('upskillr_token');
    if (!token) {
      setCheckingSession(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('upskillr_token'))
      .finally(() => setCheckingSession(false));
  }, []);

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('upskillr_token', res.data.token);
    setUser(res.data.user);
  }

  function logout() {
    localStorage.removeItem('upskillr_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, checkingSession }}>
      {children}
    </AuthContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Login page
// ---------------------------------------------------------------------------
function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('dev1@upskillr.dev');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err?.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h1>UpSkillr Tracker</h1>
        <p className="sub">Sign in to view and update your assigned tasks.</p>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password123!"
              required
            />
          </div>
          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
          {error && <p className="login-error">{error}</p>}
        </form>

        <p className="login-hint">
          After running <code>npm run seed</code>, log in as any of:<br />
          <code>dev1@upskillr.dev</code> (admin) · <code>dev2@upskillr.dev</code> ·{' '}
          <code>dev3@upskillr.dev</code> · <code>dev4@upskillr.dev</code>
          <br />
          Password for all: <code>Password123!</code>
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// TaskCard — locks editing for non-owners, unlocks for owner or admin
// ---------------------------------------------------------------------------
const STATUS_STAGES = ['Not Started', 'In Progress', 'PR Submitted', 'Merged to Dev Branch'];

function statusClass(status) {
  return `status-pill status-${status.replace(/\s+/g, '-')}`;
}

function TaskCard({ task, currentUser, onStatusChange, onNotesChange }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState(task.notes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesError, setNotesError] = useState('');
  const [notesSaved, setNotesSaved] = useState(false);

  const isAdmin = currentUser?.role === 'admin';
  const ownerId = task.assignedUserId?._id || task.assignedUserId;
  const isOwner = currentUser?.id === ownerId;
  const canEdit = isOwner || isAdmin;

  async function handleChange(e) {
    const newStatus = e.target.value;
    setError('');
    setSaving(true);
    try {
      await onStatusChange(task._id, newStatus);
    } catch (err) {
      setError(err.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleNotesSave() {
    setNotesError('');
    setNotesSaved(false);
    setSavingNotes(true);
    try {
      await onNotesChange(task._id, notes);
      setNotesSaved(true);
    } catch (err) {
      setNotesError(err.message || 'Could not save notes');
    } finally {
      setSavingNotes(false);
    }
  }

  return (
    <div className={`card ${canEdit ? '' : 'locked'}`}>
      <div className="card-top">
        <div>
          <p className="card-title">{task.title}</p>
          <p className="card-file">
            {task.module}
            {task.fileName}
          </p>
        </div>
        {task.functionalRequirement && <span className="fr-tag">{task.functionalRequirement}</span>}
      </div>

      <div className="status-row">
        <span className={statusClass(task.status)}>{task.status}</span>
        {!canEdit && (
          <span className="lock-badge" title={`Owned by ${task.assignedDeveloper}`}>
            🔒 Read-only
          </span>
        )}
      </div>

      <select
        className="status-select"
        value={task.status}
        disabled={!canEdit || saving}
        onChange={handleChange}
        aria-label={`Update status for ${task.fileName}`}
      >
        {STATUS_STAGES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      {saving && <p className="hint">Saving…</p>}
      {error && <p className="error-text">{error}</p>}

      <div className="notes-field">
        <label htmlFor={`notes-${task._id}`} className="notes-label">
          Notes — what did you work on?
        </label>
        <textarea
          id={`notes-${task._id}`}
          className="notes-input"
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setNotesSaved(false);
          }}
          onBlur={() => {
            if (canEdit && notes !== (task.notes || '')) handleNotesSave();
          }}
          disabled={!canEdit || savingNotes}
          placeholder="Write about your work, blockers, or anything worth flagging…"
          maxLength={500}
          rows={3}
        />
        <div className="notes-meta">
          {canEdit && (
            <button
              type="button"
              className="btn notes-save-btn"
              onClick={handleNotesSave}
              disabled={savingNotes || notes === (task.notes || '')}
            >
              {savingNotes ? 'Saving…' : 'Save notes'}
            </button>
          )}
          {notesSaved && <span className="hint">Saved ✓</span>}
          {notesError && <span className="error-text">{notesError}</span>}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
const DEV_SLOTS = ['Dev 1', 'Dev 2', 'Dev 3', 'Dev 4'];

function Dashboard() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get('/tasks')
      .then((res) => {
        if (!cancelled) setTasks(res.data.data);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err?.response?.data?.message || 'Could not load tasks');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const tasksByDeveloper = useMemo(() => {
    const grouped = Object.fromEntries(DEV_SLOTS.map((d) => [d, []]));
    tasks.forEach((t) => {
      if (!grouped[t.assignedDeveloper]) grouped[t.assignedDeveloper] = [];
      grouped[t.assignedDeveloper].push(t);
    });
    return grouped;
  }, [tasks]);

  const progressByDeveloper = useMemo(() => {
    const out = {};
    DEV_SLOTS.forEach((slot) => {
      const list = tasksByDeveloper[slot] || [];
      const merged = list.filter((t) => t.status === 'Merged to Dev Branch').length;
      out[slot] = list.length ? Math.round((merged / list.length) * 100) : 0;
    });
    return out;
  }, [tasksByDeveloper]);

  async function handleStatusChange(taskId, newStatus) {
    const prev = tasks;
    setTasks((cur) => cur.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)));
    try {
      await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
    } catch (err) {
      setTasks(prev); // roll back on 403/validation failure
      throw new Error(err?.response?.data?.message || 'Could not update status');
    }
  }

  async function handleNotesChange(taskId, notes) {
    const prev = tasks;
    setTasks((cur) => cur.map((t) => (t._id === taskId ? { ...t, notes } : t)));
    try {
      await api.patch(`/tasks/${taskId}/notes`, { notes });
    } catch (err) {
      setTasks(prev); // roll back on 403/validation failure
      throw new Error(err?.response?.data?.message || 'Could not save notes');
    }
  }

  if (loading) return <div className="state-msg">Loading task board…</div>;
  if (loadError) return <div className="state-msg error-text">{loadError}</div>;

  return (
    <div className="app-shell">
      <header className="header">
        <div>
          <h1>UpSkillr — Team Task Tracker</h1>
          <p className="sub">
            Signed in as {user.name}
            {user.role === 'admin' && <span className="badge badge-admin" style={{ marginLeft: 8 }}>Admin — full edit access</span>}
          </p>
        </div>
        <button className="btn" onClick={logout}>Sign out</button>
      </header>

      <div className="board">
        {DEV_SLOTS.map((slot) => (
          <section key={slot}>
            <div className="column-head">
              <h2>{slot}</h2>
              <span>{progressByDeveloper[slot]}% merged</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressByDeveloper[slot]}%` }} />
            </div>
            <div className="task-list">
              {(tasksByDeveloper[slot] || []).map((task) => (
                <TaskCard key={task._id} task={task} currentUser={user} onStatusChange={handleStatusChange} onNotesChange={handleNotesChange} />
              ))}
              {(tasksByDeveloper[slot] || []).length === 0 && (
                <p className="empty">No tasks assigned yet.</p>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Root
// ---------------------------------------------------------------------------
function Root() {
  const { user, checkingSession } = useAuth();
  if (checkingSession) return <div className="state-msg">Loading…</div>;
  return user ? <Dashboard /> : <LoginPage />;
}

function App() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
