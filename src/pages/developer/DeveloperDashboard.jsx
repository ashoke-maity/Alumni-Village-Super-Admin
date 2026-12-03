import React, { useEffect, useState, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { PageTransition } from "../../components/layout";
import axios from "../../apis/axios";
import socket from "../../socket/socket";

const API   = import.meta.env.VITE_DEVELOPER_API_URL;
const TOKEN = () => localStorage.getItem("developerAuthToken");

// ─── Shared primitives (same as Control Room) ─────────────────────────────────
function Dot({ color = "#22c55e", size = 7, still }) {
  return (
    <span style={{ position:"relative", display:"inline-flex", alignItems:"center", justifyContent:"center", width:size, height:size, flexShrink:0 }}>
      <span style={{ width:size, height:size, borderRadius:"50%", background:color, display:"block", zIndex:1, position:"relative" }} />
      {!still && <span style={{ position:"absolute", width:size*2.6, height:size*2.6, borderRadius:"50%", background:color, opacity:0.18, animation:"sonar 2s ease-out infinite" }} />}
    </span>
  );
}

function Panel({ title, badge, badgeColor = "#4a90a4", glow, children, style }) {
  return (
    <div style={{ background:"#070c18", border:`1px solid ${glow ? glow+"44" : "#1a2540"}`, borderRadius:"3px", overflow:"hidden", display:"flex", flexDirection:"column", boxShadow: glow ? `0 0 20px ${glow}12` : "none", ...style }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"5px 10px", background:"#0d1526", borderBottom:"1px solid #1a2540", flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:"7px" }}>
          <Dot color={badgeColor} size={5} />
          <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", fontWeight:700, color:"#3d6070", letterSpacing:"0.12em", textTransform:"uppercase" }}>{title}</span>
        </div>
        {badge && <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", color:badgeColor }}>{badge}</span>}
      </div>
      <div style={{ flex:1, overflow:"hidden", display:"flex", flexDirection:"column" }}>{children}</div>
    </div>
  );
}

function StatCard({ label, value, color, sub }) {
  return (
    <div style={{ background:"#070c18", border:`1px solid ${color}33`, borderRadius:"3px", padding:"10px 14px", display:"flex", flexDirection:"column", gap:"4px", position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:0, left:0, width:"3px", height:"100%", background:color }} />
      <div style={{ fontSize:"8px", color:"#1e3040", letterSpacing:"0.12em", textTransform:"uppercase", paddingLeft:"8px" }}>{label}</div>
      <div style={{ fontSize:"22px", fontWeight:800, color, fontFamily:"'JetBrains Mono',monospace", lineHeight:1, paddingLeft:"8px" }}>{String(value).padStart(3,"0")}</div>
      {sub && <div style={{ fontSize:"8px", color:"#1e3040", paddingLeft:"8px" }}>{sub}</div>}
    </div>
  );
}

function Indicator({ label, on, color, inv }) {
  const active = inv ? !on : on;
  const col = active ? color : "#2d3748";
  return (
    <div style={{ background:"#070c18", border:`1px solid ${active ? color+"33" : "#0d1526"}`, borderRadius:"2px", padding:"8px 10px", display:"flex", alignItems:"center", gap:"7px" }}>
      <Dot color={col} size={6} still={!active} />
      <div>
        <div style={{ fontSize:"8px", color:"#1e3040", whiteSpace:"nowrap", letterSpacing:"0.05em" }}>{label}</div>
        <div style={{ fontSize:"9px", fontWeight:700, color:col, letterSpacing:"0.06em" }}>
          {inv ? (on ? "ACTIVE" : "CLEAR") : (on ? "ONLINE" : "OFFLINE")}
        </div>
      </div>
    </div>
  );
}

export default function DeveloperDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("developerAuthToken");
    navigate("/developer/login");
  };

  const [adminName, setAdminName]   = useState("Developer");
  const [isLive, setIsLive]         = useState(false);
  const [clock, setClock]           = useState(new Date());
  const [uptime]                    = useState(Date.now());

  // System controls (for indicators)
  const [controls, setControls] = useState({
    admin_portal_enabled: true, admin_login_enabled: true,
    user_portal_enabled: true,  user_login_enabled: true,
    smtp_enabled: true,         server_lockdown: false,
    admin_donations_enabled: true,
  });

  // Stats
  const [stats, setStats] = useState({ users: 0, admins: 0, superadmins: 0, notices: 0 });

  // User Notices
  const [userNotices, setUserNotices]     = useState([]);
  const [noticesLoading, setNoticesLoading] = useState(true);
  const [showNoticeForm, setShowNoticeForm] = useState(false);
  const [noticeForm, setNoticeForm]       = useState({ title:"", content:"", link:"" });
  const [noticeProcessing, setNoticeProcessing] = useState(false);

  const getPosterDetails = (n) => {
    if (n.developerId) {
      const dev = devTeam.find(d => String(d._id) === String(n.developerId));
      if (dev) return { name: (dev.FirstName || "Dev") + " " + (dev.LastName || ""), email: dev.Email || dev.email || "No Email", role: "Super Admin", color: "#a78bfa" };
      return { name: "Super Admin", email: "Unknown", role: "Super Admin", color: "#a78bfa" };
    } else if (n.adminId || n.admin_id) {
      const admId = n.adminId || n.admin_id;
      const adm = adminTeam.find(a => String(a._id) === String(admId));
      if (adm) return { name: (adm.FirstName || "Admin") + " " + (adm.LastName || ""), email: adm.Email || adm.email || "No Email", role: "System Admin", color: "#fbbf24" };
      return { name: "System Admin", email: "Unknown", role: "System Admin", color: "#fbbf24" };
    }
    return null;
  };

  const [editingNoticeId, setEditingNoticeId]   = useState(null);

  // Admin Notices
  const [adminNotices, setAdminNotices]     = useState([]);
  const [adminNoticesLoading, setAdminNoticesLoading] = useState(true);
  const [showAdminNoticeForm, setShowAdminNoticeForm] = useState(false);
  const [adminNoticeForm, setAdminNoticeForm]       = useState({ title:"", content:"", link:"" });
  const [adminNoticeProcessing, setAdminNoticeProcessing] = useState(false);
  const [editingAdminNoticeId, setEditingAdminNoticeId]   = useState(null);

  // Extra User Content (Jobs, Events, Spotlights)
  const [jobs, setJobs] = useState([]);
  const [events, setEvents] = useState([]);
  const [stories, setStories] = useState([]);
  const [contentLoading, setContentLoading] = useState(true);

  const [userFeedPosts, setUserFeedPosts] = useState([]);
  const [inviteStats, setInviteStats] = useState({ userSent:0, userAcc:0, adminSent:0, adminAcc:0 });
  const [activeUserStats, setActiveUserStats] = useState({ active: 0, inactive: 0 });


  
  const fetchUserContent = async () => {
    setContentLoading(true);
    try {
      const [j, e, s, uInv, aInv, uPosts, uRes] = await Promise.all([
        axios.get(`${API}/developer/jobs`, { headers: { Authorization: `Bearer ${TOKEN()}` } }),
        axios.get(`${API}/developer/events`, { headers: { Authorization: `Bearer ${TOKEN()}` } }),
        axios.get(`${API}/developer/stories`, { headers: { Authorization: `Bearer ${TOKEN()}` } }),
        axios.get(`${API}/developer/user-invitations`, { headers: { Authorization: `Bearer ${TOKEN()}` } }).catch(()=>({data:{}})),
        axios.get(`${API}/developer/admin/invitations`, { headers: { Authorization: `Bearer ${TOKEN()}` } }).catch(()=>({data:{}})),
        axios.get(`${API}/developer/view/user-posts`, { headers: { Authorization: `Bearer ${TOKEN()}` } }).catch(()=>({data:{}})),
        axios.get(`${API}/developer/users`, { headers: { Authorization: `Bearer ${TOKEN()}` } }).catch(()=>({data:{}}))
      ]);
      
      setJobs(j.data?.jobs || []);
      setEvents(e.data?.events || (Array.isArray(e.data?.data) ? e.data.data : []));
      setStories(s.data?.stories || (Array.isArray(s.data?.data) ? s.data.data : []));
      
      const ui = uInv.data?.data || [];
      const ai = aInv.data?.data || [];
      setInviteStats({
        userSent: ui.length,
        userAcc: ui.filter(i => i.status === 'accepted').length,
        adminSent: ai.length,
        adminAcc: ai.filter(i => i.status === 'accepted').length
      });
      
      let allPosts = [];
      const postsData = uPosts.data?.data || [];
      postsData.forEach(uObj => {
        if (uObj.posts) {
          uObj.posts.forEach(p => {
            allPosts.push({ ...p, userDetails: uObj.user });
          });
        }
      });
      allPosts.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
      setUserFeedPosts(allPosts);
      
      const usersList = uRes.data?.users || [];
      // Calculate active/inactive based on isOnline or if they have posts
      const activeCount = usersList.filter(u => u.isOnline).length;
      setActiveUserStats({ active: activeCount, inactive: usersList.length - activeCount });
      
    } catch (err) {
      console.error("Content fetch error:", err);
    } finally {
      setContentLoading(false);
    }
  };


  useEffect(() => {
    fetchUserContent();
  }, []);


  // Developer team
  const [devTeam, setDevTeam]     = useState([]);
  const [devLoading, setDevLoading] = useState(true);

  // Admin team
  const [adminTeam, setAdminTeam]     = useState([]);
  const [adminLoading, setAdminLoading] = useState(true);

  // Clock
  useEffect(() => { const t = setInterval(() => setClock(new Date()), 1000); return () => clearInterval(t); }, []);

  // Live socket
  useEffect(() => {
    const onConnect    = () => setIsLive(true);
    const onDisconnect = () => setIsLive(false);
    setIsLive(socket.connected);
    socket.on("connect", onConnect); socket.on("disconnect", onDisconnect);
    return () => { socket.off("connect", onConnect); socket.off("disconnect", onDisconnect); };
  }, []);

  // Fetch system controls
  const fetchControls = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/developer/control-room/status`, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      setControls(p => ({ ...p, ...res.data.controls }));
    } catch { /* silently use defaults */ }
  }, []);

  // Fetch admin info + stats
  useEffect(() => {
    const fetchAll = async () => {
      try {
        const res = await axios.get(`${API}/developer/dashboard`, { headers: { Authorization: `Bearer ${TOKEN()}` } });
        if (res.status === 200) setAdminName(res.data.admin?.FirstName || "Developer");
      } catch { setAdminName("Developer"); }
    };
    fetchAll();
    fetchControls();
    fetchUserNotices();
    fetchAdminNotices();
    fetchDevTeam();
    fetchUserStats();
    fetchAdminTeam();
  }, []);

  // Fetch users and pending/accepted invitations
  const fetchUserStats = async () => {
    try {
      const [usersRes, invitesRes] = await Promise.all([
        axios.get(`${API}/developer/users`, { headers: { Authorization: `Bearer ${TOKEN()}` } }),
        axios.get(`${API}/developer/user-invitations`, { headers: { Authorization: `Bearer ${TOKEN()}` } })
      ]);
      const users = usersRes.data?.status === 1 ? usersRes.data.users : [];
      const invites = invitesRes.data?.status === 1 ? invitesRes.data.data : [];
      
      const pendingCount = invites.filter(i => i.status !== "accepted").length;
      const acceptedCount = invites.filter(i => i.status === "accepted").length;

      setStats(p => ({ ...p, users: users.length, pending: pendingCount, accepted: acceptedCount }));
    } catch { /* ignore */ }
  };

  // Socket: control changes
  useEffect(() => {
    const h = ({ key, value }) => setControls(p => ({ ...p, [key]: value }));
    socket.on("systemControlChanged", h);
    return () => socket.off("systemControlChanged", h);
  }, []);

  // User notices
  const fetchUserNotices = async () => {
    setNoticesLoading(true);
    try {
      const res = await axios.get(`${API}/developer/get-announcements`, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      const filtered = (res.data?.announcements || []).filter(a => a.target === "user");
      setUserNotices(filtered);
      setStats(p => ({ ...p, notices: filtered.length }));
    } catch { setUserNotices([]); }
    finally { setNoticesLoading(false); }
  };

  // Admin notices
  const fetchAdminNotices = async () => {
    setAdminNoticesLoading(true);
    try {
      const res = await axios.get(`${API}/developer/get-announcements`, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      const filtered = (res.data?.announcements || []).filter(a => a.target === "admin");
      setAdminNotices(filtered);
    } catch { setAdminNotices([]); }
    finally { setAdminNoticesLoading(false); }
  };

  // Developer team
  const fetchDevTeam = async () => {
    setDevLoading(true);
    try {
      const res = await axios.get(`${API}/developer/all`, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      setDevTeam(res.data?.developers || []);
      setStats(p => ({ ...p, superadmins: (res.data?.developers || []).length }));
    } catch { setDevTeam([]); }
    finally { setDevLoading(false); }
  };

  // Admin team
  const fetchAdminTeam = async () => {
    setAdminLoading(true);
    try {
      const res = await axios.get(`${API}/developer/admin/all-admins`, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      setAdminTeam(res.data?.admins || []);
      setStats(p => ({ ...p, admins: (res.data?.admins || []).length }));
    } catch { setAdminTeam([]); }
    finally { setAdminLoading(false); }
  };

  // Socket: notices
  useEffect(() => {
    const onNew     = (a) => {
      if (a.target === "user") { setUserNotices(p => p.some(x => x._id === a._id) ? p : [a, ...p]); setStats(p => ({ ...p, notices: p.notices + 1 })); }
      else if (a.target === "admin") { setAdminNotices(p => p.some(x => x._id === a._id) ? p : [a, ...p]); }
    };
    const onEdited  = (a) => {
      if (a.target === "user") setUserNotices(p => p.map(x => x._id === a._id ? a : x));
      else if (a.target === "admin") setAdminNotices(p => p.map(x => x._id === a._id ? a : x));
    };
    const onDeleted = (id) => {
      setUserNotices(p => { const n = p.filter(x => x._id !== id); setStats(s => ({ ...s, notices: n.length })); return n; });
      setAdminNotices(p => p.filter(x => x._id !== id));
    };
    socket.on("newAnnouncement", onNew); socket.on("announcementEdited", onEdited); socket.on("announcementDeleted", onDeleted);
    return () => { socket.off("newAnnouncement", onNew); socket.off("announcementEdited", onEdited); socket.off("announcementDeleted", onDeleted); };
  }, []);

  const handleNoticeSubmit = async () => {
    if (!noticeForm.title || !noticeForm.content) return alert("Title and content are required.");
    setNoticeProcessing(true);
    try {
      if (editingNoticeId) {
        await axios.put(`${API}/developer/update-announcement/${editingNoticeId}`, { ...noticeForm, target:"user" }, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      } else {
        await axios.post(`${API}/developer/create-announcement`, { ...noticeForm, target:"user" }, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      }
      setNoticeForm({ title:"", content:"", link:"" }); setShowNoticeForm(false); setEditingNoticeId(null);
      fetchUserNotices();
    } catch { alert("Failed to save notice."); }
    finally { setNoticeProcessing(false); }
  };

  const handleDeleteNotice = async (id) => {
    if (!window.confirm("Delete this notice?")) return;
    try {
      await axios.delete(`${API}/developer/delete-announcement/${id}`, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      setUserNotices(p => p.filter(a => a._id !== id));
    } catch { alert("Failed to delete."); }
  };

  const handleAdminNoticeSubmit = async () => {
    if (!adminNoticeForm.title || !adminNoticeForm.content) return alert("Title and content are required.");
    setAdminNoticeProcessing(true);
    try {
      if (editingAdminNoticeId) {
        await axios.put(`${API}/developer/update-announcement/${editingAdminNoticeId}`, { ...adminNoticeForm, target:"admin" }, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      } else {
        await axios.post(`${API}/developer/create-announcement`, { ...adminNoticeForm, target:"admin" }, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      }
      setAdminNoticeForm({ title:"", content:"", link:"" }); setShowAdminNoticeForm(false); setEditingAdminNoticeId(null);
      fetchAdminNotices();
    } catch { alert("Failed to save notice."); }
    finally { setAdminNoticeProcessing(false); }
  };

  const handleDeleteAdminNotice = async (id) => {
    if (!window.confirm("Delete this admin notice?")) return;
    try {
      await axios.delete(`${API}/developer/delete-announcement/${id}`, { headers: { Authorization: `Bearer ${TOKEN()}` } });
      setAdminNotices(p => p.filter(a => a._id !== id));
    } catch { alert("Failed to delete."); }
  };

  // Derived
  const getGreeting = () => { const h = clock.getHours(); if (h < 12) return "GOOD MORNING"; if (h < 17) return "GOOD AFTERNOON"; return "GOOD EVENING"; };
  const pad = n => String(n).padStart(2,"0");
  const timeStr = `${pad(clock.getHours())}:${pad(clock.getMinutes())}:${pad(clock.getSeconds())}`;
  const dateStr = clock.toLocaleDateString("en-GB", { day:"2-digit", month:"short", year:"numeric" }).toUpperCase();
  const uptimeStr = (() => { const s = Math.floor((Date.now() - uptime)/1000); return `${pad(Math.floor(s/3600))}:${pad(Math.floor((s%3600)/60))}:${pad(s%60)}`; })();
  const srvColor  = controls.server_lockdown ? "#f87171" : "#22c55e";

  return (
    <PageTransition locationKey={location.pathname}>
    <div style={{ height:"100vh", display:"flex", flexDirection:"column", background:"#030810", fontFamily:"'JetBrains Mono',monospace", overflow:"hidden", padding:"10px", gap:"8px" }}>

      {/* ── HUD BAR ── */}
      <div style={{ flexShrink:0, background:"#070c18", border:"1px solid #1a2540", borderRadius:"3px", padding:"6px 14px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:"16px" }}>
          <div>
            <div style={{ fontSize:"8px", color:"#1e3040", letterSpacing:"0.2em" }}>ALUMNI CONNECT / SUPERADMIN</div>
            <div style={{ fontSize:"12px", fontWeight:700, color:"#c9d6e3", letterSpacing:"0.08em" }}>COMMAND DASHBOARD</div>
          </div>
          <div style={{ width:"1px", height:"28px", background:"#1a2540" }} />
          <div style={{ display:"flex", alignItems:"center", gap:"7px" }}>
            <Dot color={srvColor} size={8} still={controls.server_lockdown} />
            <div>
              <div style={{ fontSize:"8px", color:"#1e3040", letterSpacing:"0.1em" }}>SERVER</div>
              <div style={{ fontSize:"11px", fontWeight:700, color:srvColor }}>{controls.server_lockdown ? "LOCKDOWN" : "OPERATIONAL"}</div>
            </div>
          </div>
          <div style={{ width:"1px", height:"28px", background:"#1a2540" }} />
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div>
              <div style={{ fontSize:"8px", color:"#1e3040", letterSpacing:"0.1em" }}>OPERATOR</div>
              <div style={{ fontSize:"11px", fontWeight:700, color:"#c9d6e3" }}>{getGreeting()}, {adminName.toUpperCase()}</div>
            </div>
            <button onClick={() => navigate(`${import.meta.env.VITE_DEVELOPER_ROUTE || ""}/developer/dashboard/batches`)} style={{ background:"#0d1526", color:"#60a5fa", padding:"4px 8px", fontSize:"9px", border:"1px solid #2563eb55", borderRadius:"2px", cursor:"pointer", fontFamily:"'JetBrains Mono',monospace" }}>
              🎓 Alumni Batches
            </button>
            <button onClick={() => setShowSettingsModal(true)} style={{ background:"#0d1526", color:"#a8bcc8", padding:"4px 8px", fontSize:"9px", border:"1px solid #1a2540", borderRadius:"2px", cursor:"pointer", fontFamily:"'JetBrains Mono',monospace" }}>
              ⚙️ Settings
            </button>
            <button onClick={handleLogout} style={{ background:"#f43f5e22", color:"#f43f5e", border:"1px solid #f43f5e", borderRadius:"2px", padding:"4px 8px", cursor:"pointer", fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", letterSpacing:"0.06em" }}>
              LOGOUT
            </button>
          </div>
          </div>
        </div>

        {/* ─ MAIN AREA ─ */}
        <div style={{ flex: 1, padding: "20px", overflowY: "auto", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gridAutoRows: "350px", gap: "20px", alignContent:"start" }}>

          {/* ─ System Statistics ─ */}
          <Panel title="System Statistics" badge="LIVE" badgeColor="#a78bfa" glow="#a78bfa">
            <div style={{ flex:1, padding: "15px", background:"#030810", display:"flex", flexDirection:"column", gap:"12px", overflowY:"auto" }}>
              
              <div style={{ display:"flex", justifyContent:"space-between", borderBottom:"1px solid #1a2540", paddingBottom:"8px" }}>
                <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>TOTAL USERS</span>
                <span style={{ color:"#34d399", fontSize:"14px", fontWeight:"bold" }}>{stats.users || 0}</span>
              </div>
              
              <div style={{ display:"flex", justifyContent:"space-between", borderBottom:"1px solid #1a2540", paddingBottom:"8px" }}>
                <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>ACTIVE / INACTIVE USERS</span>
                <span style={{ fontSize:"12px", fontWeight:"bold" }}>
                  <span style={{ color:"#22c55e" }}>{activeUserStats.active}</span>
                  <span style={{ color:"#475569", margin:"0 4px" }}>/</span>
                  <span style={{ color:"#ef4444" }}>{activeUserStats.inactive}</span>
                </span>
              </div>

              <div style={{ display:"flex", justifyContent:"space-between", borderBottom:"1px solid #1a2540", paddingBottom:"8px" }}>
                <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>USER INVITES (SENT/ACC)</span>
                <span style={{ fontSize:"12px", fontWeight:"bold" }}>
                  <span style={{ color:"#60a5fa" }}>{inviteStats.userSent}</span>
                  <span style={{ color:"#475569", margin:"0 4px" }}>/</span>
                  <span style={{ color:"#34d399" }}>{inviteStats.userAcc}</span>
                </span>
              </div>

              <div style={{ display:"flex", justifyContent:"space-between", borderBottom:"1px solid #1a2540", paddingBottom:"8px" }}>
                <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>ADMIN INVITES (SENT/ACC)</span>
                <span style={{ fontSize:"12px", fontWeight:"bold" }}>
                  <span style={{ color:"#f59e0b" }}>{inviteStats.adminSent}</span>
                  <span style={{ color:"#475569", margin:"0 4px" }}>/</span>
                  <span style={{ color:"#34d399" }}>{inviteStats.adminAcc}</span>
                </span>
              </div>
              
              <div style={{ display:"flex", justifyContent:"space-between", borderBottom:"1px solid #1a2540", paddingBottom:"8px" }}>
                <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>TOTAL ADMINS</span>
                <span style={{ color:"#fbbf24", fontSize:"14px", fontWeight:"bold" }}>{stats.admins || 0}</span>
              </div>
              
              <div style={{ display:"flex", justifyContent:"space-between" }}>
                <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>TOTAL SUPER ADMINS</span>
                <span style={{ color:"#a78bfa", fontSize:"14px", fontWeight:"bold" }}>{stats.superadmins || 0}</span>
              </div>

            </div>
          </Panel>

          {/* ─ User Notices ─ */}
          <Panel title="User Notices" badge={userNotices.length} badgeColor="#60a5fa" glow="#60a5fa">
            <div style={{ display: "flex", justifyContent: "space-between", padding: "10px", alignItems: "center", borderBottom: "1px solid #1a2540" }}>
              <div style={{ fontSize: "10px", color: "#a8bcc8", letterSpacing: "0.1em" }}>ACTIVE NOTICES</div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              </div>
            </div>

            {/* Form */}
            {showNoticeForm && (
              <div style={{ flexShrink:0, padding:"8px", borderBottom:"1px solid #111c2e", background:"#0a0f18", display:"flex", flexDirection:"column", gap:"6px" }}>
                <input placeholder="Notice title..." value={noticeForm.title} onChange={e => setNoticeForm(p => ({ ...p, title:e.target.value }))}
                  style={{ background:"#070c18", border:"1px solid #1a2540", borderRadius:"2px", padding:"5px 8px", fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", color:"#c9d6e3", outline:"none", width:"100%", boxSizing:"border-box" }} />
                <textarea placeholder="Notice content..." value={noticeForm.content} onChange={e => setNoticeForm(p => ({ ...p, content:e.target.value }))}
                  rows={3} style={{ background:"#070c18", border:"1px solid #1a2540", borderRadius:"2px", padding:"5px 8px", fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", color:"#c9d6e3", outline:"none", width:"100%", boxSizing:"border-box", resize:"none" }} />
                <input placeholder="Link (optional)..." value={noticeForm.link} onChange={e => setNoticeForm(p => ({ ...p, link:e.target.value }))}
                  style={{ background:"#070c18", border:"1px solid #1a2540", borderRadius:"2px", padding:"5px 8px", fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", color:"#c9d6e3", outline:"none", width:"100%", boxSizing:"border-box" }} />
                <button onClick={handleNoticeSubmit} disabled={noticeProcessing}
                  style={{ background:"#60a5fa22", border:"1px solid #60a5fa", borderRadius:"2px", padding:"4px 12px", cursor:"pointer", fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", color:"#60a5fa", alignSelf:"flex-end" }}>
                  {noticeProcessing ? "Saving..." : editingNoticeId ? "Update Notice" : "Broadcast Notice"}
                </button>
              </div>
            )}

            {/* Notices list */}
            <div style={{ flex:1, overflowY:"auto", background:"#030810" }}>
              {noticesLoading ? (
                <div style={{ padding:"30px", textAlign:"center", fontSize:"9px", color:"#1e3040" }}>Loading notices...</div>
              ) : userNotices.length === 0 ? (
                <div style={{ padding:"30px", textAlign:"center" }}>
                  <div style={{ fontSize:"9px", color:"#1e3040", letterSpacing:"0.1em" }}>NO ACTIVE NOTICES</div>
                </div>
              ) : userNotices.map((n, i) => (
                <div key={n._id}
                  style={{ padding:"10px 12px", borderBottom:"1px solid #0d1526", background: i%2===0?"transparent":"#070c18" }}
                  onMouseEnter={e => e.currentTarget.style.background="#0d1526"}
                  onMouseLeave={e => e.currentTarget.style.background=i%2===0?"transparent":"#070c18"}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:"8px", marginBottom:"4px" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:"6px" }}>
                      <Dot color="#60a5fa" size={5} />
                      <span style={{ fontSize:"10px", fontWeight:700, color:"#a8bcc8", letterSpacing:"0.04em" }}>{n.title}</span>
                    </div>
                  </div>
                  <div style={{ fontSize:"9px", color:"#243344", lineHeight:1.7, paddingLeft:"11px" }}>{n.content || n.message}</div>
                  {n.link && <a href={n.link} target="_blank" rel="noreferrer" style={{ fontSize:"8px", color:"#4a90a4", paddingLeft:"11px", display:"block", marginTop:"2px" }}>🔗 {n.link}</a>}

                {(() => {
                  const poster = getPosterDetails(n);
                  return poster ? (
                    <div style={{ display:"flex", alignItems:"center", gap:"6px", paddingLeft:"11px", marginTop:"6px", marginBottom:"2px" }}>
                      <div style={{ padding:"2px 4px", background:poster.color+"11", border:`1px solid ${poster.color}44`, borderRadius:"2px", fontSize:"7px", color:poster.color, letterSpacing:"0.1em" }}>{poster.role.toUpperCase()}</div>
                      <div style={{ fontSize:"8.5px", color:"#a8bcc8" }}>{poster.name}</div>
                      <div style={{ fontSize:"8.5px", color:"#1e3040" }}>{poster.email}</div>
                    </div>
                  ) : null;
                })()}

                  <div style={{ fontSize:"8px", color:"#1a2f40", paddingLeft:"11px", marginTop:"4px" }}>
                    {new Date(n.createdAt || n.created_at).toLocaleDateString("en-GB", { day:"2-digit", month:"short", year:"numeric" })}
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          {/* ─ Admin Notices ─ */}
          <Panel title="Admin Notices" badge={adminNotices.length} badgeColor="#f43f5e" glow="#f43f5e">
            <div style={{ display: "flex", justifyContent: "space-between", padding: "10px", alignItems: "center", borderBottom: "1px solid #1a2540" }}>
              <div style={{ fontSize: "10px", color: "#a8bcc8", letterSpacing: "0.1em" }}>ACTIVE ADMIN NOTICES</div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              </div>
            </div>

            {/* Form */}
            {showAdminNoticeForm && (
              <div style={{ flexShrink:0, padding:"8px", borderBottom:"1px solid #111c2e", background:"#0a0f18", display:"flex", flexDirection:"column", gap:"6px" }}>
                <input placeholder="Notice title..." value={adminNoticeForm.title} onChange={e => setAdminNoticeForm(p => ({ ...p, title:e.target.value }))}
                  style={{ background:"#070c18", border:"1px solid #1a2540", borderRadius:"2px", padding:"5px 8px", fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", color:"#c9d6e3", outline:"none", width:"100%", boxSizing:"border-box" }} />
                <textarea placeholder="Notice content..." value={adminNoticeForm.content} onChange={e => setAdminNoticeForm(p => ({ ...p, content:e.target.value }))}
                  rows={3} style={{ background:"#070c18", border:"1px solid #1a2540", borderRadius:"2px", padding:"5px 8px", fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", color:"#c9d6e3", outline:"none", width:"100%", boxSizing:"border-box", resize:"none" }} />
                <input placeholder="Link (optional)..." value={adminNoticeForm.link} onChange={e => setAdminNoticeForm(p => ({ ...p, link:e.target.value }))}
                  style={{ background:"#070c18", border:"1px solid #1a2540", borderRadius:"2px", padding:"5px 8px", fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", color:"#c9d6e3", outline:"none", width:"100%", boxSizing:"border-box" }} />
                <button onClick={handleAdminNoticeSubmit} disabled={adminNoticeProcessing}
                  style={{ background:"#f43f5e22", border:"1px solid #f43f5e", borderRadius:"2px", padding:"4px 12px", cursor:"pointer", fontFamily:"'JetBrains Mono',monospace", fontSize:"9px", color:"#f43f5e", alignSelf:"flex-end" }}>
                  {adminNoticeProcessing ? "Saving..." : editingAdminNoticeId ? "Update Notice" : "Broadcast Notice"}
                </button>
              </div>
            )}

            {/* Notices list */}
            <div style={{ flex:1, overflowY:"auto", background:"#030810" }}>
              {adminNoticesLoading ? (
                <div style={{ padding:"30px", textAlign:"center", fontSize:"9px", color:"#1e3040" }}>Loading notices...</div>
              ) : adminNotices.length === 0 ? (
                <div style={{ padding:"30px", textAlign:"center" }}>
                  <div style={{ fontSize:"9px", color:"#1e3040", letterSpacing:"0.1em" }}>NO ACTIVE ADMIN NOTICES</div>
                </div>
              ) : adminNotices.map((n, i) => (
                <div key={n._id}
                  style={{ padding:"10px 12px", borderBottom:"1px solid #0d1526", background: i%2===0?"transparent":"#070c18" }}
                  onMouseEnter={e => e.currentTarget.style.background="#0d1526"}
                  onMouseLeave={e => e.currentTarget.style.background=i%2===0?"transparent":"#070c18"}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:"8px", marginBottom:"4px" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:"6px" }}>
                      <Dot color="#f43f5e" size={5} still />
                      <span style={{ fontSize:"10px", fontWeight:700, color:"#a8bcc8", letterSpacing:"0.04em" }}>{n.title}</span>
                      
                    </div>
                    {/* Action buttons removed as requested */}
                  </div>
                  <div style={{ fontSize:"9px", color:"#243344", lineHeight:1.7, paddingLeft:"11px" }}>{n.content || n.message}</div>
                  {n.link && <a href={n.link} target="_blank" rel="noreferrer" style={{ fontSize:"8px", color:"#4a90a4", paddingLeft:"11px", display:"block", marginTop:"2px" }}>🔗 {n.link}</a>}

                {(() => {
                  const poster = getPosterDetails(n);
                  return poster ? (
                    <div style={{ display:"flex", alignItems:"center", gap:"6px", paddingLeft:"11px", marginTop:"6px", marginBottom:"2px" }}>
                      <div style={{ padding:"2px 4px", background:poster.color+"11", border:`1px solid ${poster.color}44`, borderRadius:"2px", fontSize:"7px", color:poster.color, letterSpacing:"0.1em" }}>{poster.role.toUpperCase()}</div>
                      <div style={{ fontSize:"8.5px", color:"#a8bcc8" }}>{poster.name}</div>
                      <div style={{ fontSize:"8.5px", color:"#1e3040" }}>{poster.email}</div>
                    </div>
                  ) : null;
                })()}

                  <div style={{ fontSize:"8px", color:"#1a2f40", paddingLeft:"11px", marginTop:"4px" }}>
                    {new Date(n.createdAt || n.created_at).toLocaleDateString("en-GB", { day:"2-digit", month:"short", year:"numeric" })}
                  </div>
                </div>
              ))}
            </div>
          </Panel>

        {/* ─ Developer Team ─ */}
        <Panel title="Developer Team — Roster" badge={`${devTeam.length} members`} badgeColor="#a78bfa" glow="#a78bfa">
          <div style={{ flex:1, overflowY:"auto", background:"#030810" }}>
            {devLoading ? (
              <div style={{ padding:"30px", textAlign:"center", fontSize:"9px", color:"#1e3040" }}>Loading team roster...</div>
            ) : devTeam.length === 0 ? (
              <div style={{ padding:"30px", textAlign:"center" }}>
                <div style={{ fontSize:"24px", marginBottom:"8px", opacity:0.3 }}>👤</div>
                <div style={{ fontSize:"9px", color:"#1e3040", letterSpacing:"0.1em" }}>NO DEVELOPERS REGISTERED</div>
              </div>
            ) : devTeam.map((dev, i) => (
              <div key={dev._id || i}
                style={{ padding:"10px 12px", borderBottom:"1px solid #0d1526", display:"flex", alignItems:"center", gap:"10px", background: i%2===0?"transparent":"#070c18" }}
                onMouseEnter={e => e.currentTarget.style.background="#0d1526"}
                onMouseLeave={e => e.currentTarget.style.background=i%2===0?"transparent":"#070c18"}>
                {/* Avatar */}
                <div style={{ width:"32px", height:"32px", borderRadius:"50%", border:"1px solid #a78bfa44", background: dev.profileImage?"transparent":"#1a1040", flexShrink:0, overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  {dev.profileImage
                    ? <img src={dev.profileImage} alt={dev.FirstName} style={{ width:"100%", height:"100%", objectFit:"cover" }} />
                    : <span style={{ fontSize:"12px", fontWeight:700, color:"#a78bfa" }}>{(dev.FirstName||"?")[0].toUpperCase()}</span>
                  }
                </div>
                {/* Info */}
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:"10px", fontWeight:700, color:"#a8bcc8", letterSpacing:"0.04em" }}>{dev.FirstName} {dev.LastName}</div>
                  <div style={{ fontSize:"9px", color:"#1e3040", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{dev.Email}</div>
                </div>
                {/* Status */}
                <div style={{ display:"flex", alignItems:"center", gap:"5px", flexShrink:0 }}>
                  <Dot color={dev.isOnline ? "#22c55e" : "#2d3748"} size={5} still={!dev.isOnline} />
                  <span style={{ fontSize:"8px", color: dev.isOnline?"#22c55e":"#2d3748", letterSpacing:"0.06em" }}>{dev.isOnline ? "ONLINE" : "AWAY"}</span>
                </div>
                <div style={{ background:"#1a1040", border:"1px solid #a78bfa33", borderRadius:"2px", padding:"2px 7px", fontSize:"8px", color:"#a78bfa", letterSpacing:"0.06em", flexShrink:0 }}>
                  SUPER ADMIN
                </div>
              </div>
            ))}
          </div>
        </Panel>

        {/* User Stats */}
        
<Panel title="System Statistics" badge="LIVE" badgeColor="#a78bfa" glow="#a78bfa">
  <div style={{ flex:1, padding: "15px", background:"#030810", display:"flex", flexDirection:"column", gap:"12px", overflowY:"auto" }}>
    
    <div style={{ display:"flex", justifyContent:"space-between", borderBottom:"1px solid #1a2540", paddingBottom:"8px" }}>
      <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>TOTAL USERS</span>
      <span style={{ color:"#34d399", fontSize:"14px", fontWeight:"bold" }}>{stats.users || 0}</span>
    </div>
    
    <div style={{ display:"flex", justifyContent:"space-between", borderBottom:"1px solid #1a2540", paddingBottom:"8px" }}>
      <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>ACTIVE / INACTIVE USERS</span>
      <span style={{ fontSize:"12px", fontWeight:"bold" }}>
        <span style={{ color:"#22c55e" }}>{activeUserStats.active}</span>
        <span style={{ color:"#475569", margin:"0 4px" }}>/</span>
        <span style={{ color:"#ef4444" }}>{activeUserStats.inactive}</span>
      </span>
    </div>

    <div style={{ display:"flex", justifyContent:"space-between", borderBottom:"1px solid #1a2540", paddingBottom:"8px" }}>
      <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>USER INVITES (SENT/ACC)</span>
      <span style={{ fontSize:"12px", fontWeight:"bold" }}>
        <span style={{ color:"#60a5fa" }}>{inviteStats.userSent}</span>
        <span style={{ color:"#475569", margin:"0 4px" }}>/</span>
        <span style={{ color:"#34d399" }}>{inviteStats.userAcc}</span>
      </span>
    </div>

    <div style={{ display:"flex", justifyContent:"space-between", borderBottom:"1px solid #1a2540", paddingBottom:"8px" }}>
      <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>ADMIN INVITES (SENT/ACC)</span>
      <span style={{ fontSize:"12px", fontWeight:"bold" }}>
        <span style={{ color:"#f59e0b" }}>{inviteStats.adminSent}</span>
        <span style={{ color:"#475569", margin:"0 4px" }}>/</span>
        <span style={{ color:"#34d399" }}>{inviteStats.adminAcc}</span>
      </span>
    </div>
    
    <div style={{ display:"flex", justifyContent:"space-between", borderBottom:"1px solid #1a2540", paddingBottom:"8px" }}>
      <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>TOTAL ADMINS</span>
      <span style={{ color:"#fbbf24", fontSize:"14px", fontWeight:"bold" }}>{stats.admins || 0}</span>
    </div>
    
    <div style={{ display:"flex", justifyContent:"space-between" }}>
      <span style={{ color:"#1e3040", fontSize:"9px", letterSpacing:"0.1em" }}>TOTAL SUPER ADMINS</span>
      <span style={{ color:"#a78bfa", fontSize:"14px", fontWeight:"bold" }}>{stats.superadmins || 0}</span>
    </div>

  </div>
</Panel>


        {/* Admin Team */}
        <Panel title="System Admins - Roster" badge={`${adminTeam.length} members`} badgeColor="#f59e0b" glow="#f59e0b">
          <div style={{ flex:1, overflowY:"auto", background:"#030810" }}>
            {adminLoading ? (
              <div style={{ padding:"30px", textAlign:"center", fontSize:"9px", color:"#1e3040" }}>Loading admin roster...</div>
            ) : adminTeam.length === 0 ? (
              <div style={{ padding:"30px", textAlign:"center" }}>
                <div style={{ fontSize:"24px", marginBottom:"8px", opacity:0.3 }}>dY`</div>
                <div style={{ fontSize:"9px", color:"#1e3040", letterSpacing:"0.1em" }}>NO ADMINS REGISTERED</div>
              </div>
            ) : adminTeam.map((adm, i) => (
              <div key={adm._id || i}
                style={{ padding:"10px 12px", borderBottom:"1px solid #0d1526", display:"flex", alignItems:"center", gap:"10px", background: i%2===0?"transparent":"#070c18" }}
                onMouseEnter={e => e.currentTarget.style.background="#0d1526"}
                onMouseLeave={e => e.currentTarget.style.background=i%2===0?"transparent":"#070c18"}>
                <div style={{ width:"32px", height:"32px", borderRadius:"50%", border:"1px solid #f59e0b44", background:"#1a1505", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <span style={{ fontSize:"12px", fontWeight:700, color:"#f59e0b" }}>
                    {(adm.FirstName||"?")[0].toUpperCase()}{(adm.LastName||"")[0]?.toUpperCase() || ""}
                  </span>
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:"6px", marginBottom:"3px" }}>
                    <div style={{ fontSize:"10px", fontWeight:700, color:"#c9d6e3", letterSpacing:"0.04em" }}>{adm.FirstName} {adm.LastName}</div>
                  </div>
                  <div style={{ fontSize:"9px", color:"#3d6070", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                    {adm.Email}
                  </div>
                </div>
                <div style={{ background:"#1a1505", border:"1px solid #f59e0b33", borderRadius:"2px", padding:"2px 7px", fontSize:"8px", color:"#f59e0b", letterSpacing:"0.06em", flexShrink:0 }}>
                  ADMIN
                </div>
              </div>
            ))}
          </div>
        </Panel>

        {/* ─ Jobs ─ */}
        <Panel title="Jobs (User Portal)" badge={`${jobs?.length || 0} active`} badgeColor="#34d399" glow="#34d399">
          <div style={{ flex:1, overflowY:"auto", background:"#030810" }}>
            {contentLoading ? (
              <div style={{ padding:"30px", textAlign:"center", fontSize:"9px", color:"#1e3040" }}>Loading jobs...</div>
            ) : !jobs || jobs.length === 0 ? (
              <div style={{ padding:"30px", textAlign:"center" }}>
                <div style={{ fontSize:"24px", marginBottom:"8px", opacity:0.3 }}>💼</div>
                <div style={{ fontSize:"9px", color:"#1e3040", letterSpacing:"0.1em" }}>NO JOBS POSTED</div>
              </div>
            ) : jobs.map((n, i) => (
              <div key={n._id || i} style={{ padding:"10px 12px", borderBottom:"1px solid #0d1526", background: i%2===0?"transparent":"#070c18" }}>
                <div style={{ display:"flex", alignItems:"center", gap:"6px", marginBottom:"4px" }}>
                  <Dot color="#34d399" size={5} still />
                  <span style={{ fontSize:"10px", fontWeight:700, color:"#a8bcc8", letterSpacing:"0.04em" }}>{n.title || n.JobTitle}</span>
                </div>
                <div style={{ fontSize:"9px", color:"#243344", lineHeight:1.7, paddingLeft:"11px" }}>{n.company || n.Company || "Unknown Company"} — {n.location || n.Location || "Remote"}</div>
                {(() => {
                  const poster = getPosterDetails({ developerId: n.developer_id, adminId: n.admin_id || n.postedBy });
                  return poster ? (
                    <div style={{ display:"flex", alignItems:"center", gap:"6px", paddingLeft:"11px", marginTop:"6px", marginBottom:"2px" }}>
                      <div style={{ padding:"2px 4px", background:poster.color+"11", border:`1px solid ${poster.color}44`, borderRadius:"2px", fontSize:"7px", color:poster.color, letterSpacing:"0.1em" }}>{poster.role.toUpperCase()}</div>
                      <div style={{ fontSize:"8.5px", color:"#a8bcc8" }}>{poster.name}</div>
                    </div>
                  ) : null;
                })()}
              </div>
            ))}
          </div>
        </Panel>

        {/* ─ Events ─ */}
        <Panel title="Events (User Portal)" badge={`${events?.length || 0} active`} badgeColor="#f59e0b" glow="#f59e0b">
          <div style={{ flex:1, overflowY:"auto", background:"#030810" }}>
            {contentLoading ? (
              <div style={{ padding:"30px", textAlign:"center", fontSize:"9px", color:"#1e3040" }}>Loading events...</div>
            ) : !events || events.length === 0 ? (
              <div style={{ padding:"30px", textAlign:"center" }}>
                <div style={{ fontSize:"24px", marginBottom:"8px", opacity:0.3 }}>📅</div>
                <div style={{ fontSize:"9px", color:"#1e3040", letterSpacing:"0.1em" }}>NO EVENTS POSTED</div>
              </div>
            ) : events.map((n, i) => (
              <div key={n._id || i} style={{ padding:"10px 12px", borderBottom:"1px solid #0d1526", background: i%2===0?"transparent":"#070c18" }}>
                <div style={{ display:"flex", alignItems:"center", gap:"6px", marginBottom:"4px" }}>
                  <Dot color="#f59e0b" size={5} still />
                  <span style={{ fontSize:"10px", fontWeight:700, color:"#a8bcc8", letterSpacing:"0.04em" }}>{n.title || n.EventName}</span>
                </div>
                <div style={{ fontSize:"9px", color:"#243344", lineHeight:1.7, paddingLeft:"11px" }}>{new Date(n.date || n.EventDate || n.createdAt).toLocaleDateString()} — {n.location || n.Location || "Online"}</div>
                {(() => {
                  const poster = getPosterDetails({ developerId: n.developer_id, adminId: n.admin_id || n.postedBy });
                  return poster ? (
                    <div style={{ display:"flex", alignItems:"center", gap:"6px", paddingLeft:"11px", marginTop:"6px", marginBottom:"2px" }}>
                      <div style={{ padding:"2px 4px", background:poster.color+"11", border:`1px solid ${poster.color}44`, borderRadius:"2px", fontSize:"7px", color:poster.color, letterSpacing:"0.1em" }}>{poster.role.toUpperCase()}</div>
                      <div style={{ fontSize:"8.5px", color:"#a8bcc8" }}>{poster.name}</div>
                    </div>
                  ) : null;
                })()}
              </div>
            ))}
          </div>
        </Panel>

        {/* ─ Spotlights ─ */}
        <Panel title="Spotlights (User Portal)" badge={`${stories?.length || 0} active`} badgeColor="#c084fc" glow="#c084fc">
          <div style={{ flex:1, overflowY:"auto", background:"#030810" }}>
            {contentLoading ? (
              <div style={{ padding:"30px", textAlign:"center", fontSize:"9px", color:"#1e3040" }}>Loading spotlights...</div>
            ) : !stories || stories.length === 0 ? (
              <div style={{ padding:"30px", textAlign:"center" }}>
                <div style={{ fontSize:"24px", marginBottom:"8px", opacity:0.3 }}>✨</div>
                <div style={{ fontSize:"9px", color:"#1e3040", letterSpacing:"0.1em" }}>NO SPOTLIGHTS POSTED</div>
              </div>
            ) : stories.map((n, i) => (
              <div key={n._id || i} style={{ padding:"10px 12px", borderBottom:"1px solid #0d1526", background: i%2===0?"transparent":"#070c18" }}>
                <div style={{ display:"flex", alignItems:"center", gap:"6px", marginBottom:"4px" }}>
                  <Dot color="#c084fc" size={5} still />
                  <span style={{ fontSize:"10px", fontWeight:700, color:"#a8bcc8", letterSpacing:"0.04em" }}>{n.title || n.StoryTitle || "Alumni Spotlight"}</span>
                </div>
                <div style={{ fontSize:"9px", color:"#243344", lineHeight:1.7, paddingLeft:"11px" }}>{(n.content || n.StoryContent || "").substring(0,60)}...</div>
                {(() => {
                  const poster = getPosterDetails({ developerId: n.developer_id, adminId: n.admin_id || n.postedBy });
                  return poster ? (
                    <div style={{ display:"flex", alignItems:"center", gap:"6px", paddingLeft:"11px", marginTop:"6px", marginBottom:"2px" }}>
                      <div style={{ padding:"2px 4px", background:poster.color+"11", border:`1px solid ${poster.color}44`, borderRadius:"2px", fontSize:"7px", color:poster.color, letterSpacing:"0.1em" }}>{poster.role.toUpperCase()}</div>
                      <div style={{ fontSize:"8.5px", color:"#a8bcc8" }}>{poster.name}</div>
                    </div>
                  ) : null;
                })()}
              </div>
            ))}
          </div>
        </Panel>

        {/* ─ User Feed Posts ─ */}
        <Panel title="User Feed Posts" badge={`${userFeedPosts.length} posts`} badgeColor="#f43f5e" glow="#f43f5e">
          <div style={{ flex:1, overflowY:"auto", background:"#030810" }}>
            {contentLoading ? (
              <div style={{ padding:"30px", textAlign:"center", fontSize:"9px", color:"#1e3040" }}>Loading posts...</div>
            ) : userFeedPosts.length === 0 ? (
              <div style={{ padding:"30px", textAlign:"center" }}>
                <div style={{ fontSize:"24px", marginBottom:"8px", opacity:0.3 }}>📝</div>
                <div style={{ fontSize:"9px", color:"#1e3040", letterSpacing:"0.1em" }}>NO USER POSTS</div>
              </div>
            ) : userFeedPosts.map((p, i) => (
              <div key={p._id || i} style={{ padding:"10px 12px", borderBottom:"1px solid #0d1526", background: i%2===0?"transparent":"#070c18" }}>
                <div style={{ display:"flex", alignItems:"center", gap:"6px", marginBottom:"4px" }}>
                  <Dot color="#f43f5e" size={5} still />
                  <span style={{ fontSize:"10px", fontWeight:700, color:"#a8bcc8", letterSpacing:"0.04em" }}>{p.userDetails?.FirstName} {p.userDetails?.LastName}</span>
                </div>
                <div style={{ fontSize:"9px", color:"#243344", lineHeight:1.7, paddingLeft:"11px" }}>{p.caption || p.content || "No text"}</div>
                {p.mediaUrl && <a href={p.mediaUrl} target="_blank" rel="noreferrer" style={{ fontSize:"8px", color:"#4a90a4", paddingLeft:"11px", display:"block", marginTop:"4px" }}>[Attached Media]</a>}
                <div style={{ fontSize:"8px", color:"#1a2f40", paddingLeft:"11px", marginTop:"4px" }}>
                  {new Date(p.createdAt).toLocaleDateString()} — {p.likes?.length||0} Likes, {p.comments?.length||0} Comments
                </div>
              </div>
            ))}
          </div>
        </Panel>

      </div>
    </div>
    <style>{`@keyframes sonar { 0% { transform:scale(1); opacity:0.3; } 100% { transform:scale(3.5); opacity:0; } }`}</style>
    </PageTransition>
  );
}
