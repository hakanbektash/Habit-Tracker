import { useState, useEffect, useCallback } from "react";

// ─── STORAGE HELPERS ────────────────────────────────────────────────────────
const KEYS = {
  habits: "tracker:habits",
  tasks: "tracker:tasks",
  completions: "tracker:completions",
  categories: "tracker:categories",
};

async function load(key) {
  try {
    const r = await window.storage.get(key);
    return r ? JSON.parse(r.value) : null;
  } catch { return null; }
}
async function save(key, value) {
  try { await window.storage.set(key, JSON.stringify(value)); } catch {}
}

// ─── UTILS ──────────────────────────────────────────────────────────────────
const today = () => new Date().toISOString().slice(0, 10);
const fmt = (d) => new Date(d).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
const fmtShort = (d) => new Date(d).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
const weekStart = (d = new Date()) => {
  const dt = new Date(d);
  const day = dt.getDay();
  const diff = dt.getDate() - (day === 0 ? 6 : day - 1);
  dt.setDate(diff);
  return dt.toISOString().slice(0, 10);
};
const addDays = (dateStr, n) => {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
const uid = () => Math.random().toString(36).slice(2, 9);

const DEFAULT_CATEGORIES = ["Sağlık", "Kariyer", "Öğrenme", "Kişisel", "Diğer"];
const CATEGORY_COLORS = {
  "Sağlık": "#22c55e",
  "Kariyer": "#3b82f6",
  "Öğrenme": "#f59e0b",
  "Kişisel": "#ec4899",
  "Diğer": "#94a3b8",
};
const catColor = (c) => CATEGORY_COLORS[c] || "#94a3b8";

// ─── ICONS ──────────────────────────────────────────────────────────────────
const Icon = ({ name, size = 16 }) => {
  const icons = {
    check: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
    plus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    trash: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>,
    calendar: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    chart: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
    repeat: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>,
    fire: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>,
    x: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    edit: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  };
  return icons[name] || null;
};

// ─── MAIN APP ───────────────────────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState("today"); // today | habits | analytics
  const [habits, setHabits] = useState([]);
  const [tasks, setTasks] = useState({});       // { "2024-01-15": [{id,text,category,done}] }
  const [completions, setCompletions] = useState({}); // { "habitId:date": true }
  const [categories] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(today());
  const [analyticsView, setAnalyticsView] = useState("weekly"); // weekly | monthly | categories

  // Load from storage
  useEffect(() => {
    (async () => {
      const [h, t, c] = await Promise.all([
        load(KEYS.habits), load(KEYS.tasks), load(KEYS.completions),
      ]);
      if (h) setHabits(h);
      if (t) setTasks(t);
      if (c) setCompletions(c);
      setLoading(false);
    })();
  }, []);

  // Persist
  useEffect(() => { if (!loading) save(KEYS.habits, habits); }, [habits, loading]);
  useEffect(() => { if (!loading) save(KEYS.tasks, tasks); }, [tasks, loading]);
  useEffect(() => { if (!loading) save(KEYS.completions, completions); }, [completions, loading]);

  // Habit completions
  const toggleHabit = useCallback((habitId, date = selectedDate) => {
    const key = `${habitId}:${date}`;
    setCompletions(prev => ({ ...prev, [key]: !prev[key] }));
  }, [selectedDate]);

  const isHabitDone = (habitId, date = selectedDate) => !!completions[`${habitId}:${date}`];

  // Daily tasks
  const dayTasks = tasks[selectedDate] || [];
  const addTask = (text, category) => {
    if (!text.trim()) return;
    const newTask = { id: uid(), text: text.trim(), category, done: false };
    setTasks(prev => ({
      ...prev,
      [selectedDate]: [...(prev[selectedDate] || []), newTask]
    }));
  };
  const toggleTask = (taskId) => {
    setTasks(prev => ({
      ...prev,
      [selectedDate]: (prev[selectedDate] || []).map(t =>
        t.id === taskId ? { ...t, done: !t.done } : t
      )
    }));
  };
  const deleteTask = (taskId) => {
    setTasks(prev => ({
      ...prev,
      [selectedDate]: (prev[selectedDate] || []).filter(t => t.id !== taskId)
    }));
  };

  // Streak calculation
  const getStreak = (habitId) => {
    let streak = 0;
    let d = today();
    while (true) {
      if (!completions[`${habitId}:${d}`]) {
        if (d === today() && !completions[`${habitId}:${today()}`]) { d = addDays(d, -1); continue; }
        break;
      }
      streak++;
      d = addDays(d, -1);
    }
    return streak;
  };

  // Daily progress
  const getDayProgress = (date = selectedDate) => {
    const totalHabits = habits.length;
    const doneHabits = habits.filter(h => completions[`${h.id}:${date}`]).length;
    const dayT = tasks[date] || [];
    const totalTasks = dayT.length;
    const doneTasks = dayT.filter(t => t.done).length;
    const total = totalHabits + totalTasks;
    const done = doneHabits + doneTasks;
    return { total, done, pct: total === 0 ? 0 : Math.round((done / total) * 100), totalHabits, doneHabits, totalTasks, doneTasks };
  };

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", fontFamily: "Georgia, serif", color: "#64748b" }}>
      Yükleniyor...
    </div>
  );

  return (
    <div style={{ fontFamily: "'Georgia', 'Times New Roman', serif", background: "#fafaf9", minHeight: "100vh", color: "#1c1917" }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        button { cursor: pointer; border: none; background: none; font-family: inherit; }
        input, select, textarea { font-family: inherit; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #d6d3d1; border-radius: 2px; }
        .nav-btn { padding: 8px 20px; border-radius: 2px; font-size: 13px; letter-spacing: 0.05em; transition: all 0.15s; color: #78716c; }
        .nav-btn:hover { color: #1c1917; }
        .nav-btn.active { color: #1c1917; border-bottom: 1.5px solid #1c1917; }
        .habit-row { display: flex; align-items: center; padding: 12px 0; border-bottom: 1px solid #f5f5f4; transition: opacity 0.2s; }
        .habit-row:last-child { border-bottom: none; }
        .check-btn { width: 22px; height: 22px; border-radius: 50%; border: 1.5px solid #d6d3d1 !important; display: flex; align-items: center; justify-content: center; transition: all 0.15s; flex-shrink: 0; }
        .check-btn.done { background: #1c1917 !important; border-color: #1c1917 !important; color: white; }
        .check-btn:hover:not(.done) { border-color: #78716c !important; }
        .add-input { border: none; border-bottom: 1px solid #e7e5e4; background: transparent; padding: 8px 0; width: 100%; font-size: 14px; color: #1c1917; outline: none; }
        .add-input::placeholder { color: #a8a29e; }
        .add-input:focus { border-bottom-color: #1c1917; }
        .cat-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .pill { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 100px; font-size: 11px; letter-spacing: 0.04em; }
        .card { background: white; border: 1px solid #e7e5e4; border-radius: 4px; padding: 24px; }
        .section-title { font-size: 11px; letter-spacing: 0.1em; color: #a8a29e; text-transform: uppercase; margin-bottom: 16px; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; z-index: 100; padding: 20px; }
        .modal { background: white; border-radius: 4px; padding: 32px; width: 100%; max-width: 420px; }
        .heat-cell { width: 28px; height: 28px; border-radius: 2px; display: flex; align-items: center; justify-content: center; font-size: 10px; cursor: pointer; transition: opacity 0.15s; }
        .heat-cell:hover { opacity: 0.8; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
        .fade-in { animation: fadeIn 0.2s ease; }
      `}</style>

      {/* Header */}
      <div style={{ borderBottom: "1px solid #e7e5e4", background: "white", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 700, margin: "0 auto", padding: "0 24px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 0 0" }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: "normal", letterSpacing: "-0.02em" }}>Gelişim Takibi</div>
              <div style={{ fontSize: 12, color: "#a8a29e", marginTop: 2 }}>{fmt(today())}</div>
            </div>
            <DayProgress progress={getDayProgress(today())} />
          </div>
          <nav style={{ display: "flex", gap: 4, marginTop: 8 }}>
            {[["today", "Bugün"], ["habits", "Alışkanlıklar"], ["analytics", "Analiz"]].map(([v, l]) => (
              <button key={v} className={`nav-btn ${view === v ? "active" : ""}`} onClick={() => setView(v)}>{l}</button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 700, margin: "0 auto", padding: "32px 24px" }} className="fade-in">
        {view === "today" && (
          <TodayView
            habits={habits}
            dayTasks={dayTasks}
            categories={categories}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            toggleHabit={toggleHabit}
            isHabitDone={isHabitDone}
            toggleTask={toggleTask}
            deleteTask={deleteTask}
            addTask={addTask}
            getStreak={getStreak}
            getDayProgress={getDayProgress}
          />
        )}
        {view === "habits" && (
          <HabitsView
            habits={habits}
            setHabits={setHabits}
            categories={categories}
            getStreak={getStreak}
            completions={completions}
          />
        )}
        {view === "analytics" && (
          <AnalyticsView
            habits={habits}
            tasks={tasks}
            completions={completions}
            analyticsView={analyticsView}
            setAnalyticsView={setAnalyticsView}
            categories={categories}
          />
        )}
      </div>
    </div>
  );
}

// ─── DAY PROGRESS RING ──────────────────────────────────────────────────────
function DayProgress({ progress }) {
  const r = 18, circ = 2 * Math.PI * r;
  const offset = circ - (progress.pct / 100) * circ;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ textAlign: "right" }}>
        <div style={{ fontSize: 20, fontWeight: "normal", letterSpacing: "-0.02em" }}>{progress.pct}%</div>
        <div style={{ fontSize: 11, color: "#a8a29e" }}>{progress.done}/{progress.total} tamamlandı</div>
      </div>
      <svg width={44} height={44} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={22} cy={22} r={r} fill="none" stroke="#f5f5f4" strokeWidth={2.5} />
        <circle cx={22} cy={22} r={r} fill="none" stroke="#1c1917" strokeWidth={2.5}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.4s ease" }} />
      </svg>
    </div>
  );
}

// ─── TODAY VIEW ─────────────────────────────────────────────────────────────
function TodayView({ habits, dayTasks, categories, selectedDate, setSelectedDate, toggleHabit, isHabitDone, toggleTask, deleteTask, addTask, getStreak, getDayProgress }) {
  const [newTask, setNewTask] = useState("");
  const [newCat, setNewCat] = useState("Kişisel");
  const isToday = selectedDate === today();
  const progress = getDayProgress(selectedDate);

  const handleAddTask = () => { addTask(newTask, newCat); setNewTask(""); };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
      {/* Date nav */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={() => setSelectedDate(addDays(selectedDate, -1))}
          style={{ width: 28, height: 28, border: "1px solid #e7e5e4", borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", color: "#78716c", fontSize: 16 }}>‹</button>
        <span style={{ fontSize: 14, color: isToday ? "#1c1917" : "#78716c", minWidth: 140, textAlign: "center" }}>
          {isToday ? "Bugün" : fmtShort(selectedDate)}
        </span>
        <button onClick={() => setSelectedDate(addDays(selectedDate, 1))} disabled={selectedDate >= today()}
          style={{ width: 28, height: 28, border: "1px solid #e7e5e4", borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", color: selectedDate >= today() ? "#d6d3d1" : "#78716c", fontSize: 16 }}>›</button>
        {!isToday && <button onClick={() => setSelectedDate(today())}
          style={{ fontSize: 11, color: "#a8a29e", border: "1px solid #e7e5e4", borderRadius: 2, padding: "4px 10px", letterSpacing: "0.04em" }}>Bugüne dön</button>}
      </div>

      {/* Progress bar */}
      {progress.total > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ height: 3, background: "#f5f5f4", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${progress.pct}%`, background: "#1c1917", borderRadius: 2, transition: "width 0.4s ease" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#a8a29e" }}>
            <span>Alışkanlıklar: {progress.doneHabits}/{progress.totalHabits}</span>
            <span>Görevler: {progress.doneTasks}/{progress.totalTasks}</span>
          </div>
        </div>
      )}

      {/* Habits section */}
      {habits.length > 0 && (
        <div className="card">
          <div className="section-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Icon name="repeat" size={12} />
            Günlük Alışkanlıklar
          </div>
          {habits.map(habit => {
            const done = isHabitDone(habit.id, selectedDate);
            const streak = getStreak(habit.id);
            return (
              <div key={habit.id} className="habit-row" style={{ opacity: done ? 0.6 : 1 }}>
                <button className={`check-btn ${done ? "done" : ""}`} onClick={() => toggleHabit(habit.id, selectedDate)}>
                  {done && <Icon name="check" size={12} />}
                </button>
                <div style={{ marginLeft: 14, flex: 1 }}>
                  <span style={{ fontSize: 14, textDecoration: done ? "line-through" : "none", color: done ? "#a8a29e" : "#1c1917" }}>{habit.name}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className="pill" style={{ background: catColor(habit.category) + "18", color: catColor(habit.category), fontFamily: "monospace" }}>
                    {habit.category}
                  </span>
                  {streak > 1 && (
                    <span style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 11, color: "#f59e0b" }}>
                      <Icon name="fire" size={12} />{streak}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Daily tasks */}
      <div className="card">
        <div className="section-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Icon name="calendar" size={12} />
          {isToday ? "Bugünün Görevleri" : `${fmtShort(selectedDate)} Görevleri`}
        </div>

        {dayTasks.length === 0 && !isToday && (
          <div style={{ fontSize: 13, color: "#a8a29e", padding: "16px 0" }}>Bu gün için görev eklenmemiş.</div>
        )}

        {dayTasks.map(task => (
          <div key={task.id} className="habit-row" style={{ opacity: task.done ? 0.5 : 1 }}>
            <button className={`check-btn ${task.done ? "done" : ""}`} onClick={() => toggleTask(task.id)}>
              {task.done && <Icon name="check" size={12} />}
            </button>
            <div style={{ marginLeft: 14, flex: 1 }}>
              <span style={{ fontSize: 14, textDecoration: task.done ? "line-through" : "none", color: task.done ? "#a8a29e" : "#1c1917" }}>{task.text}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="pill" style={{ background: catColor(task.category) + "18", color: catColor(task.category) }}>
                {task.category}
              </span>
              {isToday && (
                <button onClick={() => deleteTask(task.id)} style={{ color: "#d6d3d1", padding: 2 }} title="Sil">
                  <Icon name="trash" size={13} />
                </button>
              )}
            </div>
          </div>
        ))}

        {isToday && (
          <div style={{ display: "flex", gap: 10, marginTop: 16, alignItems: "flex-end" }}>
            <input className="add-input" value={newTask}
              onChange={e => setNewTask(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleAddTask()}
              placeholder="Yeni görev ekle..." />
            <select value={newCat} onChange={e => setNewCat(e.target.value)}
              style={{ border: "none", borderBottom: "1px solid #e7e5e4", background: "transparent", fontSize: 12, color: "#78716c", padding: "8px 0", outline: "none", cursor: "pointer" }}>
              {DEFAULT_CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <button onClick={handleAddTask}
              style={{ background: "#1c1917", color: "white", width: 30, height: 30, borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon name="plus" size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── HABITS MANAGEMENT ──────────────────────────────────────────────────────
function HabitsView({ habits, setHabits, categories, getStreak, completions }) {
  const [showModal, setShowModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [form, setForm] = useState({ name: "", category: "Sağlık", description: "" });

  const openAdd = () => { setForm({ name: "", category: "Sağlık", description: "" }); setEditingHabit(null); setShowModal(true); };
  const openEdit = (h) => { setForm({ name: h.name, category: h.category, description: h.description || "" }); setEditingHabit(h); setShowModal(true); };
  const saveHabit = () => {
    if (!form.name.trim()) return;
    if (editingHabit) {
      setHabits(prev => prev.map(h => h.id === editingHabit.id ? { ...h, ...form } : h));
    } else {
      setHabits(prev => [...prev, { id: uid(), ...form, createdAt: today() }]);
    }
    setShowModal(false);
  };
  const deleteHabit = (id) => setHabits(prev => prev.filter(h => h.id !== id));

  // Total completions for habit
  const totalDone = (habitId) => Object.keys(completions).filter(k => k.startsWith(`${habitId}:`)).length;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 15 }}>Alışkanlıklar</div>
          <div style={{ fontSize: 12, color: "#a8a29e", marginTop: 2 }}>{habits.length} aktif alışkanlık</div>
        </div>
        <button onClick={openAdd}
          style={{ display: "flex", alignItems: "center", gap: 6, background: "#1c1917", color: "white", padding: "8px 16px", borderRadius: 2, fontSize: 13 }}>
          <Icon name="plus" size={14} /> Yeni Alışkanlık
        </button>
      </div>

      {habits.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>🌱</div>
          <div style={{ fontSize: 14, color: "#78716c" }}>Henüz alışkanlık yok.</div>
          <div style={{ fontSize: 12, color: "#a8a29e", marginTop: 4 }}>İlk alışkanlığını ekleyerek başla.</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {habits.map(habit => {
            const streak = getStreak(habit.id);
            const total = totalDone(habit.id);
            return (
              <div key={habit.id} className="card" style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ width: 4, alignSelf: "stretch", background: catColor(habit.category), borderRadius: 2, flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, marginBottom: 4 }}>{habit.name}</div>
                  {habit.description && <div style={{ fontSize: 12, color: "#a8a29e", marginBottom: 6 }}>{habit.description}</div>}
                  <div style={{ display: "flex", gap: 12, fontSize: 11, color: "#a8a29e" }}>
                    <span className="pill" style={{ background: catColor(habit.category) + "18", color: catColor(habit.category) }}>{habit.category}</span>
                    <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                      <Icon name="fire" size={11} /> {streak} gün seri
                    </span>
                    <span>{total} toplam</span>
                    {habit.createdAt && <span>· {fmtShort(habit.createdAt)}'dan beri</span>}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => openEdit(habit)} style={{ color: "#a8a29e", padding: 6 }}><Icon name="edit" size={14} /></button>
                  <button onClick={() => deleteHabit(habit.id)} style={{ color: "#d6d3d1", padding: 6 }}><Icon name="trash" size={14} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal fade-in" onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 15 }}>{editingHabit ? "Alışkanlık Düzenle" : "Yeni Alışkanlık"}</div>
              <button onClick={() => setShowModal(false)} style={{ color: "#a8a29e" }}><Icon name="x" size={18} /></button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <div style={{ fontSize: 11, color: "#a8a29e", letterSpacing: "0.08em", marginBottom: 8 }}>ALIŞKANLIK ADI</div>
                <input className="add-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="ör. Her gün 30 dk egzersiz" autoFocus />
              </div>
              <div>
                <div style={{ fontSize: 11, color: "#a8a29e", letterSpacing: "0.08em", marginBottom: 8 }}>KATEGORİ</div>
                <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                  style={{ width: "100%", border: "none", borderBottom: "1px solid #e7e5e4", background: "transparent", padding: "8px 0", fontSize: 14, outline: "none", color: "#1c1917", cursor: "pointer" }}>
                  {DEFAULT_CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <div style={{ fontSize: 11, color: "#a8a29e", letterSpacing: "0.08em", marginBottom: 8 }}>AÇIKLAMA (İSTEĞE BAĞLI)</div>
                <input className="add-input" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Neden önemli?" />
              </div>
              <button onClick={saveHabit}
                style={{ background: "#1c1917", color: "white", padding: "12px", borderRadius: 2, fontSize: 14, marginTop: 8 }}>
                {editingHabit ? "Kaydet" : "Alışkanlık Ekle"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ANALYTICS VIEW ─────────────────────────────────────────────────────────
function AnalyticsView({ habits, tasks, completions, analyticsView, setAnalyticsView, categories }) {
  // Build last 7 days
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today(), -6 + i));
  // Build last 30 days
  const last30 = Array.from({ length: 30 }, (_, i) => addDays(today(), -29 + i));

  const getDayPct = (date) => {
    const totalH = habits.length;
    const doneH = habits.filter(h => completions[`${h.id}:${date}`]).length;
    const dayT = tasks[date] || [];
    const total = totalH + dayT.length;
    const done = doneH + dayT.filter(t => t.done).length;
    return total === 0 ? null : Math.round((done / total) * 100);
  };

  const heatColor = (pct) => {
    if (pct === null) return "#f5f5f4";
    if (pct === 0) return "#fee2e2";
    if (pct < 40) return "#fef3c7";
    if (pct < 70) return "#d1fae5";
    return "#1c1917";
  };
  const heatTextColor = (pct) => pct >= 70 ? "white" : "#78716c";

  // Category breakdown (last 30 days)
  const catStats = DEFAULT_CATEGORIES.map(cat => {
    const catHabits = habits.filter(h => h.category === cat);
    const catTaskDays = last30.flatMap(d => (tasks[d] || []).filter(t => t.category === cat));
    const doneHabits = catHabits.reduce((acc, h) => acc + last30.filter(d => completions[`${h.id}:${d}`]).length, 0);
    const totalHabits = catHabits.length * 30;
    const doneTasks = catTaskDays.filter(t => t.done).length;
    const totalTasks = catTaskDays.length;
    const total = totalHabits + totalTasks;
    const done = doneHabits + doneTasks;
    return { cat, done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
  }).filter(s => s.total > 0);

  // Weekly avg
  const weeklyData = Array.from({ length: 4 }, (_, wi) => {
    const start = addDays(today(), -(3 - wi) * 7 - 6);
    const days = Array.from({ length: 7 }, (_, di) => addDays(start, di));
    const pcts = days.map(getDayPct).filter(p => p !== null);
    const avg = pcts.length === 0 ? 0 : Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length);
    return { label: fmtShort(start) + " haftası", avg, days };
  });

  // Best streak per habit
  const getBestStreak = (habitId) => {
    const dates = Object.keys(completions)
      .filter(k => k.startsWith(`${habitId}:`))
      .map(k => k.split(":")[1])
      .sort();
    if (dates.length === 0) return 0;
    let best = 1, cur = 1;
    for (let i = 1; i < dates.length; i++) {
      const prev = new Date(dates[i - 1]);
      const curr = new Date(dates[i]);
      const diff = (curr - prev) / (1000 * 60 * 60 * 24);
      if (diff === 1) { cur++; best = Math.max(best, cur); }
      else cur = 1;
    }
    return best;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <div style={{ display: "flex", gap: 8 }}>
        {[["weekly", "Haftalık"], ["monthly", "Aylık"], ["categories", "Kategoriler"]].map(([v, l]) => (
          <button key={v} onClick={() => setAnalyticsView(v)}
            style={{ padding: "6px 16px", borderRadius: 2, fontSize: 13, background: analyticsView === v ? "#1c1917" : "transparent", color: analyticsView === v ? "white" : "#78716c", border: "1px solid", borderColor: analyticsView === v ? "#1c1917" : "#e7e5e4", transition: "all 0.15s" }}>
            {l}
          </button>
        ))}
      </div>

      {analyticsView === "weekly" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Heat map */}
          <div className="card">
            <div className="section-title">Son 7 Gün — Isı Haritası</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {last7.map(d => {
                const pct = getDayPct(d);
                return (
                  <div key={d} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                    <div style={{ fontSize: 10, color: "#a8a29e" }}>{new Date(d).toLocaleDateString("tr-TR", { weekday: "short" })}</div>
                    <div className="heat-cell" style={{ background: heatColor(pct), color: heatTextColor(pct), fontFamily: "monospace", fontSize: 11 }}>
                      {pct !== null ? `${pct}` : "—"}
                    </div>
                    <div style={{ fontSize: 10, color: "#a8a29e" }}>{new Date(d).getDate()}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Weekly comparison */}
          <div className="card">
            <div className="section-title">4 Haftalık Ortalama</div>
            {weeklyData.map((wk, i) => (
              <div key={i} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6 }}>
                  <span style={{ color: "#78716c" }}>{wk.label}</span>
                  <span style={{ fontFamily: "monospace", color: "#1c1917" }}>%{wk.avg}</span>
                </div>
                <div style={{ height: 4, background: "#f5f5f4", borderRadius: 2 }}>
                  <div style={{ height: "100%", width: `${wk.avg}%`, background: i === 3 ? "#1c1917" : "#d6d3d1", borderRadius: 2, transition: "width 0.6s ease" }} />
                </div>
              </div>
            ))}
          </div>

          {/* Habit streaks */}
          {habits.length > 0 && (
            <div className="card">
              <div className="section-title">En İyi Seriler</div>
              {habits.sort((a, b) => getBestStreak(b.id) - getBestStreak(a.id)).map(h => {
                const best = getBestStreak(h.id);
                return (
                  <div key={h.id} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                    <div style={{ width: 3, height: 32, background: catColor(h.category), borderRadius: 2 }} />
                    <div style={{ flex: 1, fontSize: 13 }}>{h.name}</div>
                    <div style={{ display: "flex", align: "center", gap: 4, fontSize: 13, color: best >= 7 ? "#f59e0b" : "#a8a29e", fontFamily: "monospace" }}>
                      {best >= 7 && <Icon name="fire" size={13} />} {best} gün
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {analyticsView === "monthly" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div className="card">
            <div className="section-title">Son 30 Gün — Günlük İlerleme</div>
            <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
              {last30.map(d => {
                const pct = getDayPct(d);
                return (
                  <div key={d} title={`${fmtShort(d)}: %${pct ?? "veri yok"}`}
                    style={{ width: 18, height: 18, borderRadius: 2, background: heatColor(pct), cursor: "default" }} />
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 16, marginTop: 16, fontSize: 11, color: "#a8a29e", alignItems: "center" }}>
              {[["#fee2e2", "0%"], ["#fef3c7", "<40%"], ["#d1fae5", "<70%"], ["#1c1917", "≥70%"]].map(([bg, l]) => (
                <span key={l} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ width: 10, height: 10, background: bg, borderRadius: 1, display: "inline-block", border: bg === "#fafaf9" ? "1px solid #e7e5e4" : "none" }} />
                  {l}
                </span>
              ))}
            </div>
          </div>

          {/* Monthly stats */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            {[
              { label: "Ortalama Tamamlanma", value: (() => { const p = last30.map(getDayPct).filter(x => x !== null); return p.length ? `%${Math.round(p.reduce((a,b)=>a+b,0)/p.length)}` : "—"; })() },
              { label: "En İyi Gün", value: (() => { let best = -1, bestDay = null; last30.forEach(d => { const p = getDayPct(d); if (p !== null && p > best) { best = p; bestDay = d; } }); return bestDay ? fmtShort(bestDay) : "—"; })() },
              { label: "Aktif Gün", value: `${last30.filter(d => getDayPct(d) !== null && getDayPct(d) > 0).length}/30` },
            ].map(s => (
              <div key={s.label} className="card" style={{ textAlign: "center" }}>
                <div style={{ fontSize: 20, fontFamily: "monospace", marginBottom: 6 }}>{s.value}</div>
                <div style={{ fontSize: 11, color: "#a8a29e", letterSpacing: "0.04em" }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {analyticsView === "categories" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div className="card">
            <div className="section-title">Kategori Bazında (Son 30 Gün)</div>
            {catStats.length === 0 ? (
              <div style={{ fontSize: 13, color: "#a8a29e" }}>Henüz yeterli veri yok.</div>
            ) : catStats.sort((a, b) => b.pct - a.pct).map(s => (
              <div key={s.cat} style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, alignItems: "center" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: catColor(s.cat), display: "inline-block" }} />
                    {s.cat}
                  </span>
                  <span style={{ fontSize: 12, fontFamily: "monospace", color: "#1c1917" }}>%{s.pct} · {s.done}/{s.total}</span>
                </div>
                <div style={{ height: 5, background: "#f5f5f4", borderRadius: 3 }}>
                  <div style={{ height: "100%", width: `${s.pct}%`, background: catColor(s.cat), borderRadius: 3, transition: "width 0.6s ease", opacity: 0.85 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
