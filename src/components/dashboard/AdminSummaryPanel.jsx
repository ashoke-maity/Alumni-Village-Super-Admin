import React, { useState, useEffect } from 'react';
import axios from "../../apis/axios";
import socket from "../../socket/socket";

const API = () => import.meta.env.VITE_DEVELOPER_API_URL;
const TOKEN = () => localStorage.getItem('developerAuthToken');

function timeAgo(dateStr) {
  if (!dateStr) return 'Never';
  const ms = Date.now() - new Date(dateStr);
  const m = Math.floor(ms / 60000), h = Math.floor(ms / 3600000), d = Math.floor(ms / 86400000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${d}d ago`;
}

export default function AdminSummaryPanel() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdmins = async () => {
      try {
        const res = await axios.get(`${API()}/developer/admin/all-admins`, {
          headers: { Authorization: `Bearer ${TOKEN()}` },
        });
        if (res.data.status === 1) setAdmins(res.data.admins || []);
      } catch (e) {
        console.error('AdminSummaryPanel fetch error:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchAdmins();
  }, []);

  useEffect(() => {
    const handleOnline = (adminId) => {
      setAdmins(prev => prev.map(a => a._id?.toString() === adminId?.toString() ? { ...a, isOnline: true } : a));
    };
    const handleOffline = (data) => {
      const adminId = data?.adminId || data;
      setAdmins(prev => prev.map(a => a._id?.toString() === adminId?.toString() ? { ...a, isOnline: false, lastSeen: new Date().toISOString() } : a));
    };
    socket.on('adminOnline', handleOnline);
    socket.on('adminOffline', handleOffline);
    return () => { socket.off('adminOnline', handleOnline); socket.off('adminOffline', handleOffline); };
  }, []);

  const onlineCount = admins.filter(a => a.isOnline).length;
  const offlineCount = admins.length - onlineCount;

  return (
    <div className="cr-panel">
      {/* Header */}
      <div className="cr-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="1.8" width="14" height="14"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          <span className="cr-panel-title">Admin Console — Status</span>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <span className="cr-badge cr-badge-green">{onlineCount} Online</span>
          <span className="cr-badge cr-badge-gray">{offlineCount} Offline</span>
        </div>
      </div>

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', borderBottom: '1px solid #e5e7eb' }}>
        {[
          { label: 'Total', value: admins.length, color: '#2563eb' },
          { label: 'Active', value: onlineCount, color: '#16a34a' },
          { label: 'Inactive', value: offlineCount, color: '#6b7280' },
        ].map((s, i) => (
          <div key={s.label} style={{ padding: '12px 16px', textAlign: 'center', borderRight: i < 2 ? '1px solid #e5e7eb' : 'none' }}>
            <div style={{ fontSize: '20px', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: loading ? '#e5e7eb' : s.color }}>{loading ? '—' : s.value}</div>
            <div style={{ fontSize: '10px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#9ca3af', marginTop: '2px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Admin Table */}
      <div style={{ overflowX: 'auto', maxHeight: '260px', overflowY: 'auto' }}>
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontSize: '12px' }}>Loading...</div>
        ) : admins.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontSize: '12px' }}>No admins found</div>
        ) : (
          <table className="cr-table">
            <thead>
              <tr>
                <th>Admin</th>
                <th>Email</th>
                <th>Status</th>
                <th>Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {admins.map(admin => {
                const initials = `${admin.FirstName?.[0] || ''}${admin.LastName?.[0] || ''}`.toUpperCase() || 'A';
                return (
                  <tr key={admin._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ position: 'relative', flexShrink: 0 }}>
                          <div style={{ width: '28px', height: '28px', borderRadius: '3px', background: '#eff6ff', border: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 700, color: '#1d4ed8' }}>
                            {initials}
                          </div>
                          <div style={{ position: 'absolute', bottom: '-1px', right: '-1px', width: '8px', height: '8px', borderRadius: '50%', background: admin.isOnline ? '#16a34a' : '#9ca3af', border: '1.5px solid #fff' }} />
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#111827' }}>{admin.FirstName} {admin.LastName}</span>
                      </div>
                    </td>
                    <td style={{ fontSize: '11px', color: '#6b7280', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{admin.Email}</td>
                    <td>
                      <span className={`cr-badge ${admin.isOnline ? 'cr-badge-green' : 'cr-badge-gray'}`}>
                        {admin.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    <td style={{ fontSize: '11px', fontFamily: "'JetBrains Mono', monospace", color: '#6b7280' }}>
                      {admin.isOnline ? 'Now' : timeAgo(admin.lastSeen)}
                    </td>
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
