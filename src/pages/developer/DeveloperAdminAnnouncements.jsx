import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { PageTransition } from '../../components/layout';
import axios from "../../apis/axios";
import { Toast } from '../../utils';
import socket from '../../socket/socket';

const DeveloperAdminAnnouncements = () => {
  const location = useLocation();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formProcessing, setFormProcessing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ title: '', content: '', link: '' });

  useEffect(() => { fetchAnnouncements(); }, []);

  useEffect(() => {
    const handleNewAnnouncement = (ann) => {
      if (ann.target === 'admin') {
        setAnnouncements(prev => { const exists = prev.some(a => a._id === ann._id); if (exists) return prev; return [ann, ...prev]; });
      }
    };
    const handleAnnouncementEdited = (editedAnn) => {
      if (editedAnn.target === 'admin') setAnnouncements(prev => prev.map(a => a._id === editedAnn._id ? editedAnn : a));
    };
    const handleAnnouncementDeleted = (id) => setAnnouncements(prev => prev.filter(a => a._id !== id));
    socket.on("newAnnouncement", handleNewAnnouncement);
    socket.on("announcementEdited", handleAnnouncementEdited);
    socket.on("announcementDeleted", handleAnnouncementDeleted);
    return () => {
      socket.off("newAnnouncement", handleNewAnnouncement);
      socket.off("announcementEdited", handleAnnouncementEdited);
      socket.off("announcementDeleted", handleAnnouncementDeleted);
    };
  }, []);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("developerAuthToken");
      const res = await axios.get(
        `${import.meta.env.VITE_DEVELOPER_API_URL}/developer/get-announcements`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.announcements) {
        setAnnouncements(res.data.announcements.filter(a => a.target === 'admin'));
      } else { setAnnouncements([]); }
    } catch { setError("Failed to load."); }
    finally { setLoading(false); }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setFormProcessing(true);
    try {
      const token = localStorage.getItem("developerAuthToken");
      if (editingId) {
        const res = await axios.put(
          `${import.meta.env.VITE_DEVELOPER_API_URL}/developer/update-announcement/${editingId}`,
          { title: formData.title, content: formData.content, target: 'admin' },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.status === 200) { Toast.success("Notice updated"); setShowForm(false); setAnnouncements(prev => prev.map(a => a._id === editingId ? res.data.announcement : a)); resetForm(); }
      } else {
        const res = await axios.post(
          `${import.meta.env.VITE_DEVELOPER_API_URL}/developer/create-announcement`,
          { title: formData.title, content: formData.content, target: 'admin' },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.status === 201 || res.status === 200) {
          Toast.success("Notice posted to Admin Portal");
          setShowForm(false);
          setAnnouncements(prev => { const exists = prev.some(a => a._id === res.data.announcement._id); if (exists) return prev; return [res.data.announcement, ...prev]; });
          resetForm();
        }
      }
    } catch { Toast.error("Failed to save notice"); }
    finally { setFormProcessing(false); }
  };

  const handleEdit = (ann) => { setFormData({ title: ann.title, content: ann.content, link: ann.link || '' }); setEditingId(ann._id); setShowForm(true); };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this admin notice?")) return;
    try {
      const token = localStorage.getItem("developerAuthToken");
      await axios.delete(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/delete-announcement/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      Toast.success("Notice deleted"); fetchAnnouncements();
    } catch { Toast.error("Failed to delete notice"); }
  };

  const resetForm = () => { setFormData({ title: '', content: '', link: '' }); setEditingId(null); };

  const formatDate = (dateString) => new Date(dateString).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <PageTransition locationKey={location.pathname}>
      <div className="cr-page">
        {/* Page Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#6b7280", marginBottom: "3px" }}>Internal Communications</div>
            <div style={{ fontSize: "18px", fontWeight: 700, color: "#111827" }}>Admin Notices</div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <span className="cr-badge cr-badge-purple">Admin-only</span>
            <button
              onClick={() => { setShowForm(!showForm); if (!showForm) resetForm(); }}
              className={`cr-btn ${showForm ? "cr-btn-secondary" : "cr-btn-primary"}`}
            >
              {showForm ? "Cancel" : <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> New Notice</>}
            </button>
          </div>
        </div>

        {/* Compose Panel */}
        {showForm && (
          <div className="cr-panel">
            <div className="cr-panel-header">
              <span className="cr-panel-title">{editingId ? "Edit Notice" : "Compose Admin Notice"}</span>
              <span style={{ fontSize: "11px", color: "#6b7280" }}>Visible to Admin Portal only</span>
            </div>
            <div style={{ padding: "16px" }}>
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div><label className="cr-label">Title</label><input name="title" value={formData.title} onChange={handleInputChange} className="cr-input" placeholder="Notice title" required /></div>
                <div><label className="cr-label">Content</label><textarea name="content" value={formData.content} onChange={handleInputChange} className="cr-input" rows={4} placeholder="Notice content..." style={{ resize: "vertical" }} required /></div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                  <button type="button" onClick={() => { setShowForm(false); resetForm(); }} className="cr-btn cr-btn-secondary">Cancel</button>
                  <button type="submit" disabled={formProcessing} className="cr-btn cr-btn-primary">{formProcessing ? "Saving..." : editingId ? "Update Notice" : "Publish Notice"}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Notices Table */}
        <div className="cr-panel">
          <div className="cr-panel-header">
            <span className="cr-panel-title">Published Admin Notices</span>
            {!loading && <span className="cr-badge cr-badge-gray">{announcements.length} total</span>}
          </div>
          {loading ? (
            <div style={{ padding: "32px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading...</div>
          ) : error || announcements.length === 0 ? (
            <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32" style={{ margin: "0 auto 10px", display: "block", color: "#d1d5db" }}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              <div style={{ fontSize: "13px", fontWeight: 600 }}>No admin notices yet</div>
            </div>
          ) : (
            <table className="cr-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Content</th>
                  <th style={{ width: "140px" }}>Published</th>
                  <th style={{ width: "80px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {announcements.map(ann => (
                  <tr key={ann._id}>
                    <td style={{ fontWeight: 600, color: "#111827", whiteSpace: "nowrap" }}>{ann.title}</td>
                    <td style={{ color: "#6b7280", fontSize: "12px", maxWidth: "320px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ann.content}</td>
                    <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af", whiteSpace: "nowrap" }}>{formatDate(ann.createdAt)}</td>
                    <td>
                      <div style={{ display: "flex", gap: "4px" }}>
                        <button onClick={() => handleEdit(ann)} className="cr-btn cr-btn-ghost" style={{ padding: "4px 6px" }} title="Edit">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button onClick={() => handleDelete(ann._id)} className="cr-btn cr-btn-ghost" style={{ padding: "4px 6px", color: "#9ca3af" }}
                          onMouseEnter={e => e.currentTarget.style.color = "#dc2626"}
                          onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"} title="Delete">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </PageTransition>
  );
};

export default DeveloperAdminAnnouncements;
