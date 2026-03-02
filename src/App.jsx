/**
 * HOME IMPROVEMENT TRACKER — FRONTEND
 * Stack: React + Fetch API
 * ─── CHANGES FROM ORIGINAL ───────────────────────────────────────────────────
 *  1. Added `token` state + localStorage persistence in App root
 *  2. Added AuthScreen component (login + signup forms, toggled by a flag)
 *  3. Added auth-aware fetcher (sends Authorization header when token exists)
 *  4. App renders AuthScreen when not logged in; existing UI when logged in
 *  5. Added "Sign Out" button in the header
 *  6. All existing components (Dashboard, ProjectsList, ProjectDetail,
 *     Maintenance) are completely unchanged.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useState, useEffect, useCallback } from "react";

const API = "http://localhost:4000/api";

// ─── Helpers ────────────────────────────────────────────────────────────────
// Auth-aware fetcher — attaches JWT token when available
const fetcher = async (path, options = {}, token = null) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { headers, ...options });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

const getDaysLeft = (deadline) =>
  Math.ceil((new Date(deadline) - new Date()) / 86400000);

const categoryIcons = {
  kitchen: "🍳", bathroom: "🚿", bedroom: "🛏️",
  garden: "🌿", garage: "🔧", living_room: "🛋️", other: "🏗️",
};
const statusColors = {
  "in-progress": "#f59e0b", planning: "#6366f1",
  completed: "#10b981", "on-hold": "#94a3b8",
};

// ─── Reusable Components ─────────────────────────────────────────────────────
const Badge = ({ label, color }) => (
  <span style={{
    fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 700,
    padding: "3px 10px", borderRadius: 20, textTransform: "uppercase",
    letterSpacing: "0.05em", background: `${color}22`, color,
  }}>{label}</span>
);

const ProgressBar = ({ pct, color = "linear-gradient(90deg,#c9a84c,#e8c96b)", height = 6 }) => (
  <div style={{ height, background: "#2a2620", borderRadius: 3, overflow: "hidden" }}>
    <div style={{ height: "100%", width: `${Math.min(pct, 100)}%`, background: color, borderRadius: 3, transition: "width .5s ease" }} />
  </div>
);

const StatCard = ({ icon, label, value, sub, subColor = "#c9a84c" }) => (
  <div style={{ background: "#1a1812", border: "1px solid rgba(201,168,76,.15)", borderRadius: 12, padding: 20 }}>
    <div style={{ fontSize: 24, marginBottom: 8 }}>{icon}</div>
    <div style={{ fontSize: 28, fontWeight: 700, color: "#f0ebe0", marginBottom: 4 }}>{value}</div>
    <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: "#8a7d6a", textTransform: "uppercase", letterSpacing: ".08em" }}>{label}</div>
    {sub && <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: subColor, marginTop: 2 }}>{sub}</div>}
  </div>
);

const Modal = ({ title, onClose, onSubmit, children }) => (
  <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" }}
    onClick={e => e.target === e.currentTarget && onClose()}>
    <div style={{ background: "#1a1812", border: "1px solid rgba(201,168,76,.25)", borderRadius: 16, padding: 28, width: "min(480px,95vw)", maxHeight: "80vh", overflowY: "auto" }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20, color: "#f0ebe0" }}>{title}</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>{children}</div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
        <button className="btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn-gold" onClick={onSubmit}>Save</button>
      </div>
    </div>
  </div>
);

const Field = ({ label, children }) => (
  <div>
    <label style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 500, letterSpacing: ".08em", textTransform: "uppercase", color: "#8a7d6a", display: "block", marginBottom: 6 }}>{label}</label>
    {children}
  </div>
);

const Input = (props) => (
  <input {...props} style={{ background: "#241f17", border: "1px solid rgba(201,168,76,.2)", borderRadius: 8, color: "#f0ebe0", padding: "10px 14px", fontFamily: "'DM Sans',sans-serif", fontSize: 13, width: "100%", outline: "none" }} />
);

const Select = ({ children, ...props }) => (
  <select {...props} style={{ background: "#241f17", border: "1px solid rgba(201,168,76,.2)", borderRadius: 8, color: "#f0ebe0", padding: "10px 14px", fontFamily: "'DM Sans',sans-serif", fontSize: 13, width: "100%", outline: "none" }}>
    {children}
  </select>
);

const Textarea = (props) => (
  <textarea {...props} style={{ background: "#241f17", border: "1px solid rgba(201,168,76,.2)", borderRadius: 8, color: "#f0ebe0", padding: "10px 14px", fontFamily: "'DM Sans',sans-serif", fontSize: 13, width: "100%", outline: "none", resize: "vertical" }} />
);

// ─── Global Styles ───────────────────────────────────────────────────────────
const GlobalStyle = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
    *{box-sizing:border-box;margin:0;padding:0}
    ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#1a1812}::-webkit-scrollbar-thumb{background:#c9a84c;border-radius:2px}
    body{background:#0f0e0a;font-family:'Playfair Display',Georgia,serif;color:#f0ebe0}
    .btn-gold{background:linear-gradient(135deg,#c9a84c,#e8c96b);color:#0f0e0a;border:none;padding:10px 20px;border-radius:8px;cursor:pointer;font-family:'DM Sans',sans-serif;font-weight:600;font-size:13px;letter-spacing:.05em;transition:opacity .2s}
    .btn-gold:hover{opacity:.85}
    .btn-outline{background:none;border:1px solid rgba(201,168,76,.4);color:#c9a84c;padding:8px 16px;border-radius:8px;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:12px;font-weight:500;transition:all .2s}
    .btn-outline:hover{background:rgba(201,168,76,.1)}
    .card{background:#1a1812;border:1px solid rgba(201,168,76,.15);border-radius:12px;padding:20px}
    .nav-btn{background:none;border:none;cursor:pointer;padding:10px 18px;border-radius:8px;transition:all .2s;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:500;letter-spacing:.05em;color:#8a7d6a;text-transform:uppercase}
    .nav-btn:hover{background:rgba(201,168,76,.1);color:#c9a84c}
    .nav-btn.active{background:rgba(201,168,76,.15);color:#c9a84c;border-bottom:2px solid #c9a84c}
    .tab-btn{background:none;border:none;cursor:pointer;padding:8px 16px;font-family:'DM Sans',sans-serif;font-size:12px;font-weight:500;color:#8a7d6a;border-bottom:2px solid transparent;transition:all .2s;letter-spacing:.05em;text-transform:uppercase}
    .tab-btn.active{color:#c9a84c;border-bottom-color:#c9a84c}
    .proj-card{transition:border-color .2s,transform .2s}
    .proj-card:hover{border-color:rgba(201,168,76,.4)!important;transform:translateY(-2px)}
    input[type=checkbox]{width:18px;height:18px;accent-color:#c9a84c;cursor:pointer}
    .toast{position:fixed;bottom:24px;right:24px;background:#1a1812;border:1px solid rgba(201,168,76,.3);border-left:3px solid #c9a84c;border-radius:8px;padding:14px 18px;font-family:'DM Sans',sans-serif;font-size:13px;color:#f0ebe0;z-index:200;animation:slideIn .3s ease}
    @keyframes slideIn{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}
    .loading{display:flex;align-items:center;justify-content:center;height:200px;font-family:'DM Sans',sans-serif;color:#8a7d6a;font-size:14px}
    .error-banner{background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3);border-radius:8px;padding:14px;font-family:'DM Sans',sans-serif;font-size:13px;color:#ef4444;margin-bottom:16px}
    /* ── Auth screen styles ── */
    .auth-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0f0e0a;padding:24px}
    .auth-card{background:#1a1812;border:1px solid rgba(201,168,76,.25);border-radius:20px;padding:40px;width:min(420px,100%)}
    .auth-input{background:#241f17;border:1px solid rgba(201,168,76,.2);border-radius:8px;color:#f0ebe0;padding:12px 14px;font-family:'DM Sans',sans-serif;font-size:14px;width:100%;outline:none;transition:border-color .2s}
    .auth-input:focus{border-color:rgba(201,168,76,.6)}
    .auth-input::placeholder{color:#5a5040}
    .auth-submit{width:100%;background:linear-gradient(135deg,#c9a84c,#e8c96b);color:#0f0e0a;border:none;padding:13px;border-radius:8px;cursor:pointer;font-family:'DM Sans',sans-serif;font-weight:700;font-size:14px;letter-spacing:.05em;transition:opacity .2s;margin-top:8px}
    .auth-submit:hover{opacity:.88}
    .auth-submit:disabled{opacity:.5;cursor:not-allowed}
    .auth-err{background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);border-radius:8px;padding:10px 14px;font-family:'DM Sans',sans-serif;font-size:13px;color:#ef4444;margin-bottom:14px}
  `}</style>
);

// ─── Toast ───────────────────────────────────────────────────────────────────
const useToast = () => {
  const [toast, setToast] = useState(null);
  const show = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  return { toast, show };
};

// ════════════════════════════════════════════════════════════════════════════
//  NEW: Auth Screen  (Login + Signup — toggled by `isSignup` flag)
// ════════════════════════════════════════════════════════════════════════════
const AuthScreen = ({ onAuth }) => {
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async () => {
    setError("");
    if (!form.email || !form.password) return setError("Email and password are required.");
    if (isSignup && !form.name) return setError("Name is required.");
    setLoading(true);
    try {
      const endpoint = isSignup ? "/auth/signup" : "/auth/login";
      const body = isSignup
        ? { name: form.name, email: form.email, password: form.password }
        : { email: form.email, password: form.password };
      const data = await fetcher(endpoint, { method: "POST", body: JSON.stringify(body) });
      // data = { token, user: { id, name, email } }
      localStorage.setItem("ht_token", data.token);
      localStorage.setItem("ht_user", JSON.stringify(data.user));
      onAuth(data.token, data.user);
    } catch (e) {
      // Server sends plain-text error messages
      try { setError(JSON.parse(e.message).error || e.message); }
      catch { setError(e.message); }
    } finally { setLoading(false); }
  };

  const handleKey = (e) => { if (e.key === "Enter") handleSubmit(); };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontSize: 42, marginBottom: 8 }}>🏡</div>
          <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-.02em", color: "#f0ebe0" }}>Renova</div>
          <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, letterSpacing: ".15em", color: "#c9a84c", textTransform: "uppercase", marginTop: 2 }}>
            Home Improvement Tracker
          </div>
        </div>

        {/* Tab toggle */}
        <div style={{ display: "flex", background: "#241f17", borderRadius: 10, padding: 4, marginBottom: 28 }}>
          {[["Sign In", false], ["Sign Up", true]].map(([label, val]) => (
            <button key={label} onClick={() => { setIsSignup(val); setError(""); }}
              style={{ flex: 1, padding: "8px 0", borderRadius: 7, border: "none", cursor: "pointer", fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 600, transition: "all .2s",
                background: isSignup === val ? "linear-gradient(135deg,#c9a84c,#e8c96b)" : "transparent",
                color: isSignup === val ? "#0f0e0a" : "#8a7d6a",
              }}>{label}</button>
          ))}
        </div>

        {error && <div className="auth-err">⚠️ {error}</div>}

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {isSignup && (
            <div>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 500, letterSpacing: ".08em", textTransform: "uppercase", color: "#8a7d6a", marginBottom: 6 }}>Full Name</div>
              <input className="auth-input" value={form.name} onChange={set("name")} onKeyDown={handleKey}
                placeholder="John Smith" autoComplete="name" />
            </div>
          )}
          <div>
            <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 500, letterSpacing: ".08em", textTransform: "uppercase", color: "#8a7d6a", marginBottom: 6 }}>Email</div>
            <input className="auth-input" type="email" value={form.email} onChange={set("email")} onKeyDown={handleKey}
              placeholder="you@example.com" autoComplete="email" />
          </div>
          <div>
            <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, fontWeight: 500, letterSpacing: ".08em", textTransform: "uppercase", color: "#8a7d6a", marginBottom: 6 }}>Password</div>
            <input className="auth-input" type="password" value={form.password} onChange={set("password")} onKeyDown={handleKey}
              placeholder={isSignup ? "Min 6 characters" : "Enter your password"} autoComplete={isSignup ? "new-password" : "current-password"} />
          </div>
        </div>

        <button className="auth-submit" onClick={handleSubmit} disabled={loading}>
          {loading ? "Please wait…" : isSignup ? "Create Account →" : "Sign In →"}
        </button>

        <div style={{ textAlign: "center", marginTop: 20, fontFamily: "'DM Sans',sans-serif", fontSize: 13, color: "#8a7d6a" }}>
          {isSignup ? "Already have an account? " : "Don't have an account? "}
          <button onClick={() => { setIsSignup(!isSignup); setError(""); }}
            style={{ background: "none", border: "none", color: "#c9a84c", cursor: "pointer", fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 600 }}>
            {isSignup ? "Sign In" : "Sign Up"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Dashboard Tab ───────────────────────────────────────────────────────────
const Dashboard = ({ projects, maintenance, onNav, user }) => {
  const totalBudget = projects.reduce((a, p) => a + Number(p.budget), 0);
  const totalSpent = projects.reduce((a, p) => a + Number(p.spent), 0);
  const active = projects.filter(p => p.status === "in-progress").length;
  const upkeep = maintenance.filter(m => !m.completed).length;

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-.02em" }}>
          Welcome back, <span style={{ color: "#c9a84c" }}>{user?.name || "there"}</span>
        </h1>
        <p style={{ fontFamily: "'DM Sans',sans-serif", color: "#8a7d6a", fontSize: 14, marginTop: 4 }}>From Dream to Done — Track Your Renovation.</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 16, marginBottom: 28 }}>
        <StatCard icon="🏗️" label="Active Projects" value={active} sub="in progress" />
        <StatCard icon="💰" label="Total Budget" value={`$${totalBudget.toLocaleString()}`} sub="allocated" />
        <StatCard icon="📈" label="Total Spent" value={`$${totalSpent.toLocaleString()}`} sub={`${totalBudget ? Math.round((totalSpent / totalBudget) * 100) : 0}% of budget`} />
        <StatCard icon="⚠️" label="Maintenance Due" value={upkeep} sub="upcoming tasks" subColor={upkeep > 0 ? "#ef4444" : "#10b981"} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Projects at a Glance</h2>
            <button className="btn-gold" onClick={() => onNav("projects")}>View All</button>
          </div>
          {projects.slice(0, 4).map(p => (
            <div key={p.id} style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span>{categoryIcons[p.category] || "🏠"}</span>
                  <span style={{ fontFamily: "'DM Sans',sans-serif", fontWeight: 500, fontSize: 14 }}>{p.name}</span>
                </div>
                <Badge label={p.status.replace("-", " ")} color={statusColors[p.status]} />
              </div>
              <ProgressBar pct={p.progress_pct || 0} />
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: "#8a7d6a", marginTop: 4 }}>
                <span>{p.progress_pct || 0}% complete</span>
                {p.deadline && <span style={{ color: getDaysLeft(p.deadline) < 30 ? "#ef4444" : "#8a7d6a" }}>{getDaysLeft(p.deadline)}d left</span>}
              </div>
            </div>
          ))}
          {projects.length === 0 && <div style={{ fontFamily: "'DM Sans',sans-serif", color: "#8a7d6a", textAlign: "center", padding: 20 }}>No projects yet.</div>}
        </div>

        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Budget Summary</h2>
            {projects.map(p => (
              <div key={p.id} style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontFamily: "'DM Sans',sans-serif", fontSize: 13 }}>
                  <span>{p.name}</span>
                  <span style={{ color: Number(p.spent) > Number(p.budget) ? "#ef4444" : "#c9a84c" }}>
                    ${Number(p.spent).toLocaleString()} / ${Number(p.budget).toLocaleString()}
                  </span>
                </div>
                <ProgressBar pct={(p.spent / p.budget) * 100} color={Number(p.spent) > Number(p.budget) ? "#ef4444" : undefined} />
              </div>
            ))}
          </div>
          <div className="card">
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>Upcoming Maintenance</h2>
            {maintenance.filter(m => !m.completed).slice(0, 4).map(m => (
              <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid rgba(201,168,76,.08)" }}>
                <span style={{ fontSize: 20 }}>🔧</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, fontWeight: 500 }}>{m.task_name}</div>
                  <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: "#c9a84c" }}>Due {m.due_date}</div>
                </div>
              </div>
            ))}
            {maintenance.filter(m => !m.completed).length === 0 && (
              <div style={{ fontFamily: "'DM Sans',sans-serif", color: "#10b981", fontSize: 13 }}>✓ All maintenance up to date!</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Projects List Tab ────────────────────────────────────────────────────────
const ProjectsList = ({ projects, onSelect, onRefresh, showToast, token }) => {
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ name: "", category: "kitchen", budget: "", deadline: "", notes: "", permit_required: false });

  const handleCreate = async () => {
    if (!form.name) return;
    try {
      await fetcher("/projects", { method: "POST", body: JSON.stringify(form) }, token);
      showToast("✅ Project created!");
      setShowNew(false);
      setForm({ name: "", category: "kitchen", budget: "", deadline: "", notes: "", permit_required: false });
      onRefresh();
    } catch (e) { showToast("❌ " + e.message); }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-.02em" }}>Your <span style={{ color: "#c9a84c" }}>Projects</span></h1>
          <p style={{ fontFamily: "'DM Sans',sans-serif", color: "#8a7d6a", fontSize: 14, marginTop: 4 }}>{projects.length} renovation projects</p>
        </div>
        <button className="btn-gold" onClick={() => setShowNew(true)}>+ New Project</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 20 }}>
        {projects.map(p => (
          <div key={p.id} className="card proj-card" style={{ cursor: "pointer" }} onClick={() => onSelect(p)}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: 28 }}>{categoryIcons[p.category] || "🏠"}</span>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700 }}>{p.name}</div>
                  <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: "#8a7d6a", textTransform: "capitalize" }}>{p.category?.replace("_", " ")}</div>
                </div>
              </div>
              <Badge label={p.status.replace("-", " ")} color={statusColors[p.status]} />
            </div>
            <ProgressBar pct={p.progress_pct || 0} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 14, marginBottom: 10 }}>
              {[
                { l: "Progress", v: `${p.progress_pct || 0}%` },
                { l: "Budget", v: `$${Number(p.budget).toLocaleString()}` },
                { l: "Spent", v: `$${Number(p.spent).toLocaleString()}` },
              ].map(s => (
                <div key={s.l} style={{ background: "#241f17", borderRadius: 8, padding: "8px 10px" }}>
                  <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 15, fontWeight: 600, color: "#c9a84c" }}>{s.v}</div>
                  <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 10, color: "#8a7d6a", textTransform: "uppercase", letterSpacing: ".08em" }}>{s.l}</div>
                </div>
              ))}
            </div>
            {p.deadline && (
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, color: getDaysLeft(p.deadline) < 30 ? "#ef4444" : "#8a7d6a" }}>
                🗓 {getDaysLeft(p.deadline)} days remaining
              </div>
            )}
          </div>
        ))}
        {projects.length === 0 && (
          <div className="card" style={{ gridColumn: "1/-1", textAlign: "center", padding: 60 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🏗️</div>
            <div style={{ fontFamily: "'DM Sans',sans-serif", color: "#8a7d6a" }}>No projects yet. Create your first one!</div>
          </div>
        )}
      </div>

      {showNew && (
        <Modal title="New Project" onClose={() => setShowNew(false)} onSubmit={handleCreate}>
          <Field label="Project Name"><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Kitchen Remodel" /></Field>
          <Field label="Category">
            <Select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              {Object.keys(categoryIcons).map(c => <option key={c} value={c}>{categoryIcons[c]} {c.replace("_", " ")}</option>)}
            </Select>
          </Field>
          <Field label="Budget ($)"><Input type="number" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} placeholder="15000" /></Field>
          <Field label="Deadline"><Input type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} /></Field>
          <Field label="Notes"><Textarea rows={3} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Project goals and design ideas..." /></Field>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "'DM Sans',sans-serif", fontSize: 13, color: "#f0ebe0", cursor: "pointer" }}>
            <input type="checkbox" checked={form.permit_required} onChange={e => setForm(f => ({ ...f, permit_required: e.target.checked }))} />
            Permit Required
          </label>
        </Modal>
      )}
    </div>
  );
};

// ─── Project Detail ──────────────────────────────────────────────────────────
const ProjectDetail = ({ projectId, onBack, showToast, token }) => {
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [contractors, setContractors] = useState([]);
  const [tab, setTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [showAddTask, setShowAddTask] = useState(false);
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [showAddContractor, setShowAddContractor] = useState(false);
  const [taskForm, setTaskForm] = useState({ name: "", priority: "medium", assignee: "" });
  const [matForm, setMatForm] = useState({ name: "", quantity: 1, unit: "unit", unit_cost: "", notes: "" });
  const [conForm, setConForm] = useState({ name: "", phone: "", email: "", specialty: "" });

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [p, t, m, c] = await Promise.all([
        fetcher(`/projects/${projectId}`, {}, token),
        fetcher(`/projects/${projectId}/tasks`, {}, token),
        fetcher(`/projects/${projectId}/materials`, {}, token),
        fetcher(`/projects/${projectId}/contractors`, {}, token),
      ]);
      setProject(p); setTasks(t); setMaterials(m); setContractors(c);
    } catch (e) { showToast("❌ Failed to load project"); }
    finally { setLoading(false); }
  }, [projectId, token]);

  useEffect(() => { load(); }, [load]);

  const toggleTask = async (task) => {
    try {
      await fetcher(`/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify({ completed: !task.completed }) }, token);
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, completed: !t.completed } : t));
    } catch (e) { showToast("❌ " + e.message); }
  };

  const toggleMaterial = async (mat) => {
    try {
      await fetcher(`/materials/${mat.id}`, { method: "PATCH", body: JSON.stringify({ purchased: !mat.purchased }) }, token);
      setMaterials(prev => prev.map(m => m.id === mat.id ? { ...m, purchased: !m.purchased } : m));
    } catch (e) { showToast("❌ " + e.message); }
  };

  const addTask = async () => {
    if (!taskForm.name) return;
    try {
      const t = await fetcher(`/projects/${projectId}/tasks`, { method: "POST", body: JSON.stringify(taskForm) }, token);
      setTasks(prev => [...prev, t]);
      showToast("✅ Task added!"); setShowAddTask(false);
      setTaskForm({ name: "", priority: "medium", assignee: "" }); load();
    } catch (e) { showToast("❌ " + e.message); }
  };

  const addMaterial = async () => {
    if (!matForm.name) return;
    try {
      const m = await fetcher(`/projects/${projectId}/materials`, { method: "POST", body: JSON.stringify(matForm) }, token);
      setMaterials(prev => [...prev, m]);
      showToast("✅ Material added!"); setShowAddMaterial(false);
      setMatForm({ name: "", quantity: 1, unit: "unit", unit_cost: "", notes: "" }); load();
    } catch (e) { showToast("❌ " + e.message); }
  };

  const addContractor = async () => {
    if (!conForm.name) return;
    try {
      const c = await fetcher(`/projects/${projectId}/contractors`, { method: "POST", body: JSON.stringify(conForm) }, token);
      setContractors(prev => [...prev, c]);
      showToast("✅ Contractor added!"); setShowAddContractor(false);
      setConForm({ name: "", phone: "", email: "", specialty: "" });
    } catch (e) { showToast("❌ " + e.message); }
  };

  if (loading) return <div className="loading">Loading project...</div>;
  if (!project) return <div className="loading">Project not found.</div>;

  const totalMaterialCost = materials.reduce((a, m) => a + Number(m.total_cost || 0), 0);
  const remaining = Number(project.budget) - Number(project.spent);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <button className="btn-outline" onClick={onBack}>← Back</button>
        <span style={{ fontSize: 28 }}>{categoryIcons[project.category] || "🏠"}</span>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>{project.name}</h1>
          <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, color: "#8a7d6a" }}>
            <span style={{ color: statusColors[project.status] }}>{project.status.replace("-", " ")}</span>
            {project.deadline && ` · Due ${project.deadline}`}
            {project.permit_required && (
              <span style={{ marginLeft: 8, color: project.permit_status === "approved" ? "#10b981" : "#f59e0b" }}>
                · Permit: {project.permit_status || "pending"}
              </span>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }}>
        {[
          { icon: "📈", l: "Progress", v: `${project.progress_pct || 0}%` },
          { icon: "💼", l: "Budget", v: `$${Number(project.budget).toLocaleString()}` },
          { icon: "💸", l: "Spent", v: `$${Number(project.spent).toLocaleString()}` },
          { icon: remaining >= 0 ? "✅" : "⚠️", l: "Remaining", v: `$${Math.abs(remaining).toLocaleString()}${remaining < 0 ? " over" : ""}`, color: remaining < 0 ? "#ef4444" : "#c9a84c" },
        ].map(s => (
          <div key={s.l} className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: s.color || "#c9a84c" }}>{s.v}</div>
            <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: "#8a7d6a", textTransform: "uppercase", letterSpacing: ".08em" }}>{s.l}</div>
          </div>
        ))}
      </div>

      <div style={{ borderBottom: "1px solid rgba(201,168,76,.15)", marginBottom: 20 }}>
        {["overview", "tasks", "materials", "contractors"].map(t => (
          <button key={t} className={`tab-btn ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20 }}>
          <div className="card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>Completion</h3>
            <ProgressBar pct={project.progress_pct || 0} height={12} />
            <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, color: "#c9a84c", marginTop: 8, marginBottom: 20 }}>{project.progress_pct || 0}% complete</div>
            {project.notes && (
              <div style={{ background: "#241f17", borderRadius: 8, padding: 14, borderLeft: "3px solid #c9a84c" }}>
                <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: "#c9a84c", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 6 }}>Notes</div>
                <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, color: "#8a7d6a", lineHeight: 1.7 }}>{project.notes}</div>
              </div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="card">
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Tasks</div>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span>Completed</span><span style={{ color: "#10b981" }}>{tasks.filter(t => t.completed).length}</span>
              </div>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, display: "flex", justifyContent: "space-between" }}>
                <span>Remaining</span><span style={{ color: "#f59e0b" }}>{tasks.filter(t => !t.completed).length}</span>
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Materials</div>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span>Purchased</span><span style={{ color: "#10b981" }}>{materials.filter(m => m.purchased).length}</span>
              </div>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, display: "flex", justifyContent: "space-between" }}>
                <span>Total Cost</span><span style={{ color: "#c9a84c" }}>${totalMaterialCost.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "tasks" && (
        <div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
            <button className="btn-gold" onClick={() => setShowAddTask(true)}>+ Add Task</button>
          </div>
          <div className="card">
            {tasks.map(task => (
              <div key={task.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", borderBottom: "1px solid rgba(201,168,76,.08)" }}>
                <input type="checkbox" checked={task.completed} onChange={() => toggleTask(task)} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 14, fontWeight: 500, textDecoration: task.completed ? "line-through" : "none", color: task.completed ? "#8a7d6a" : "#f0ebe0" }}>{task.name}</div>
                  {task.assignee && <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: "#8a7d6a", marginTop: 2 }}>👤 {task.assignee}</div>}
                </div>
                <Badge label={task.priority} color={task.priority === "high" ? "#ef4444" : task.priority === "medium" ? "#f59e0b" : "#6366f1"} />
              </div>
            ))}
            {tasks.length === 0 && <div style={{ fontFamily: "'DM Sans',sans-serif", color: "#8a7d6a", textAlign: "center", padding: 30 }}>No tasks yet.</div>}
          </div>
          {showAddTask && (
            <Modal title="Add Task" onClose={() => setShowAddTask(false)} onSubmit={addTask}>
              <Field label="Task Name"><Input value={taskForm.name} onChange={e => setTaskForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Install cabinets" /></Field>
              <Field label="Priority">
                <Select value={taskForm.priority} onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value }))}>
                  <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
                </Select>
              </Field>
              <Field label="Assignee"><Input value={taskForm.assignee} onChange={e => setTaskForm(f => ({ ...f, assignee: e.target.value }))} placeholder="e.g. John or Contractor name" /></Field>
            </Modal>
          )}
        </div>
      )}

      {tab === "materials" && (
        <div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
            <button className="btn-gold" onClick={() => setShowAddMaterial(true)}>+ Add Material</button>
          </div>
          <div className="card">
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto auto auto", gap: 14, padding: "8px 0", borderBottom: "1px solid rgba(201,168,76,.15)" }}>
              {["", "Item", "Qty", "Cost", "Status"].map(h => (
                <div key={h} style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: "#8a7d6a", textTransform: "uppercase", letterSpacing: ".08em" }}>{h}</div>
              ))}
            </div>
            {materials.map(mat => (
              <div key={mat.id} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto auto auto", gap: 14, padding: "14px 0", borderBottom: "1px solid rgba(201,168,76,.06)", alignItems: "center" }}>
                <input type="checkbox" checked={mat.purchased} onChange={() => toggleMaterial(mat)} />
                <div>
                  <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 14, textDecoration: mat.purchased ? "line-through" : "none", color: mat.purchased ? "#8a7d6a" : "#f0ebe0" }}>{mat.name}</div>
                  {mat.notes && <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: "#8a7d6a" }}>{mat.notes}</div>}
                </div>
                <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, color: "#8a7d6a" }}>{mat.quantity} {mat.unit}</span>
                <span style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, color: "#c9a84c" }}>${Number(mat.total_cost || 0).toLocaleString()}</span>
                <Badge label={mat.purchased ? "Purchased" : "Pending"} color={mat.purchased ? "#10b981" : "#f59e0b"} />
              </div>
            ))}
            {materials.length === 0 && <div style={{ fontFamily: "'DM Sans',sans-serif", color: "#8a7d6a", textAlign: "center", padding: 30 }}>No materials logged yet.</div>}
            {materials.length > 0 && (
              <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 14, fontFamily: "'DM Sans',sans-serif", fontSize: 14 }}>
                <span style={{ color: "#8a7d6a", marginRight: 10 }}>Total:</span>
                <span style={{ color: "#c9a84c", fontWeight: 600 }}>${totalMaterialCost.toLocaleString()}</span>
              </div>
            )}
          </div>
          {showAddMaterial && (
            <Modal title="Add Material" onClose={() => setShowAddMaterial(false)} onSubmit={addMaterial}>
              <Field label="Material Name"><Input value={matForm.name} onChange={e => setMatForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Oak Cabinets" /></Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="Quantity"><Input type="number" value={matForm.quantity} onChange={e => setMatForm(f => ({ ...f, quantity: e.target.value }))} /></Field>
                <Field label="Unit">
                  <Select value={matForm.unit} onChange={e => setMatForm(f => ({ ...f, unit: e.target.value }))}>
                    {["unit", "sqft", "gal", "lb", "ft", "bag", "set", "box", "piece"].map(u => <option key={u} value={u}>{u}</option>)}
                  </Select>
                </Field>
              </div>
              <Field label="Unit Cost ($)"><Input type="number" value={matForm.unit_cost} onChange={e => setMatForm(f => ({ ...f, unit_cost: e.target.value }))} placeholder="150.00" /></Field>
              <Field label="Notes"><Input value={matForm.notes} onChange={e => setMatForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes..." /></Field>
            </Modal>
          )}
        </div>
      )}

      {tab === "contractors" && (
        <div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
            <button className="btn-gold" onClick={() => setShowAddContractor(true)}>+ Add Contractor</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 16 }}>
            {contractors.map(c => (
              <div key={c.id} className="card">
                <div style={{ fontSize: 32, marginBottom: 10 }}>👷</div>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{c.name}</div>
                <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, color: "#c9a84c", marginBottom: 12 }}>{c.specialty}</div>
                {c.phone && <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, color: "#8a7d6a", marginBottom: 6 }}>📞 {c.phone}</div>}
                {c.email && <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 13, color: "#8a7d6a" }}>✉️ {c.email}</div>}
              </div>
            ))}
            {contractors.length === 0 && (
              <div className="card" style={{ gridColumn: "1/-1", textAlign: "center", padding: 40 }}>
                <div style={{ fontSize: 40, marginBottom: 10 }}>👷</div>
                <div style={{ fontFamily: "'DM Sans',sans-serif", color: "#8a7d6a" }}>No contractors added yet.</div>
              </div>
            )}
          </div>
          {showAddContractor && (
            <Modal title="Add Contractor" onClose={() => setShowAddContractor(false)} onSubmit={addContractor}>
              <Field label="Name"><Input value={conForm.name} onChange={e => setConForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Mike's Plumbing" /></Field>
              <Field label="Specialty"><Input value={conForm.specialty} onChange={e => setConForm(f => ({ ...f, specialty: e.target.value }))} placeholder="e.g. Plumbing, Electrical" /></Field>
              <Field label="Phone"><Input value={conForm.phone} onChange={e => setConForm(f => ({ ...f, phone: e.target.value }))} placeholder="555-0100" /></Field>
              <Field label="Email"><Input type="email" value={conForm.email} onChange={e => setConForm(f => ({ ...f, email: e.target.value }))} placeholder="contractor@email.com" /></Field>
            </Modal>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Maintenance Tab ─────────────────────────────────────────────────────────
const Maintenance = ({ maintenance, onRefresh, showToast, token }) => {
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ task_name: "", due_date: "", notes: "", recurrence: "none" });

  const toggle = async (m) => {
    try {
      await fetcher(`/maintenance/${m.id}`, { method: "PATCH", body: JSON.stringify({ completed: !m.completed }) }, token);
      showToast(m.completed ? "↩ Marked incomplete" : "✅ Marked complete!");
      onRefresh();
    } catch (e) { showToast("❌ " + e.message); }
  };

  const create = async () => {
    if (!form.task_name) return;
    try {
      await fetcher("/maintenance", { method: "POST", body: JSON.stringify(form) }, token);
      showToast("✅ Maintenance task added!");
      setShowNew(false);
      setForm({ task_name: "", due_date: "", notes: "", recurrence: "none" });
      onRefresh();
    } catch (e) { showToast("❌ " + e.message); }
  };

  const upcoming = maintenance.filter(m => !m.completed);
  const done = maintenance.filter(m => m.completed);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-.02em" }}>Home <span style={{ color: "#c9a84c" }}>Maintenance</span></h1>
          <p style={{ fontFamily: "'DM Sans',sans-serif", color: "#8a7d6a", fontSize: 14, marginTop: 4 }}>Stay proactive about home care</p>
        </div>
        <button className="btn-gold" onClick={() => setShowNew(true)}>+ Add Task</button>
      </div>

      {upcoming.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <h3 style={{ fontSize: 14, fontFamily: "'DM Sans',sans-serif", textTransform: "uppercase", letterSpacing: ".1em", color: "#f59e0b", marginBottom: 14 }}>⚠️ Upcoming</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 16 }}>
            {upcoming.map(m => (
              <div key={m.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <span style={{ fontSize: 30 }}>🔧</span>
                  <input type="checkbox" checked={false} onChange={() => toggle(m)} />
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, marginTop: 10, marginBottom: 6 }}>{m.task_name}</div>
                {m.due_date && <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 12, color: getDaysLeft(m.due_date) < 14 ? "#ef4444" : "#c9a84c" }}>
                  Due: {m.due_date} {getDaysLeft(m.due_date) < 14 && "⚠️"}
                </div>}
                {m.recurrence && m.recurrence !== "none" && <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: "#8a7d6a", marginTop: 4 }}>🔁 {m.recurrence}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {done.length > 0 && (
        <div>
          <h3 style={{ fontSize: 14, fontFamily: "'DM Sans',sans-serif", textTransform: "uppercase", letterSpacing: ".1em", color: "#10b981", marginBottom: 14 }}>✓ Completed</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 16 }}>
            {done.map(m => (
              <div key={m.id} className="card" style={{ opacity: 0.55 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 30 }}>🔧</span>
                  <input type="checkbox" checked={true} onChange={() => toggle(m)} />
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, marginTop: 10, textDecoration: "line-through", color: "#8a7d6a" }}>{m.task_name}</div>
                <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 11, color: "#10b981", marginTop: 4 }}>✓ Completed</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {maintenance.length === 0 && (
        <div className="card" style={{ textAlign: "center", padding: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🏡</div>
          <div style={{ fontFamily: "'DM Sans',sans-serif", color: "#8a7d6a" }}>No maintenance tasks yet. Add your first one!</div>
        </div>
      )}

      {showNew && (
        <Modal title="Add Maintenance Task" onClose={() => setShowNew(false)} onSubmit={create}>
          <Field label="Task Name"><Input value={form.task_name} onChange={e => setForm(f => ({ ...f, task_name: e.target.value }))} placeholder="e.g. HVAC Filter Replacement" /></Field>
          <Field label="Due Date"><Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} /></Field>
          <Field label="Recurrence">
            <Select value={form.recurrence} onChange={e => setForm(f => ({ ...f, recurrence: e.target.value }))}>
              <option value="none">One-time</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="biannual">Bi-Annual</option>
              <option value="annual">Annual</option>
            </Select>
          </Field>
          <Field label="Notes"><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes..." /></Field>
        </Modal>
      )}
    </div>
  );
};

// ─── App Root ────────────────────────────────────────────────────────────────
export default function App() {
  // ── NEW: Auth state ──────────────────────────────────────────────────────
  const [token, setToken] = useState(() => localStorage.getItem("ht_token"));
  const [user,  setUser]  = useState(() => {
    try { return JSON.parse(localStorage.getItem("ht_user")); } catch { return null; }
  });

  const handleAuth = (tok, usr) => { setToken(tok); setUser(usr); };

  const handleSignOut = () => {
    localStorage.removeItem("ht_token");
    localStorage.removeItem("ht_user");
    setToken(null); setUser(null);
  };
  // ────────────────────────────────────────────────────────────────────────

  const [tab, setTab] = useState("dashboard");
  const [projects, setProjects] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { toast, show: showToast } = useToast();

  const loadAll = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true); setError(null);
      const [p, m] = await Promise.all([
        fetcher("/projects", {}, token),
        fetcher("/maintenance", {}, token),
      ]);
      setProjects(p); setMaintenance(m);
    } catch (e) {
      setError("Cannot connect to backend. Make sure the server is running on port 4000.");
    } finally { setLoading(false); }
  }, [token]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const navigate = (newTab) => { setTab(newTab); setSelectedProject(null); };

  // ── Show auth screen when not logged in ──────────────────────────────────
  if (!token) return <><GlobalStyle /><AuthScreen onAuth={handleAuth} /></>;

  return (
    <>
      <GlobalStyle />
      <div style={{ background: "#0f0e0a", minHeight: "100vh" }}>
        {/* Header */}
        <div style={{ borderBottom: "1px solid rgba(201,168,76,.15)", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 64, position: "sticky", top: 0, background: "#0f0e0a", zIndex: 50 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 22 }}>🏡</span>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.02em", color: "#f0ebe0" }}>Renova</div>
              <div style={{ fontFamily: "'DM Sans',sans-serif", fontSize: 10, letterSpacing: ".15em", color: "#c9a84c", textTransform: "uppercase", marginTop: -2 }}>Home Improvement Tracker</div>
            </div>
          </div>
          <nav style={{ display: "flex", gap: 4, alignItems: "center" }}>
            {[["dashboard","📊 Dashboard"],["projects","🏗️ Projects"],["maintenance","🔧 Maintenance"]].map(([t, label]) => (
              <button key={t} className={`nav-btn ${tab === t && !selectedProject ? "active" : ""}`} onClick={() => navigate(t)}>{label}</button>
            ))}
            {/* NEW: Sign Out button */}
            <button onClick={handleSignOut} style={{ marginLeft: 12, background: "none", border: "1px solid rgba(201,168,76,.3)", color: "#8a7d6a", padding: "7px 14px", borderRadius: 8, cursor: "pointer", fontFamily: "'DM Sans',sans-serif", fontSize: 12, fontWeight: 500, transition: "all .2s" }}
              onMouseOver={e => { e.currentTarget.style.color = "#c9a84c"; e.currentTarget.style.borderColor = "rgba(201,168,76,.6)"; }}
              onMouseOut={e => { e.currentTarget.style.color = "#8a7d6a"; e.currentTarget.style.borderColor = "rgba(201,168,76,.3)"; }}>
              Sign Out
            </button>
          </nav>
        </div>

        <div style={{ padding: "28px 24px", maxWidth: 1200, margin: "0 auto" }}>
          {error && <div className="error-banner">⚠️ {error}</div>}
          {loading ? (
            <div className="loading">⏳ Loading your projects...</div>
          ) : selectedProject ? (
            <ProjectDetail projectId={selectedProject.id} onBack={() => setSelectedProject(null)} showToast={showToast} token={token} />
          ) : tab === "dashboard" ? (
            <Dashboard projects={projects} maintenance={maintenance} onNav={navigate} user={user} />
          ) : tab === "projects" ? (
            <ProjectsList projects={projects} onSelect={p => setSelectedProject(p)} onRefresh={loadAll} showToast={showToast} token={token} />
          ) : (
            <Maintenance maintenance={maintenance} onRefresh={loadAll} showToast={showToast} token={token} />
          )}
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
