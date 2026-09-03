import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import axios from "../../apis/axios";
import socket from "../../socket/socket";
import { PageTransition } from "../../components/layout";

const API = import.meta.env.VITE_DEVELOPER_API_URL;
const TOKEN = () => localStorage.getItem("developerAuthToken");

function timeAgo(dateStr) {
  if (!dateStr) return "—";
  const ms = Date.now() - new Date(dateStr);
  const m = Math.floor(ms / 60000), h = Math.floor(ms / 3600000), d = Math.floor(ms / 86400000);
  if (m < 1) return "Just now"; if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`; return `${d}d ago`;
}

export default function DeveloperAnnouncements() {
  const location = useLocation();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", content: "", type: "info" });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [editingNoticeId, setEditingNoticeId] = useState(null);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/developer/get-announcements`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      setAnnouncements(res.data.announcements || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  
  useEffect(() => {
    const onNew = (a) => setAnnouncements(prev => [a, ...prev]);
    const onEdited = (a) => setAnnouncements(prev => prev.map(p => p._id === a._id ? a : p));
    const onDeleted = (id) => setAnnouncements(prev => prev.filter(a => a._id !== id));
    socket.on("newAnnouncement", onNew);
    socket.on("announcementEdited", onEdited);
    socket.on("announcementDeleted", onDeleted);
    return () => { 
      socket.off("newAnnouncement", onNew); 
      socket.off("announcementEdited", onEdited);
      socket.off("announcementDeleted", onDeleted); 
    };
  }, []);


  
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) { setFormError("Title and message are required."); return; }
    setSubmitting(true); setFormError("");
    try {
      if (editingNoticeId) {
        await axios.put(`${API}/developer/update-announcement/${editingNoticeId}`, { ...form, target: "user" }, {
          headers: { Authorization: `Bearer ${TOKEN()}` },
        });
      } else {
        await axios.post(`${API}/developer/create-announcement`, { ...form, target: "user" }, {
          headers: { Authorization: `Bearer ${TOKEN()}` },
        });
      }
      setForm({ title: "", content: "", type: "info" });
      setShowForm(false);
      setEditingNoticeId(null);
      fetchAnnouncements();
    } catch (e) { setFormError(e.response?.data?.message || "An error occurred."); }
    finally { setSubmitting(false); }
  };

  
  const handleEdit = (a) => {
    setForm({ title: a.title, content: a.content, type: a.type });
    setEditingNoticeId(a._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this announcement?")) return;
    try {
      await axios.delete(`${API}/developer/delete-announcement/${id}`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      setAnnouncements(prev => prev.filter(a => a._id !== id));
    } catch (e) { alert("Failed to delete."); }
  };

  const typeConfig = {
    info:    { label: "INFO",    cls: "cr-badge-blue" },
    warning: { label: "WARNING", cls: "cr-badge-amber" },
    urgent:  { label: "URGENT",  cls: "cr-badge-red" },
    success: { label: "SUCCESS", cls: "cr-badge-green" },
  };

  return (
    <PageTransition locationKey={location.pathname}>
      <div className="cr-page">
        {/* Page Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#6b7280", marginBottom: "3px" }}>Communications</div>
            <div style={{ fontSize: "18px", fontWeight: 700, color: "#111827" }}>User Notices</div>
          </div>
          <button
            onClick={() => { setShowForm(!showForm); if(showForm) { setEditingNoticeId(null); setForm({ title: "", content: "", type: "info" }); } }}
            className={`cr-btn ${showForm ? "cr-btn-secondary" : "cr-btn-primary"}`}
          >
            {showForm ? (
              <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> Cancel</>
            ) : (
              <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> New Announcement</>
            )}
          </button>
        </div>

        {/* Compose Panel */}
        {showForm && (
          <div className="cr-panel">
            <div className="cr-panel-header">
              <span className="cr-panel-title">{editingNoticeId ? "Edit Announcement" : "Compose Announcement"}</span>
            </div>
            <div style={{ padding: "16px" }}>
              {formError && (
                <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderLeft: "3px solid #dc2626", padding: "8px 12px", borderRadius: "3px", fontSize: "12px", color: "#b91c1c", marginBottom: "12px" }}>
                  {formError}
                </div>
              )}
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "12px" }}>
                  <div>
                    <label className="cr-label">Title</label>
                    <input className="cr-input" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Announcement title" required />
                  </div>
                  <div>
                    <label className="cr-label">Type</label>
                    <select className="cr-input" style={{ width: "120px" }} value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
                      <option value="info">Info</option>
                      <option value="warning">Warning</option>
                      <option value="urgent">Urgent</option>
                      <option value="success">Success</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="cr-label">Message</label>
                  <textarea className="cr-input" value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} placeholder="Write your announcement here..." rows={4} style={{ resize: "vertical" }} required />
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                  <button type="button" onClick={() => { setShowForm(false); setEditingNoticeId(null); setForm({ title: "", content: "", type: "info" }); }} className="cr-btn cr-btn-secondary">Cancel</button>
                  <button type="submit" disabled={submitting} className="cr-btn cr-btn-primary">
                    {submitting ? "Saving..." : (editingNoticeId ? "Save Changes" : "Post Announcement")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Announcements Table */}
        <div className="cr-panel">
          <div className="cr-panel-header">
            <span className="cr-panel-title">All Announcements</span>
            {!loading && <span className="cr-badge cr-badge-gray">{announcements.length} total</span>}
          </div>

          {loading ? (
            <div style={{ padding: "32px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading announcements...</div>
          ) : announcements.length === 0 ? (
            <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32" style={{ margin: "0 auto 10px", display: "block", color: "#d1d5db" }}><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>
              <div style={{ fontSize: "13px", fontWeight: 600 }}>No announcements posted yet</div>
            </div>
          ) : (
            <table className="cr-table">
              <thead>
                <tr>
                  <th style={{ width: "80px" }}>Type</th>
                  <th>Title</th>
                  <th>Message</th>
                  <th style={{ width: "100px" }}>Posted</th>
                  <th style={{ width: "80px" }}></th>
                </tr>
              </thead>
              <tbody>
                {announcements.map(a => {
                  const cfg = typeConfig[a.type] || typeConfig.info;
                  return (
                    <tr key={a._id}>
                      <td><span className={`cr-badge ${cfg.cls}`}>{cfg.label}</span></td>
                      <td style={{ fontWeight: 600, color: "#111827", fontSize: "13px" }}>{a.title}</td>
                      <td style={{ color: "#6b7280", fontSize: "12px", maxWidth: "300px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.content}</td>
                      <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af", whiteSpace: "nowrap" }}>{timeAgo(a.createdAt)}</td>
                      <td style={{ display:"flex", gap:"4px" }}>

                        <button
                          onClick={() => handleEdit(a)}
                          className="cr-btn cr-btn-ghost"
                          style={{ padding: "4px 6px", color: "#9ca3af" }}
                          onMouseEnter={e => e.currentTarget.style.color = "#3b82f6"}
                          onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        </button>
                        <button
                          onClick={() => handleDelete(a._id)}
                          className="cr-btn cr-btn-ghost"
                          style={{ padding: "4px 6px", color: "#9ca3af" }}
                          onMouseEnter={e => e.currentTarget.style.color = "#dc2626"}
                          onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
