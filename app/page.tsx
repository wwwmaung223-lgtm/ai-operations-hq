"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity, ArrowUpRight, Bot, CheckCircle2, ChevronDown, CircleHelp,
  Command, FileImage, FolderGit2, Gauge, LayoutDashboard, LogOut, Menu,
  MessageSquareText, Paperclip, Plus, Search, ShieldCheck, Sparkles,
  Workflow, X, LoaderCircle
} from "lucide-react";

const API = "https://ai-team-live.myintaung7432.workers.dev";
type Agent = { id: string; agent_key: string; name: string; agent_role: string; status: string };
type Task = { id: string; title: string; description: string; status: string; priority: string; created_at: string };
type FeedEvent = { id: number; title: string; detail: string; status: "working" | "done" | "error" | "info" };

const workflow = [
  { title: "Understand the request", detail: "Interpret instructions and reference files", icon: MessageSquareText },
  { title: "Inspect the project", detail: "Review source, structure, and current behavior", icon: Search },
  { title: "Plan and execute", detail: "Delegate work and make isolated changes", icon: Workflow },
  { title: "Test and repair", detail: "Run checks, inspect browser, fix failures", icon: ShieldCheck },
  { title: "Save and report", detail: "Store evidence, artifacts, and decisions", icon: CheckCircle2 }
];

export default function Home() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [prompt, setPrompt] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [attached, setAttached] = useState<File[]>([]);
  const [notice, setNotice] = useState("Sign in to load your private AI workspace.");
  const [active, setActive] = useState("Overview");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [feed, setFeed] = useState<FeedEvent[]>([]);
  const [running, setRunning] = useState(false);
  const [collectiveStatus, setCollectiveStatus] = useState<{
    router:string;
    test:{success:boolean;provider:string;model:string;fallbackReason:string|null;attempts:{provider:string;available:boolean;error?:string;latencyMs?:number}[]};
    primary:{provider:string;model:string;available:boolean};
    freeProviders:{provider:string;mode:string;keyRequired:boolean;model:string;rateLimit:string;status:string}[];
    optionalProviders:{provider:string;configured:boolean;paidModelsBlocked:boolean}[];
    automaticPaidFallback:boolean;
    quotaPolicy:string;
  } | null>(null);
  const [collectiveError, setCollectiveError] = useState("");

  const api = useCallback(async (path: string, options: RequestInit = {}, authToken = token) => {
    const headers = new Headers(options.headers || {});
    if (authToken) headers.set("Authorization", "Bearer " + authToken);
    if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    const response = await fetch(API + path, { ...options, headers });
    const type = response.headers.get("content-type") || "";
    if (!response.ok) {
      const body = type.includes("json") ? await response.json().catch(() => ({})) : await response.text();
      throw new Error(typeof body === "string" ? body : body.error || body.message || "Request failed (" + response.status + ")");
    }
    return type.includes("json") ? response.json() : response;
  }, [token]);

  const refreshWorkspace = useCallback(async (authToken: string) => {
    const [user, team, history] = await Promise.all([
      api("/api/auth/user", {}, authToken),
      api("/api/agents", {}, authToken),
      api("/api/tasks", {}, authToken)
    ]);
    setUserEmail(user.email || "");
    setAgents(Array.isArray(team) ? team : []);
    setTasks(Array.isArray(history) ? history : []);
  }, [api]);

  useEffect(() => {
    if (!token) { setCollectiveStatus(null); setCollectiveError(""); return; }
    let cancelled = false;
    setCollectiveError("");
    api("/api/collective/status").then(data => { if (!cancelled) setCollectiveStatus(data); })
      .catch(error => { if (!cancelled) setCollectiveError(error instanceof Error ? error.message : "Live provider check failed"); });
    return () => { cancelled = true; };
  }, [token, api]);

  useEffect(() => {
    const saved = window.localStorage.getItem("ai-ops-session");
    if (!saved) return;
    setToken(saved);
    refreshWorkspace(saved).then(() => setNotice("Workspace connected. Your task history and specialist roster are loaded."))
      .catch(() => { window.localStorage.removeItem("ai-ops-session"); setToken(""); setNotice("Session expired. Please sign in again."); });
  }, [refreshWorkspace]);

  async function authenticate() {
    setAuthBusy(true); setAuthError("");
    try {
      const response = await fetch(API + (authMode === "login" ? "/api/auth/login" : "/api/auth/signup"), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.msg || data.error_description || data.error || "Authentication failed");
      if (!data.access_token) {
        setAuthError("Account request received. Check your email for confirmation, then sign in.");
        setAuthMode("login"); return;
      }
      window.localStorage.setItem("ai-ops-session", data.access_token);
      setToken(data.access_token);
      await refreshWorkspace(data.access_token);
      setNotice("Signed in. Private workspace data loaded from the Operations database.");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not sign in");
    } finally { setAuthBusy(false); }
  }

  async function signOut() {
    window.localStorage.removeItem("ai-ops-session");
    setToken(""); setUserEmail(""); setAgents([]); setTasks([]); setFeed([]);
    setNotice("Signed out. Your saved tasks remain in your private database.");
  }

  function addFiles(files: FileList | null) {
    if (!files) return;
    setAttached(current => [...current, ...Array.from(files)].slice(0, 8));
  }

  async function createTask() {
    const objective = prompt.trim();
    if (!objective || running || !token) return;
    setRunning(true); setFeed([]);
    setNotice("The AI Team is processing your instruction. Agent messages are streamed below.");
    try {
      const response = await fetch(API + "/api/run", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ objective })
      });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Task could not start");
      }
      if (!response.body) throw new Error("Streaming is not available in this browser");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let nextId = 0;
      const add = (title: string, detail: string, status: FeedEvent["status"] = "info") =>
        setFeed(items => [...items, { id: ++nextId, title, detail, status }]);
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n"); buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.trim()) continue;
          let event: any;
          try { event = JSON.parse(line); } catch { continue; }
          if (event.event === "team_started") add("Team started", "Task ID: " + event.task_id, "working");
          else if (event.event === "agent_started") add(event.agent?.name || "Agent started", "Step " + event.step + " · Working", "working");
          else if (event.event === "agent_completed") add("✓ " + (event.agent?.name || "Agent completed"), String(event.output || "Contribution saved"), "done");
          else if (event.event === "agent_failed") add("⚠ " + (event.agent?.name || "Agent failed"), String(event.error || "Agent error"), "error");
          else if (event.event === "handoff_saved") add("Handoff saved", String(event.from) + " → " + String(event.to), "done");
          else if (event.event === "handoff_save_failed") add("Handoff save warning", String(event.error), "error");
          else if (event.event === "design_started") add("Design preview requested", "The team is preparing its design output.", "working");
          else if (event.event === "final_report") add("Final report", String(event.report || event.output || ""), "done");
          else if (event.event === "design_saved") add("Design preview saved", String(event.title || "SVG preview") + " · " + String(event.aspect_ratio || ""), "done");
          else if (event.event === "artifact_saved") add("Final report saved", String(event.title || "Report") + " · Results Vault", "done");
          else if (event.event === "team_finished") add("Team finished", String(event.completed) + "/" + String(event.total) + " agents · Result saved: " + String(event.persisted), "done");
          else add(String(event.event || "Team update"), JSON.stringify(event).slice(0, 1200), "info");
        }
      }
      setPrompt(""); setAttached([]);
      await refreshWorkspace(token);
      setNotice("Agent workflow finished. Review the streamed outputs; code edits and browser tests are not implied unless explicitly evidenced.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Task failed");
      setFeed(items => [...items, { id: Date.now(), title: "Task stopped", detail: error instanceof Error ? error.message : "Unknown error", status: "error" }]);
    } finally { setRunning(false); }
  }

  const activeTasks = tasks.filter(task => ["queued", "in_progress", "review"].includes(task.status)).length;
  const completedTasks = tasks.filter(task => task.status === "completed").length;

  return (
    <main className="app-shell">
      {!token && <div className="auth"><form className="authbox" onSubmit={e => { e.preventDefault(); authenticate(); }}>
        <div className="brand-mark"><Command size={20}/></div><p className="auth-kicker">AI OPERATIONS HQ</p>
        <h2>{authMode === "login" ? "Welcome back." : "Create your owner account."}</h2>
        <p className="muted">Sign in to access your private workspace, AI team, and saved task history.</p>
        <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required placeholder="you@example.com"/></label>
        <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={authMode === "login" ? "current-password" : "new-password"} minLength={6} required placeholder="At least 6 characters"/></label>
        {authError && <p className="auth-error">{authError}</p>}
        <button className="primary-button auth-submit" disabled={authBusy}>{authBusy ? <LoaderCircle className="spin" size={16}/> : null}{authMode === "login" ? "Sign in" : "Create account"} <ArrowUpRight size={15}/></button>
        <button type="button" className="text-button auth-switch" onClick={() => {setAuthMode(authMode === "login" ? "signup" : "login");setAuthError("");}}>{authMode === "login" ? "New here? Create an account" : "Already have an account? Sign in"}</button>
        <p className="note">Protected by Supabase Auth and owner-scoped database policies.</p>
      </form></div>}
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><Command size={20}/></div><div><strong>OPERATIONS HQ</strong><span>AI WORKSPACE</span></div><button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
        <div className="workspace-switch"><div className="workspace-avatar">M</div><div><strong>Owner workspace</strong><span>{userEmail || "Personal HQ"}</span></div><ChevronDown size={15}/></div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="nav-list">{[["Overview",LayoutDashboard],["AI Team",Bot],["Tasks & workflows",Workflow],["Projects",FolderGit2],["Results Vault",FileImage]].map(([label,Icon])=>{const I=Icon as typeof LayoutDashboard;return <button key={label as string} className={`nav-item ${active===label?"active":""}`} onClick={()=>{setActive(label as string);setMenuOpen(false);}}><I size={17}/><span>{label as string}</span>{label==="Tasks & workflows"&&<span className="nav-count">{tasks.length}</span>}</button>;})}</nav>
        <div className="nav-label second-label">SYSTEM</div><nav className="nav-list"><button className={`nav-item ${active==="System health"?"active":""}`} onClick={()=>{setActive("System health");setMenuOpen(false);}}><Gauge size={17}/><span>System health</span></button><button className={`nav-item ${active==="Security & approvals"?"active":""}`} onClick={()=>{setActive("Security & approvals");setMenuOpen(false);}}><ShieldCheck size={17}/><span>Security & approvals</span></button></nav>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><div><strong>Owner-controlled</strong><span>Approval gates for sensitive actions.</span></div><ArrowUpRight size={15}/></div><div className="profile"><div className="profile-avatar">M</div><div><strong>{userEmail || "Workspace owner"}</strong><span>Administrator</span></div><button className="icon-button" onClick={signOut} aria-label="Sign out"><LogOut size={16}/></button></div></div>
      </aside>
      {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={()=>setMenuOpen(false)}/>}
      <section className="main-panel">
        <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={()=>setMenuOpen(true)} aria-label="Open menu"><Menu size={20}/></button><span className="breadcrumb">Workspace</span><span className="crumb-slash">/</span><strong>{active}</strong></div><div className="topbar-right"><div className="system-pill"><span className="status-dot"/>{token?"Session active":"Sign in required"}</div><button className="icon-button" aria-label="Search"><Search size={18}/></button><div className="top-avatar">M</div></div></header>
        <div className="content">
{active === "Overview" ? (
          <>
          <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR AI OPERATIONS CENTER</div><h1>Build with your <span>AI team.</span></h1><p>Give an instruction. Your team will plan, coordinate, and report.</p></div><div className="date-chip"><Activity size={15}/> Owner-controlled workspace</div></div>
          <section className="panel-card collective-card">
            <div className="panel-heading">
              <div><h3><Bot size={17}/> Global AI Collective</h3><p>Anonymous free AI routes are tried first. Only verified responses are marked active.</p></div>
              <span className={collectiveStatus?.test?.success ? "ready-tag" : "step-count"}>{collectiveStatus?.test?.success ? "LIVE TEST PASSED" : token ? "CHECKING" : "SIGN IN"}</span>
            </div>
            {collectiveError && <p className="github-message">Provider check failed: {collectiveError}</p>}
            <div className="collective-grid">
              <div><strong>{collectiveStatus?.test?.provider || "Waiting for owner sign-in"}</strong><span>{collectiveStatus?.test?.model || "No model has been verified in this session"}</span></div>
              <div><strong>{collectiveStatus?.automaticPaidFallback === false ? "Paid fallback disabled" : "Policy not verified"}</strong><span>{collectiveStatus?.quotaPolicy || "Free-first routing policy"}</span></div>
            </div>
            <div className="metrics-grid">
              {(collectiveStatus?.freeProviders || [
                {provider:"Kilo Gateway",model:"kilo-auto/free",status:"not_verified",rateLimit:"200 requests/hour/IP"},
                {provider:"OVHcloud AI Endpoints",model:"gpt-oss-20b",status:"not_verified",rateLimit:"2 requests/minute/IP/model"}
              ]).map(provider => {
                const active = provider.status === "active";
                const attempt = collectiveStatus?.test?.attempts?.find(item => item.provider.toLowerCase().includes(provider.provider.split(" ")[0].toLowerCase()));
                return <div className="metric-card" key={provider.provider}>
                  <div className="metric-top"><span>{provider.provider}</span><span className={active ? "ready-tag" : "step-count"}>{active ? "ACTIVE" : "NOT VERIFIED"}</span></div>
                  <strong>{provider.model}</strong>
                  <small>{provider.rateLimit}{attempt?.latencyMs ? " · "+attempt.latencyMs+" ms" : ""}</small>
                  {!active && attempt?.error && <small>{attempt.error}</small>}
                </div>;
              })}
            </div>
            <p className="github-safety">The live test reports the provider actually selected. Anonymous providers can be rate-limited or unavailable; sensitive/private data should not be sent to public free endpoints.</p>
          </section>
          <section className="composer-card"><div className="composer-top"><div className="composer-icon"><Sparkles size={18}/></div><div><strong>What should your team work on?</strong><span>Describe the outcome. Add reference files for the next file-aware workflow stage.</span></div><span className="secure-tag"><ShieldCheck size={13}/> Owner controlled</span></div>
            <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Example: Analyze my website's current architecture and create a prioritized improvement plan..." rows={3} disabled={!token||running}/>
            {attached.length>0&&<div className="attachment-list">{attached.map((file,i)=><span key={i}><FileImage size={13}/>{file.name}</span>)}</div>}
            <div className="composer-footer"><label className="attach-button"><Paperclip size={16}/> Attach files<input type="file" multiple accept="image/*,.pdf,.txt,.md,.zip" onChange={e=>addFiles(e.target.files)} disabled={!token||running}/></label><span className="composer-hint">Attachments are selected locally; file-to-agent processing is not enabled yet.</span><button className="primary-button" onClick={createTask} disabled={!token||running||!prompt.trim()}>{running?<LoaderCircle className="spin" size={16}/>:<Plus size={16}/>} {running?"Team working":"Start AI Team"} <ArrowUpRight size={15}/></button></div>
          </section>
          {feed.length>0&&<section className="panel-card live-feed"><div className="panel-heading"><div><h3>Live task activity</h3><p>Streaming events from the AI Team runtime.</p></div><span className="step-count">{running?"RUNNING":"LATEST RUN"}</span></div><div className="feed-list">{feed.map(item=><div className="feed-event" key={item.id}><span className={`feed-dot ${item.status}`}/><div><strong>{item.title}</strong><p>{item.detail}</p></div></div>)}</div></section>}
          <div className="section-heading"><div><h2>Workspace overview</h2><p>Your control center for coordinated AI work.</p></div><span className="muted-label">LIVE DATA</span></div>
          <div className="metrics-grid"><div className="metric-card"><div className="metric-top"><span>Active tasks</span><Workflow size={17}/></div><strong>{token?activeTasks:"—"}</strong><small>Saved task records</small></div><div className="metric-card"><div className="metric-top"><span>AI specialists</span><Bot size={17}/></div><strong>{token?agents.length:"—"}</strong><small>Loaded from owner roster</small></div><div className="metric-card"><div className="metric-top"><span>Completed tasks</span><CheckCircle2 size={17}/></div><strong>{token?completedTasks:"—"}</strong><small>Database status records</small></div><div className="metric-card"><div className="metric-top"><span>System health</span><Activity size={17}/></div><strong className="health-text">{token?"Connected":"Offline"}</strong><small>Worker + database session</small></div></div>
          <div className="lower-grid"><section className="panel-card workflow-card"><div className="panel-heading"><div><h3>How work gets done</h3><p>One accountable execution loop.</p></div><span className="step-count">5 STEPS</span></div><div className="workflow-list">{workflow.map((step,index)=>{const Icon=step.icon;return <div className="workflow-step" key={step.title}><div className="step-icon"><Icon size={17}/></div><div className="step-copy"><strong>{step.title}</strong><span>{step.detail}</span></div><span className="step-number">0{index+1}</span></div>;})}</div></section>
            <section className="panel-card team-card"><div className="panel-heading"><div><h3>Meet your AI team</h3><p>Specialists loaded from the database.</p></div><span className="step-count">{agents.length}/12</span></div><div className="agent-list">{agents.slice(0,6).map(agent=><div className="agent-row" key={agent.id}><div className="agent-avatar violet">{agent.name.split(" ").map(x=>x[0]).join("").slice(0,2)}</div><div className="agent-copy"><strong>{agent.name}</strong><span>{agent.agent_role}</span></div><span className="ready-tag">{agent.status}</span></div>)}{token&&agents.length===0&&<p className="note">No agent roster returned for this account.</p>}</div></section></div>
          <section className="panel-card history-card"><div className="panel-heading"><div><h3>Recent tasks</h3><p>Saved to your private Operations database.</p></div><span className="step-count">{tasks.length} RECORDS</span></div>{tasks.length===0?<p className="empty-state">{token?"No tasks yet. Start your first AI Team task above.":"Sign in to see your saved tasks."}</p>:<div className="task-list">{tasks.slice(0,8).map(task=><div className="task-row" key={task.id}><div className="task-copy"><strong>{task.title}</strong><span>{new Date(task.created_at).toLocaleString()} · {task.priority}</span></div><span className={`task-status ${task.status}`}>{task.status.replace("_"," ")}</span></div>)}</div>}</section>
          <div className="notice-bar"><div className="notice-symbol"><Activity size={16}/></div><div><strong>System status</strong><span>{notice}</span></div></div>

          </>
        ) : active === "System health" ? (
          <>
            <div className="welcome-row"><div><div className="eyebrow"><Activity size={14}/> SYSTEM STATUS</div><h1>System <span>health.</span></h1><p>Verified configuration status. Blocked items are not presented as working features.</p></div></div>
            <div className="metrics-grid">
              <div className="metric-card"><div className="metric-top"><span>Application</span><CheckCircle2 size={17}/></div><strong>Built</strong><small>Next.js app exists in GitHub</small></div>
              <div className="metric-card"><div className="metric-top"><span>n8n dependency</span><ShieldCheck size={17}/></div><strong>Removed</strong><small>New architecture does not require n8n API</small></div>
              <div className="metric-card"><div className="metric-top"><span>Database</span><Activity size={17}/></div><strong className="health-text">Blocked</strong><small>Operations Supabase project is inactive</small></div>
              <div className="metric-card"><div className="metric-top"><span>Scheduler</span><Workflow size={17}/></div><strong className="health-text">Not ready</strong><small>No scheduler configured for this system</small></div>
            </div>
            <div className="section-heading"><div><h2>Infrastructure checks</h2><p>Current verified state from the rebuild audit.</p></div><span className="muted-label">AUDIT SNAPSHOT</span></div>
            <section className="panel-card">
              <div className="task-list">
                <div className="task-row"><div className="task-copy"><strong>GitHub rebuild branch</strong><span>Isolated branch · no merge to main</span></div><span className="task-status completed">Ready</span></div>
                <div className="task-row"><div className="task-copy"><strong>Cloudflare Worker runtime</strong><span>Existing Workers inspected; production Workers unchanged</span></div><span className="task-status">Existing</span></div>
                <div className="task-row"><div className="task-copy"><strong>Supabase Auth and task persistence</strong><span>Cannot test while the dedicated project is inactive</span></div><span className="task-status failed">Blocked</span></div>
                <div className="task-row"><div className="task-copy"><strong>Cron / scheduled automation</strong><span>Dedicated scheduler has not been created</span></div><span className="task-status failed">Not configured</span></div>
                <div className="task-row"><div className="task-copy"><strong>Queue and durable retries</strong><span>No queue is currently provisioned for this system</span></div><span className="task-status failed">Not configured</span></div>
                <div className="task-row"><div className="task-copy"><strong>Payment and delivery</strong><span>Payment settlement and digital delivery remain untested</span></div><span className="task-status failed">Not verified</span></div>
              </div>
            </section>
            <div className="notice-bar"><div className="notice-symbol"><ShieldCheck size={16}/></div><div><strong>Free-only guardrail</strong><span>No paid upgrade, new paid service, database migration, or production deployment is performed without approval.</span></div></div>
          </>
        ) : active === "Security & approvals" ? (
          <>
            <div className="welcome-row"><div><div className="eyebrow"><ShieldCheck size={14}/> OWNER CONTROL</div><h1>Security & <span>approvals.</span></h1><p>Sensitive operations remain under owner control.</p></div></div>
            <div className="metrics-grid">
              <div className="metric-card"><div className="metric-top"><span>Production changes</span><ShieldCheck size={17}/></div><strong>Approval</strong><small>Required before release</small></div>
              <div className="metric-card"><div className="metric-top"><span>Money movement</span><ShieldCheck size={17}/></div><strong>Approval</strong><small>Payments, refunds, payout settings</small></div>
              <div className="metric-card"><div className="metric-top"><span>Data deletion</span><ShieldCheck size={17}/></div><strong>Approval</strong><small>No automatic destructive actions</small></div>
              <div className="metric-card"><div className="metric-top"><span>External messages</span><ShieldCheck size={17}/></div><strong>Approval</strong><small>No unapproved customer outreach</small></div>
            </div>
            <div className="section-heading"><div><h2>Approval policy</h2><p>These are enforced design requirements; full runtime enforcement is not yet implemented.</p></div><span className="muted-label">POLICY</span></div>
            <section className="panel-card"><div className="task-list">
              <div className="task-row"><div className="task-copy"><strong>Database schema migrations</strong><span>Require explicit owner approval and a verified backup</span></div><span className="task-status">Required</span></div>
              <div className="task-row"><div className="task-copy"><strong>Production deployment or merge</strong><span>Preview and checks first; owner approval before release</span></div><span className="task-status">Required</span></div>
              <div className="task-row"><div className="task-copy"><strong>Refunds and payout changes</strong><span>Never execute autonomously</span></div><span className="task-status">Required</span></div>
              <div className="task-row"><div className="task-copy"><strong>Account and security settings</strong><span>Require explicit owner confirmation</span></div><span className="task-status">Required</span></div>
            </div></section>
            <div className="notice-bar"><div className="notice-symbol"><CircleHelp size={16}/></div><div><strong>Implementation status</strong><span>This screen documents the approval policy. Server-side permission checks and an auditable approval workflow are still to be built and tested.</span></div></div>
          </>
        ) : active === "Tasks & workflows" ? (
          <>
            <div className="welcome-row"><div><div className="eyebrow"><Workflow size={14}/> WORK QUEUE</div><h1>Tasks & <span>workflows.</span></h1><p>Saved tasks returned by the currently connected runtime.</p></div></div>
            <section className="panel-card"><div className="panel-heading"><div><h3>Task history</h3><p>{token ? "Loaded from the connected API." : "Sign in to load private task records."}</p></div><span className="step-count">{tasks.length} RECORDS</span></div>
              {tasks.length===0 ? <p className="empty-state">No task records are available in this session.</p> : <div className="task-list">{tasks.map(task=><div className="task-row" key={task.id}><div className="task-copy"><strong>{task.title}</strong><span>{new Date(task.created_at).toLocaleString()} · {task.priority}</span></div><span className={`task-status ${task.status}`}>{task.status.replace("_"," ")}</span></div>)}</div>}
            </section>
          </>
        ) : active === "AI Team" ? (
          <>
            <div className="welcome-row"><div><div className="eyebrow"><Bot size={14}/> SPECIALIST ROSTER</div><h1>Your AI <span>team.</span></h1><p>Agent records returned by the connected API.</p></div></div>
            <section className="panel-card"><div className="panel-heading"><div><h3>Specialists</h3><p>Only returned records are shown.</p></div><span className="step-count">{agents.length} AGENTS</span></div>
              {agents.length===0 ? <p className="empty-state">No agent roster is available in this session.</p> : <div className="agent-list">{agents.map(agent=><div className="agent-row" key={agent.id}><div className="agent-avatar violet">{agent.name.split(" ").map(x=>x[0]).join("").slice(0,2)}</div><div className="agent-copy"><strong>{agent.name}</strong><span>{agent.agent_role}</span></div><span className="ready-tag">{agent.status}</span></div>)}</div>}
            </section>
          </>
        ) : (
          <>
            <div className="welcome-row"><div><div className="eyebrow"><FolderGit2 size={14}/> {active.toUpperCase()}</div><h1>{active} <span>workspace.</span></h1><p>This module is not connected to a verified data source yet.</p></div></div>
            <section className="panel-card"><div className="panel-heading"><div><h3>Not enabled yet</h3><p>We will connect this module only after its data source and permissions are ready.</p></div><span className="task-status">Pending</span></div>
              <p className="empty-state">No project or vault records are fabricated. Existing repositories, customer files, and unrelated projects remain untouched.</p>
            </section>
          </>
        )}
          <footer><span>AI OPERATIONS HQ <i>·</i> FOUNDATION 0.2.0</span><span>Evidence-led AI execution</span></footer>
        </div>
      </section>
    </main>
  );
}
