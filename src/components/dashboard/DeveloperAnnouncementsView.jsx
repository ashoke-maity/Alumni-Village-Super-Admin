import React, { useState, useEffect } from 'react';
import axios from "../../apis/axios";
import { Link } from 'react-router-dom';
import socket from "../../socket/socket";

const TYPE_MAP = {
  urgent:  { cls: 'cr-badge-red',    label: 'URGENT' },
  warning: { cls: 'cr-badge-amber',  label: 'WARNING' },
  info:    { cls: 'cr-badge-blue',   label: 'INFO' },
  general: { cls: 'cr-badge-gray',   label: 'GENERAL' },
};

const DeveloperAnnouncementsView = () => {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE;

  useEffect(() => { fetchAnnouncements(); }, []);

  useEffect(() => {
    const handleNew = (ann) => setAnnouncements(prev => { if (prev.some(a => a._id === ann._id)) return prev; return [ann, ...prev].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6); });
    const handleEdited = (ann) => setAnnouncements(prev => prev.map(a => a._id === ann._id ? ann : a));
    const handleDeleted = (id) => setAnnouncements(prev => prev.filter(a => a._id !== id));
    socket.on("newAnnouncement", handleNew); socket.on("announcementEdited", handleEdited); socket.on("announcementDeleted", handleDeleted);
    return () => { socket.off("newAnnouncement", handleNew); socket.off("announcementEdited", handleEdited); socket.off("announcementDeleted", handleDeleted); };
  }, []);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("developerAuthToken");
      const res = await axios.get(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/get-announcements`, { headers: { Authorization: `Bearer ${token}` } });
      setAnnouncements((res.data?.announcements || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6));
    } catch { setAnnouncements([]); }
    finally { setLoading(false); }
  };

  const formatAgo = (d) => {
    const ms = new Date() - new Date(d), m = Math.floor(ms / 60000), h = Math.floor(ms / 3600000), days = Math.floor(ms / 86400000);
    if (m < 1) return 'Just now'; if (m < 60) return `${m}m ago`; if (h < 24) return `${h}h ago`; if (days < 7) return `${days}d ago`;
    return new Date(d).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="cr-panel">
      <div className="cr-panel-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2" width="14" height="14"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <span className="cr-panel-title">Recent Announcements</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {!loading && <span className="cr-badge cr-badge-red">{announcements.length} active</span>}
          <Link to={`${developerRoute}/developer/dashboard/announcements`} style={{ fontSize: "11px", fontWeight: 600, color: "#2563eb", textDecoration: "none" }}>Manage →</Link>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: "32px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading announcements...</div>
      ) : announcements.length === 0 ? (
        <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="28" height="28" style={{ color: "#e5e7eb", margin: "0 auto 8px", display: "block" }}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/></svg>
          <div style={{ fontSize: "12px", fontWeight: 600 }}>No announcements yet</div>
          <Link to={`${developerRoute}/developer/dashboard/announcements`} style={{ fontSize: "11px", color: "#2563eb", textDecoration: "none", display: "block", marginTop: "6px" }}>Post first announcement →</Link>
        </div>
      ) : (
        <>
          <table className="cr-table">
            <thead>
              <tr>
                <th style={{ width: "80px" }}>Type</th>
                <th>Title</th>
                <th>Preview</th>
                <th style={{ width: "80px" }}>Target</th>
                <th style={{ width: "90px" }}>Posted</th>
              </tr>
            </thead>
            <tbody>
              {announcements.map(ann => {
                const t = TYPE_MAP[ann.type] || TYPE_MAP.general;
                return (
                  <tr key={ann._id}>
                    <td><span className={`cr-badge ${t.cls}`}>{t.label}</span></td>
                    <td style={{ fontWeight: 600, color: "#111827", maxWidth: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ann.title}</td>
                    <td style={{ fontSize: "12px", color: "#6b7280", maxWidth: "240px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ann.content}</td>
                    <td>
                      <span className={`cr-badge ${ann.target === 'admin' ? 'cr-badge-purple' : 'cr-badge-gray'}`}>
                        {ann.target === 'admin' ? 'ADMIN' : 'PUBLIC'}
                      </span>
                    </td>
                    <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af", whiteSpace: "nowrap" }}>{formatAgo(ann.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: "8px 12px", borderTop: "1px solid #f3f4f6", textAlign: "right" }}>
            <Link to={`${developerRoute}/developer/dashboard/announcements`} style={{ fontSize: "11px", fontWeight: 600, color: "#2563eb", textDecoration: "none" }}>View all announcements →</Link>
          </div>
        </>
      )}
    </div>
  );
};

export default DeveloperAnnouncementsView;
