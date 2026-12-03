import React, { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "react-router-dom";
import axios from "../../apis/axios";
import socket from "../../socket/socket";
import { PageTransition } from "../../components/layout";
import DeveloperManageUsers from "./DeveloperManageUsers";
import DeveloperManageAdmins from "./DeveloperManageAdmins";
import DeveloperAdminAnnouncements from "./DeveloperAdminAnnouncements";
import DeveloperAnnouncements from "./DeveloperAnnouncements";
import DeveloperDonations from "./DeveloperDonations";
import DeveloperPostControl from "./DeveloperPostControl";
import DeveloperBatchMessaging from "./DeveloperBatchMessaging";

const API   = import.meta.env.VITE_DEVELOPER_API_URL;
const TOKEN = () => localStorage.getItem("developerAuthToken");

// ─── Utilities ────────────────────────────────────────────────────────────────
function fmtTime(d) {
  if (!d) return "--:--:--";
  const dt = new Date(d);
  return dt.toLocaleTimeString("en-GB", { hour12: false }) + " " +
    dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}
function timeAgo(d) {
  if (!d) return "—";
  const ms = Date.now() - new Date(d), s = Math.floor(ms/1000), m = Math.floor(ms/60000), h = Math.floor(ms/3600000);
  if (s < 10) return "NOW"; if (s < 60) return `${s}s`; if (m < 60) return `${m}m`; if (h < 24) return `${h}h`; return `${Math.floor(ms/86400000)}d`;
}
const ACTOR_COLOR  = { superadmin: "#a78bfa", admin: "#fbbf24", user: "#34d399" };
const ACTION_COLOR = { USER_LOGIN: "#34d399", ADMIN_LOGIN: "#fbbf24", SUPERADMIN_LOGIN: "#a78bfa", SYSTEM_CONTROL_CHANGED: "#f87171", LOGS_CLEARED: "#6b7280" };

// ─── Sonar dot ────────────────────────────────────────────────────────────────
function Dot({ color = "#22c55e", size = 7, still }) {
  return (
    <span style={{ position:"relative", display:"inline-flex", alignItems:"center", justifyContent:"center", width:size, height:size, flexShrink:0 }}>
      <span style={{ width:size, height:size, borderRadius:"50%", background:color, display:"block", zIndex:1, position:"relative" }} />
      {!still && <span style={{ position:"absolute", width:size*2.6, height:size*2.6, borderRadius:"50%", background:color, opacity:0.18, animation:"sonar 2s ease-out infinite" }} />}
    </span>
  );
}

// ─── Dark panel wrapper ───────────────────────────────────────────────────────
function Panel({ title, badge, badgeColor = "#4a90a4", glow, children, style }) {
  return (
    <div style={{ background:"#070c18", border:`1px solid ${glow ? glow+"44" : "#1a2540"}`, borderRadius:"3px", overflow:"hidden", display:"flex", flexDirection:"column", boxShadow: glow ? `0 0 20px ${glow}12` : "none", ...style }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"5px 10px", background:"#0d1526", borderBottom:"1px solid #1a2540", flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:"7px" }}>
          <Dot color={badgeColor} size={6} />
          <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", fontWeight:700, color:"#3d6070", letterSpacing:"0.13em", textTransform:"uppercase" }}>{title}</span>
        </div>
        {badge && <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", color:badgeColor, letterSpacing:"0.07em" }}>{badge}</span>}
      </div>
      <div style={{ flex:1, overflow:"hidden", display:"flex", flexDirection:"column" }}>{children}</div>
    </div>
  );
}

// ─── Toggle switch ────────────────────────────────────────────────────────────
function Sw({ label, sublabel, on, onToggle, loading, danger, readonly }) {
  const onCol  = danger ? "#f87171" : "#22c55e";
  const offCol = danger ? "#4b5563" : "#ef4444";
  const col    = on ? onCol : offCol;
  return (
    <div style={{ display:"flex", alignItems:"center", gap:"8px", padding:"5px 8px", background: on ? `${onCol}07` : "transparent", border:`1px solid ${on ? onCol+"2a" : "#111c2e"}`, borderRadius:"2px", transition:"all 0.2s" }}>
      <Dot color={col} size={5} still={!on} />
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"10px", fontWeight:700, color:"#a8bcc8", letterSpacing:"0.04em", textTransform:"uppercase", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{label}</div>
        {sublabel && <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"8px", color:"#243344", letterSpacing:"0.04em", textTransform:"uppercase" }}>{sublabel}</div>}
      </div>
      <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"8px", color:col, letterSpacing:"0.08em", fontWeight:700, flexShrink:0 }}>{on ? "ON" : "OFF"}</span>
      {!readonly && (
        <button onClick={() => !loading && onToggle(!on)} disabled={loading}
          style={{ width:"30px", height:"16px", borderRadius:"8px", border:`1px solid ${col}44`, background: on ? col+"22" : "#0d1526", position:"relative", cursor: loading ? "not-allowed" : "pointer", transition:"all 0.2s", opacity: loading ? 0.5 : 1, flexShrink:0 }}>
          <div style={{ width:"11px", height:"11px", borderRadius:"50%", background: on ? col : "#2d4a5a", position:"absolute", top:"2px", left: on ? "16px" : "2px", transition:"all 0.2s", boxShadow: on ? `0 0 4px ${col}` : "none" }} />
        </button>
      )}
    </div>
  );
}

function Divider({ label }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:"6px", padding:"2px 0" }}>
      <div style={{ flex:1, height:"1px", background:"#111c2e" }} />
      <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"8px", color:"#1e3040", letterSpacing:"0.15em" }}>{label}</span>
      <div style={{ flex:1, height:"1px", background:"#111c2e" }} />
    </div>
  );
}

// ─── Tab definitions ──────────────────────────────────────────────────────────


// ─── Main Component ───────────────────────────────────────────────────────────
export default function DeveloperControlRoom() {
  const location   = useLocation();
  const [activeTab, setActiveTab] = useState("system");

  // System controls state
  const DEF = {
    admin_portal_enabled: true, admin_login_enabled: true, admin_job_posting_enabled: true,
    admin_event_posting_enabled: true, admin_story_posting_enabled: true, admin_announcements_enabled: true,
    admin_donations_enabled: true,
    user_portal_enabled: true, user_login_enabled: true, user_registration_enabled: true,
    user_posting_enabled: true, user_comments_enabled: true, user_profile_updates_enabled: true,
    smtp_enabled: true, server_lockdown: false,
  };
  const [controls, setControls]         = useState(DEF);
  const [logs, setLogs]                 = useState([]);
  const [total, setTotal]               = useState(0);
  const [logsLoading, setLogsLoading]   = useState(true);
  const [ctrlLoading, setCtrlLoading]   = useState({});
  const [logFilter, setLogFilter]       = useState("all");
  const [logSearch, setLogSearch]       = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [clearing, setClearing]         = useState(false);
  const [clock, setClock]               = useState(new Date());
  const [uptime]                        = useState(Date.now());

  useEffect(() => { const t = setInterval(() => setClock(new Date()), 1000); return () => clearInterval(t); }, []);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/developer/control-room/status`, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      setControls(p => ({ ...p, ...res.data.controls }));
    } catch(e) { console.error(e); }
  }, []);

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const type = logFilter !== "all" ? logFilter : undefined;
      const res  = await axios.get(`${API}/developer/control-room/logs`, { headers: { Authorization: `Bearer ${TOKEN()}` }, params: { limit: 300, type } });
      setLogs(res.data.logs || []); setTotal(res.data.total || 0);
    } catch(e) { console.error(e); }
    finally { setLogsLoading(false); }
  }, [logFilter]);

  useEffect(() => { fetchStatus(); }, [fetchStatus]);
  useEffect(() => { fetchLogs(); }, [fetchLogs]);
  useEffect(() => {
    const h = ({ key, value }) => setControls(p => ({ ...p, [key]: value }));
    socket.on("systemControlChanged", h);
    return () => socket.off("systemControlChanged", h);
  }, []);

  const applyToggle = async (key, value) => {
    setCtrlLoading(p => ({ ...p, [key]: true }));
    try {
      await axios.post(`${API}/developer/control-room/update`, { key, value }, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      setControls(p => ({ ...p, [key]: value }));
      setTimeout(fetchLogs, 500);
    } catch { alert("Failed to update. Please try again."); }
    finally { setCtrlLoading(p => ({ ...p, [key]: false })); }
  };

  const handleToggle = (key, label, value) => {
    const dangerous = !value || key === "server_lockdown" || key === "admin_portal_enabled" || key === "user_portal_enabled";
    if (dangerous) setConfirmAction({ key, value, label });
    else applyToggle(key, value);
  };

  const handleClearLogs = async () => {
    if (!window.confirm("Permanently delete all server logs? This cannot be undone.")) return;
    setClearing(true);
    try {
      await axios.delete(`${API}/developer/control-room/logs`, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      setLogs([]); setTotal(0);
    } catch { alert("Failed to clear logs."); }
    finally { setClearing(false); }
  };

  const filteredLogs = logs.filter(l => {
    if (!logSearch) return true;
    const q = logSearch.toLowerCase();
    return [l.actor_name, l.actor_email, l.action, l.ip_address].some(v => (v || "").toLowerCase().includes(q));
  });

  const adminOn  = [controls.admin_portal_enabled, controls.admin_login_enabled, controls.admin_job_posting_enabled, controls.admin_event_posting_enabled, controls.admin_story_posting_enabled, controls.admin_announcements_enabled, controls.admin_donations_enabled].filter(Boolean).length;
  const userOn   = [controls.user_portal_enabled, controls.user_login_enabled, controls.user_registration_enabled, controls.user_posting_enabled, controls.user_comments_enabled, controls.user_profile_updates_enabled].filter(Boolean).length;
  const stats    = { total: logs.length, users: logs.filter(l => l.actor_type === "user").length, admins: logs.filter(l => l.actor_type === "admin").length, sa: logs.filter(l => l.actor_type === "superadmin").length };
  const srvColor = controls.server_lockdown ? "#f87171" : "#22c55e";
  const uptimeStr = (() => { const s = Math.floor((Date.now() - uptime) / 1000); return `${String(Math.floor(s/3600)).padStart(2,"0")}:${String(Math.floor((s%3600)/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`; })();

  return (
    <PageTransition locationKey={location.pathname}>
    <div style={{ height:"100vh", display:"flex", flexDirection:"column", background:"#030810", fontFamily:"'JetBrains Mono',monospace", overflow:"hidden" }}>

      {/* ── HUD BAR ── */}
      <div style={{ flexShrink:0, background:"#070c18", borderBottom:"1px solid #1a2540", padding:"6px 14px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:"12px" }}>
        <div style={{ display:"flex", alignItems:"center", gap:"16px" }}>
          <div>
            <div style={{ fontSize:"8px", color:"#1e3040", letterSpacing:"0.2em" }}>ALUMNI CONNECT / SUPERADMIN</div>
            <div style={{ fontSize:"12px", fontWeight:700, color:"#c9d6e3", letterSpacing:"0.08em" }}>CONTROL ROOM</div>
          </div>
          <div style={{ width:"1px", height:"28px", background:"#1a2540" }} />
          <div style={{ display:"flex", alignItems:"center", gap:"7px" }}>
            <Dot color={srvColor} size={8} still={controls.server_lockdown} />
            <div>
              <div style={{ fontSize:"8px", color:"#1e3040", letterSpacing:"0.1em" }}>SERVER</div>
              <div style={{ fontSize:"11px", fontWeight:700, color:srvColor, letterSpacing:"0.1em" }}>{controls.server_lockdown ? "LOCKDOWN" : "OPERATIONAL"}</div>
            </div>
          </div>
        </div>
        <div style={{ display:"flex", gap:"18px", alignItems:"center" }}>
          {[
            { l:"TIME",    v: clock.toISOString().slice(11,19) },
            { l:"SESSION", v: uptimeStr },
            { l:"EVENTS",  v: String(total).padStart(4,"0") },
            { l:"ADMIN",   v: `${adminOn}/6` },
            { l:"USER",    v: `${userOn}/6` },
          ].map(x => (
            <div key={x.l} style={{ textAlign:"right" }}>
              <div style={{ fontSize:"8px", color:"#1e3040", letterSpacing:"0.1em" }}>{x.l}</div>
              <div style={{ fontSize:"10px", color:"#4a90a4", fontWeight:700 }}>{x.v}</div>
            </div>
          ))}
          <button onClick={() => { fetchStatus(); fetchLogs(); }}
            style={{ background:"none", border:"1px solid #1a2540", borderRadius:"2px", padding:"3px 8px", cursor:"pointer", color:"#2d4a5a", fontSize:"9px", fontFamily:"inherit" }}
            onMouseEnter={e => { e.target.style.borderColor="#4a90a4"; e.target.style.color="#4a90a4"; }}
            onMouseLeave={e => { e.target.style.borderColor="#1a2540"; e.target.style.color="#2d4a5a"; }}>
            ↻ Refresh
          </button>
        </div>
      </div>

      {/* ── TAB CONTENT ── */}
      <div style={{ flex:1, minHeight:0, overflow:"hidden", display:"flex", flexDirection:"column" }}>
        {activeTab !== "system" && (
          <div style={{ padding:"5px 10px", background:"#070c18", borderBottom:"1px solid #1a2540", flexShrink:0 }}>
            <button onClick={() => setActiveTab("system")} style={{ background:"#1a2540", color:"#a8bcc8", padding:"4px 10px", fontSize:"10px", border:"none", borderRadius:"2px", cursor:"pointer", fontFamily:"'JetBrains Mono',monospace" }}>
              &larr; Back to System Controls
            </button>
          </div>
        )}

        {/* ─────────────── SYSTEM CONTROLS TAB ─────────────── */}
        {activeTab === "system" && (
          <div style={{ height:"100%", display:"flex", flexDirection:"column", padding:"10px", gap:"8px" }}>

            {/* Status strip */}
            <div style={{ flexShrink:0, display:"grid", gridTemplateColumns:"repeat(7, 1fr)", gap:"6px" }}>
              {[
                { l:"Server Online",   on: !controls.server_lockdown,            c:"#22c55e" },
                { l:"Admin Portal",    on: controls.admin_portal_enabled,         c:"#fbbf24" },
                { l:"Admin Login",     on: controls.admin_login_enabled,          c:"#fbbf24" },
                { l:"User Portal",     on: controls.user_portal_enabled,          c:"#34d399" },
                { l:"User Login",      on: controls.user_login_enabled,           c:"#34d399" },
                { l:"Email Service",   on: controls.smtp_enabled,                 c:"#60a5fa" },
                { l:"Emergency Lock",  on: controls.server_lockdown,              c:"#f87171", inv:true },
              ].map(item => {
                const ok  = item.inv ? !item.on : item.on;
                const col = ok ? item.c : "#2d3748";
                return (
                  <div key={item.l} style={{ background:"#070c18", border:`1px solid ${ok ? item.c+"33" : "#111c2e"}`, borderRadius:"2px", padding:"6px 8px", display:"flex", alignItems:"center", gap:"6px" }}>
                    <Dot color={col} size={6} still={!ok} />
                    <div>
                      <div style={{ fontSize:"8px", color:"#1e3040", whiteSpace:"nowrap" }}>{item.l}</div>
                      <div style={{ fontSize:"9px", fontWeight:700, color: ok ? item.c : "#2d3748" }}>{item.inv ? (item.on ? "ACTIVE" : "CLEAR") : (item.on ? "ONLINE" : "OFFLINE")}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3 control panels */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"8px", flexShrink:0 }}>

              {/* Global */}
              <Panel title="Global System" badge="MASTER" badgeColor="#f87171" glow="#f87171">
                <div style={{ padding:"8px", display:"flex", gap:"8px" }}>
                  <div style={{ display:"flex", flexDirection:"column", gap:"5px", flex:"1 1 0" }}>
                    <Sw label="Server Online"    sublabel="System is reachable"     on={!controls.server_lockdown}  onToggle={() => {}} readonly />
                    <Sw label="Email Service"    sublabel="Sends emails & OTPs"     on={controls.smtp_enabled}      onToggle={v => handleToggle("smtp_enabled", "Email Service", v)}        loading={ctrlLoading.smtp_enabled}    danger={!controls.smtp_enabled} />
                    <Sw label="Emergency Lockdown" sublabel="Blocks all logins"     on={controls.server_lockdown}   onToggle={v => handleToggle("server_lockdown", "Emergency Lockdown", v)} loading={ctrlLoading.server_lockdown} danger />
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"4px", marginTop:"4px" }}>
                      <button onClick={() => setActiveTab("users")} style={{ background:"#0d1526", border:"1px solid #111c2e", borderRadius:"2px", padding:"4px", color:"#4a90a4", fontSize:"8px", cursor:"pointer", fontFamily:"inherit" }}>Manage Users</button>
                      <button onClick={() => setActiveTab("admins")} style={{ background:"#0d1526", border:"1px solid #111c2e", borderRadius:"2px", padding:"4px", color:"#fbbf24", fontSize:"8px", cursor:"pointer", fontFamily:"inherit" }}>Manage Admins</button>
                      <button onClick={() => setActiveTab("notices")} style={{ background:"#0d1526", border:"1px solid #111c2e", borderRadius:"2px", padding:"4px", color:"#f87171", fontSize:"8px", cursor:"pointer", fontFamily:"inherit" }}>Admin Notices</button>
                        <button onClick={() => setActiveTab("userNotices")} style={{ background:"#0d1526", border:"1px solid #111c2e", borderRadius:"2px", padding:"4px", color:"#60a5fa", fontSize:"8px", cursor:"pointer", fontFamily:"inherit" }}>User Notices</button>
                      <button onClick={() => setActiveTab("donations")} style={{ background:"#0d1526", border:"1px solid #111c2e", borderRadius:"2px", padding:"4px", color:"#34d399", fontSize:"8px", cursor:"pointer", fontFamily:"inherit" }}>Donations</button> 
                      <button onClick={() => setActiveTab("postControl")} style={{ background:"#0d1526", border:"1px solid #111c2e", borderRadius:"2px", padding:"4px", color:"#c084fc", fontSize:"8px", cursor:"pointer", fontFamily:"inherit" }}>Admin Post Control</button>
                      <button onClick={() => setActiveTab("batches")} style={{ gridColumn:"1 / -1", background:"#0d1526", border:"1px solid #2563eb55", borderRadius:"2px", padding:"5px", color:"#60a5fa", fontSize:"8.5px", fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>🎓 Alumni Batches &amp; Messaging</button>
                    </div>
                  </div>
                  
                </div>
              </Panel>

              {/* Admin Portal */}
              <Panel title="Admin Portal Controls" badge={`${adminOn}/7 Online`} badgeColor="#fbbf24" glow="#fbbf24">
                <div style={{ padding:"8px", display:"flex", flexDirection:"column", gap:"5px" }}>
                  <Divider label="MASTER SWITCH" />
                  <Sw label="Admin Access"      sublabel="Turns all admin services on/off" on={controls.admin_portal_enabled}      onToggle={v => handleToggle("admin_portal_enabled", "Admin Access", v)}       loading={ctrlLoading.admin_portal_enabled}     danger={!controls.admin_portal_enabled} />
                  <Divider label="INDIVIDUAL CONTROLS" />
                  <Sw label="Admin Login"        sublabel="Admins can sign in"              on={controls.admin_login_enabled}        onToggle={v => handleToggle("admin_login_enabled", "Admin Login", v)}          loading={ctrlLoading.admin_login_enabled}       danger={!controls.admin_login_enabled} />
                  <Sw label="Job Postings"       sublabel="Admins can post jobs"            on={controls.admin_job_posting_enabled}  onToggle={v => handleToggle("admin_job_posting_enabled", "Job Postings", v)}   loading={ctrlLoading.admin_job_posting_enabled} danger={!controls.admin_job_posting_enabled} />
                  <Sw label="Event Publishing"   sublabel="Admins can post events"          on={controls.admin_event_posting_enabled} onToggle={v => handleToggle("admin_event_posting_enabled", "Event Publishing", v)} loading={ctrlLoading.admin_event_posting_enabled} danger={!controls.admin_event_posting_enabled} />
                  <Sw label="Success Stories"    sublabel="Admins can publish stories"      on={controls.admin_story_posting_enabled} onToggle={v => handleToggle("admin_story_posting_enabled", "Success Stories", v)}  loading={ctrlLoading.admin_story_posting_enabled} danger={!controls.admin_story_posting_enabled} />
                  <Sw label="Announcements"      sublabel="Admins can send notices"         on={controls.admin_announcements_enabled} onToggle={v => handleToggle("admin_announcements_enabled", "Announcements", v)}   loading={ctrlLoading.admin_announcements_enabled} danger={!controls.admin_announcements_enabled} />
                  <Sw label="Donations"           sublabel="Donation portal for users"       on={controls.admin_donations_enabled}    onToggle={v => handleToggle("admin_donations_enabled", "Donations", v)}         loading={ctrlLoading.admin_donations_enabled}   danger={!controls.admin_donations_enabled} />
                </div>
              </Panel>

              {/* User Portal */}
              <Panel title="User Portal Controls" badge={`${userOn}/6 Online`} badgeColor="#34d399" glow="#34d399">
                <div style={{ padding:"8px", display:"flex", flexDirection:"column", gap:"5px" }}>
                  <Divider label="MASTER SWITCH" />
                  <Sw label="User Access"         sublabel="Turns all user services on/off"  on={controls.user_portal_enabled}          onToggle={v => handleToggle("user_portal_enabled", "User Access", v)}             loading={ctrlLoading.user_portal_enabled}          danger={!controls.user_portal_enabled} />
                  <Divider label="INDIVIDUAL CONTROLS" />
                  <Sw label="User Login"           sublabel="Users can sign in"               on={controls.user_login_enabled}           onToggle={v => handleToggle("user_login_enabled", "User Login", v)}              loading={ctrlLoading.user_login_enabled}           danger={!controls.user_login_enabled} />
                  <Sw label="New Registrations"    sublabel="New users can sign up"           on={controls.user_registration_enabled}    onToggle={v => handleToggle("user_registration_enabled", "New Registrations", v)} loading={ctrlLoading.user_registration_enabled}    danger={!controls.user_registration_enabled} />
                  <Sw label="Feed & Posts"         sublabel="Users can create posts"          on={controls.user_posting_enabled}         onToggle={v => handleToggle("user_posting_enabled", "Feed & Posts", v)}           loading={ctrlLoading.user_posting_enabled}         danger={!controls.user_posting_enabled} />
                  <Sw label="Comments & Replies"   sublabel="Users can comment & reply"      on={controls.user_comments_enabled}        onToggle={v => handleToggle("user_comments_enabled", "Comments & Replies", v)}    loading={ctrlLoading.user_comments_enabled}        danger={!controls.user_comments_enabled} />
                  <Sw label="Profile Editing"      sublabel="Users can update their profile"  on={controls.user_profile_updates_enabled} onToggle={v => handleToggle("user_profile_updates_enabled", "Profile Editing", v)} loading={ctrlLoading.user_profile_updates_enabled} danger={!controls.user_profile_updates_enabled} />
                </div>
              </Panel>
            </div>

            {/* Access log — fills rest */}
            <Panel title="Server Access Log" badge={`${filteredLogs.length} entries`} badgeColor="#34d399" style={{ flex:1, minHeight:0 }}>
              <div style={{ flexShrink:0, display:"flex", alignItems:"center", gap:"6px", padding:"6px 8px", background:"#0d1526", borderBottom:"1px solid #1a2540", flexWrap:"wrap" }}>
                {[["all","All"],["user","Users"],["admin","Admins"],["superadmin","Super Admin"]].map(([val, lbl]) => (
                  <button key={val} onClick={() => { setLogFilter(val); setLogSearch(""); }}
                    style={{ background: logFilter===val?"#1a2540":"none", border:`1px solid ${logFilter===val?"#4a90a4":"#1a2540"}`, borderRadius:"2px", padding:"2px 8px", cursor:"pointer", fontFamily:"'JetBrains Mono',monospace", fontSize:"8px", letterSpacing:"0.06em", color: logFilter===val?"#4a90a4":"#2d4a5a", transition:"all 0.15s" }}>
                    {lbl}
                  </button>
                ))}
                <input value={logSearch} onChange={e => setLogSearch(e.target.value)} placeholder="Search by name, email, action or IP..."
                  style={{ flex:1, minWidth:"120px", background:"#070c18", border:"1px solid #1a2540", borderRadius:"2px", padding:"3px 7px", fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", color:"#4a90a4", outline:"none" }} />
                <button onClick={handleClearLogs} disabled={clearing || logs.length === 0}
                  style={{ background:"none", border:"1px solid #f8717133", borderRadius:"2px", padding:"2px 8px", cursor:"pointer", fontFamily:"'JetBrains Mono',monospace", fontSize:"8px", color:"#f87171", opacity:(clearing||logs.length===0)?0.4:1 }}>
                  {clearing ? "Clearing..." : "Clear All Logs"}
                </button>
              </div>
              <div style={{ flex:1, overflowY:"auto", background:"#030810" }}>
                {logsLoading ? (
                  <div style={{ padding:"30px", textAlign:"center", fontSize:"10px", color:"#1e3040" }}>Loading logs...</div>
                ) : filteredLogs.length === 0 ? (
                  <div style={{ padding:"30px", textAlign:"center" }}>
                    <div style={{ fontSize:"20px", color:"#111c2e", marginBottom:"6px" }}>◉</div>
                    <div style={{ fontSize:"10px", color:"#1e3040" }}>No entries yet — monitoring is active</div>
                  </div>
                ) : (
                  <>
                    <div style={{ display:"grid", gridTemplateColumns:"120px 60px 180px 150px 105px 1fr", padding:"3px 10px 5px", borderBottom:"1px solid #0d1526", position:"sticky", top:0, background:"#0a0f18", zIndex:1 }}>
                      {["Time","Who","Name","Action","IP","Age"].map(h => (
                        <span key={h} style={{ fontSize:"8px", color:"#1a2f40" }}>{h}</span>
                      ))}
                    </div>
                    {filteredLogs.map((log, i) => {
                      const ac  = ACTOR_COLOR[log.actor_type] || "#4a90a4";
                      const key = (log.action || "").split(":")[0].trim();
                      const lc  = ACTION_COLOR[key] || "#4a90a4";
                      return (
                        <div key={log.log_id || i}
                          style={{ display:"grid", gridTemplateColumns:"120px 60px 180px 150px 105px 1fr", padding:"4px 10px", background: i%2===0?"transparent":"#070c18", borderBottom:"1px solid #070c18", cursor:"default" }}
                          onMouseEnter={e => e.currentTarget.style.background = "#0d1526"}
                          onMouseLeave={e => e.currentTarget.style.background = i%2===0?"transparent":"#070c18"}
                        >
                          <span style={{ fontSize:"9px", color:"#1e3040", whiteSpace:"nowrap" }}>{fmtTime(log.created_at)}</span>
                          <span style={{ fontSize:"9px", fontWeight:700, color:ac }}>{(log.actor_type||"").slice(0,5).toUpperCase()}</span>
                          <div style={{ minWidth:0 }}>
                            <div style={{ fontSize:"9px", color:"#a8bcc8", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{log.actor_name || "Unknown"}</div>
                            <div style={{ fontSize:"8px", color:"#1e3040", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{log.actor_email || ""}</div>
                          </div>
                          <span style={{ fontSize:"9px", color:lc, fontWeight:700, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{key.replace(/_/g," ")}</span>
                          <span style={{ fontSize:"9px", color:"#1e3040" }}>{log.ip_address || "—"}</span>
                          <span style={{ fontSize:"9px", color:"#1a2f40" }}>{timeAgo(log.created_at)}</span>
                        </div>
                      );
                    })}
                    <div style={{ padding:"4px 10px", display:"flex", alignItems:"center", gap:"6px" }}>
                      <Dot color="#22c55e" size={5} />
                      <span style={{ fontSize:"8px", color:"#1a2f40" }}>Live — monitoring active</span>
                    </div>
                  </>
                )}
              </div>
            </Panel>
          </div>
        )}

        {/* ─────────────── MANAGE USERS TAB ─────────────── */}
        {activeTab === "users" && (
          <div style={{ height:"100%", overflowY:"auto", background:"#f0f2f5" }}>
            <DeveloperManageUsers />
          </div>
        )}

        {/* ─────────────── MANAGE ADMINS TAB ─────────────── */}
        {activeTab === "admins" && (
          <div style={{ height:"100%", overflowY:"auto", background:"#f0f2f5" }}>
            <DeveloperManageAdmins />
          </div>
        )}

        {/* ─────────────── ADMIN NOTICES TAB ─────────────── */}
        {activeTab === "notices" && (
          <div style={{ height:"100%", overflowY:"auto", background:"#f0f2f5" }}>
            <DeveloperAdminAnnouncements />
          </div>
        )}
        {/* ------------------------------- USER NOTICES TAB ------------------------------- */}
        {activeTab === "userNotices" && (
          <div style={{ height:"100%", overflowY:"auto", background:"#f0f2f5" }}>
            <DeveloperAnnouncements />
          </div>
        )}


        {/* ─────────────── DONATIONS TAB ─────────────── */}
        {activeTab === "donations" && (
          <div style={{ height:"100%", overflowY:"auto", background:"#f0f2f5" }}>
            <DeveloperDonations />
          </div>
        )}

        {/* ------------------------------- ADMIN POST CONTROL TAB ------------------------------- */}
        {activeTab === "postControl" && (
          <div style={{ height:"100%", overflowY:"auto", background:"#f0f2f5" }}>
            <DeveloperPostControl />
          </div>
        )}

        {/* ------------------------------- ALUMNI BATCHES TAB ------------------------------- */}
        {activeTab === "batches" && (
          <div style={{ height:"100%", overflowY:"auto", background:"#f0f2f5" }}>
            <DeveloperBatchMessaging />
          </div>
        )}

      </div>

    </div>

    {/* ── CONFIRM MODAL ── */}
    {confirmAction && (
      <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.8)", zIndex:9999, display:"flex", alignItems:"center", justifyContent:"center" }}>
        <div style={{ background:"#fff", borderRadius:"8px", width:"100%", maxWidth:"420px", boxShadow:"0 20px 60px rgba(0,0,0,0.3)", overflow:"hidden" }}>
          <div style={{ padding:"16px 20px", borderBottom:"1px solid #f3f4f6", display:"flex", alignItems:"center", gap:"10px", background:"#fef2f2" }}>
            <span style={{ fontSize:"18px" }}>⚠️</span>
            <div>
              <div style={{ fontSize:"14px", fontWeight:700, color:"#b91c1c" }}>Confirm System Change</div>
              <div style={{ fontSize:"12px", color:"#ef4444", marginTop:"1px" }}>This will take effect immediately</div>
            </div>
          </div>
          <div style={{ padding:"20px" }}>
            <div style={{ background:"#f9fafb", borderRadius:"6px", padding:"14px", marginBottom:"14px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"8px" }}>
                <span style={{ fontSize:"12px", color:"#6b7280" }}>Action</span>
                <span style={{ fontSize:"12px", fontWeight:700, color: confirmAction.value ? "#16a34a" : "#dc2626" }}>{confirmAction.value ? "Enable" : "Disable"}</span>
              </div>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"8px" }}>
                <span style={{ fontSize:"12px", color:"#6b7280" }}>Target</span>
                <span style={{ fontSize:"12px", fontWeight:700, color:"#111827" }}>{confirmAction.label}</span>
              </div>
              <div style={{ display:"flex", justifyContent:"space-between" }}>
                <span style={{ fontSize:"12px", color:"#6b7280" }}>Logged</span>
                <span style={{ fontSize:"12px", fontWeight:700, color:"#7c3aed" }}>Yes — recorded automatically</span>
              </div>
            </div>
            {!confirmAction.value && (
              <div style={{ padding:"10px 12px", background:"#fef2f2", border:"1px solid #fecaca", borderRadius:"6px", fontSize:"12px", color:"#b91c1c", lineHeight:1.7 }}>
                Live users will be affected immediately. Existing sessions stay active — only new logins are impacted.
              </div>
            )}
          </div>
          <div style={{ padding:"12px 20px", borderTop:"1px solid #f3f4f6", display:"flex", justifyContent:"flex-end", gap:"8px" }}>
            <button onClick={() => setConfirmAction(null)}
              style={{ background:"#f9fafb", border:"1px solid #e5e7eb", borderRadius:"6px", padding:"8px 18px", cursor:"pointer", fontSize:"13px", fontWeight:600, color:"#374151", fontFamily:"inherit" }}>
              Cancel
            </button>
            <button onClick={() => { applyToggle(confirmAction.key, confirmAction.value); setConfirmAction(null); }}
              style={{ background:"#dc2626", border:"none", borderRadius:"6px", padding:"8px 18px", cursor:"pointer", fontSize:"13px", fontWeight:600, color:"#fff", fontFamily:"inherit" }}>
              Yes, {confirmAction.value ? "Enable" : "Disable"} It
            </button>
          </div>
        </div>
      </div>
    )}

    <style>{`@keyframes sonar { 0% { transform:scale(1); opacity:0.3; } 100% { transform:scale(3.5); opacity:0; } }`}</style>
    </PageTransition>
  );
}

