import React, { useState, useEffect } from 'react';
import axios from "../../apis/axios";
import socket from "../../socket/socket";

const API = () => import.meta.env.VITE_DEVELOPER_API_URL;
const TOKEN = () => localStorage.getItem('developerAuthToken');

const TYPE_BADGE = {
  regular: { label: 'POST',  cls: 'cr-badge-gray' },
  job:     { label: 'JOB',   cls: 'cr-badge-purple' },
  event:   { label: 'EVENT', cls: 'cr-badge-blue' },
  media:   { label: 'MEDIA', cls: 'cr-badge-amber' },
};

function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const ms = Date.now() - new Date(dateStr);
  const m = Math.floor(ms / 60000), h = Math.floor(ms / 3600000), d = Math.floor(ms / 86400000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m`;
  if (h < 24) return `${h}h`;
  return `${d}d`;
}

export default function UserActivityPanel() {
  const [postData, setPostData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newIds, setNewIds] = useState(new Set());

  const fetchData = async () => {
    try {
      const res = await axios.get(`${API()}/developer/view/user-posts`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      setPostData(res.data.data || []);
    } catch (e) {
      console.error('UserActivityPanel fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    const handleNewPost = (post) => {
      const uid = post.userId ? (post.userId._id || post.userId).toString() : 'unknown';
      const formatted = {
        _id: post._id || post.id,
        postType: post.postType,
        content: post.content,
        createdAt: post.createdAt || new Date().toISOString(),
        likes: post.likes || [],
        comments: post.comments || [],
        jobDetails: post.jobDetails || null,
        eventDetails: post.eventDetails || null,
      };
      setPostData(prev => {
        const idx = prev.findIndex(u => u.user && u.user._id.toString() === uid);
        if (idx > -1) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], posts: [formatted, ...updated[idx].posts] };
          return updated;
        }
        return [{ user: post.userId || { _id: uid }, posts: [formatted] }, ...prev];
      });
      setNewIds(n => new Set([...n, formatted._id]));
      setTimeout(() => setNewIds(n => { const s = new Set(n); s.delete(formatted._id); return s; }), 8000);
    };
    const handlePostDeleted = (id) => {
      setPostData(prev => prev.map(u => ({ ...u, posts: u.posts.filter(p => p._id !== id) })).filter(u => u.posts.length > 0));
    };
    socket.on('newPost', handleNewPost);
    socket.on('postDeleted', handlePostDeleted);
    return () => { socket.off('newPost', handleNewPost); socket.off('postDeleted', handlePostDeleted); };
  }, []);

  const allPosts = postData.flatMap(u => u.posts || []);
  const totalPosts = allPosts.length;
  const totalLikes = allPosts.reduce((s, p) => s + (p.likes?.length || 0), 0);
  const totalComments = allPosts.reduce((s, p) => s + (p.comments?.length || 0), 0);

  const typeCounts = { regular: 0, job: 0, event: 0, media: 0 };
  allPosts.forEach(p => { if (typeCounts[p.postType] !== undefined) typeCounts[p.postType]++; });

  const recentPosts = allPosts
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 10)
    .map(p => {
      const userObj = postData.find(u => u.posts.some(q => q._id === p._id));
      return { ...p, user: userObj?.user || null };
    });

  return (
    <div className="cr-panel">
      {/* Header */}
      <div className="cr-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="1.8" width="14" height="14"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          <span className="cr-panel-title">User Portal — Live Feed</span>
        </div>
        <span className="cr-badge cr-badge-green" style={{ fontFamily: "'JetBrains Mono', monospace" }}>● LIVE</span>
      </div>

      {/* Stats strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderBottom: '1px solid #e5e7eb' }}>
        {[
          { label: 'Posts', value: totalPosts, color: '#2563eb' },
          { label: 'Likes', value: totalLikes, color: '#7c3aed' },
          { label: 'Comments', value: totalComments, color: '#0891b2' },
          { label: 'Users', value: postData.length, color: '#d97706' },
        ].map((s, i) => (
          <div key={s.label} style={{ padding: '10px 12px', textAlign: 'center', borderRight: i < 3 ? '1px solid #e5e7eb' : 'none' }}>
            <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: loading ? '#e5e7eb' : s.color }}>{loading ? '—' : s.value}</div>
            <div style={{ fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#9ca3af', marginTop: '1px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Type breakdown row */}
      <div style={{ display: 'flex', gap: '6px', padding: '10px 14px', borderBottom: '1px solid #e5e7eb', flexWrap: 'wrap' }}>
        {Object.entries(typeCounts).map(([type, count]) => {
          const cfg = TYPE_BADGE[type];
          const pct = totalPosts > 0 ? Math.round((count / totalPosts) * 100) : 0;
          return (
            <span key={type} className={`cr-badge ${cfg.cls}`}>{cfg.label}: {count} ({pct}%)</span>
          );
        })}
      </div>

      {/* Recent activity table */}
      <div style={{ overflowY: 'auto', maxHeight: '220px' }}>
        {loading ? (
          <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af', fontSize: '12px' }}>Loading feed...</div>
        ) : recentPosts.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af', fontSize: '12px' }}>No posts yet</div>
        ) : (
          <table className="cr-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Content</th>
                <th>User</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {recentPosts.map(p => {
                const cfg = TYPE_BADGE[p.postType] || TYPE_BADGE.regular;
                const isNew = newIds.has(p._id);
                const preview = p.postType === 'job' ? p.jobDetails?.jobTitle
                  : p.postType === 'event' ? p.eventDetails?.eventName
                  : (p.content || '').slice(0, 35);
                const userName = p.user ? `${p.user.FirstName || ''} ${p.user.LastName || ''}`.trim() : '—';
                return (
                  <tr key={p._id} style={{ background: isNew ? '#fefce8' : '' }}>
                    <td>
                      <span className={`cr-badge ${cfg.cls}`}>{cfg.label}</span>
                      {isNew && <span className="cr-badge cr-badge-amber" style={{ marginLeft: '4px' }}>NEW</span>}
                    </td>
                    <td style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '12px', color: '#374151' }}>{preview || '—'}</td>
                    <td style={{ fontSize: '11px', color: '#6b7280', whiteSpace: 'nowrap' }}>{userName}</td>
                    <td style={{ fontSize: '11px', fontFamily: "'JetBrains Mono', monospace", color: '#9ca3af', whiteSpace: 'nowrap' }}>{timeAgo(p.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
