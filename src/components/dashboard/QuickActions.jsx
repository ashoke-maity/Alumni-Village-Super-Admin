import React from 'react';
import { useNavigate } from 'react-router-dom';

const actions = [
  {
    id: 'manage-users',
    label: 'Manage Users',
    desc: 'View & edit alumni accounts',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
    accent: '#2563eb',
    route: '/developer/dashboard/users',
  },
  {
    id: 'manage-admins',
    label: 'Manage Admins',
    desc: 'Admin accounts & access',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
    accent: '#7c3aed',
    route: '/developer/dashboard/admins',
  },
  {
    id: 'post-announcement',
    label: 'Announcements',
    desc: 'Broadcast a message',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>,
    accent: '#0891b2',
    route: '/developer/dashboard/announcements',
  },
  {
    id: 'post-job',
    label: 'Post a Job',
    desc: 'Add new opportunity',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>,
    accent: '#d97706',
    route: '/developer/dashboard/jobs',
  },
  {
    id: 'post-event',
    label: 'Post an Event',
    desc: 'Add campus event',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    accent: '#16a34a',
    route: '/developer/dashboard/events',
  },
  {
    id: 'dev-team',
    label: 'Developer Team',
    desc: 'View team members',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="16" height="16"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>,
    accent: '#6b7280',
    route: '/developer/dashboard/developers',
  },
];

const QuickActions = ({ routePrefix = '' }) => {
  const navigate = useNavigate();

  return (
    <div className="cr-panel">
      <div className="cr-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="1.8" width="14" height="14"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span className="cr-panel-title">Quick Access</span>
        </div>
        <span style={{ fontSize: '11px', color: '#9ca3af' }}>Jump to any section</span>
      </div>
      <div style={{ padding: '12px 14px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '8px' }}>
        {actions.map(action => (
          <button
            key={action.id}
            id={`quick-action-dev-${action.id}`}
            onClick={() => navigate(`${routePrefix}${action.route}`)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 12px',
              background: '#fafafa',
              border: '1px solid #e5e7eb',
              borderLeft: `3px solid ${action.accent}`,
              borderRadius: '4px',
              cursor: 'pointer',
              textAlign: 'left',
              fontFamily: 'inherit',
              transition: 'all 0.12s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#f3f4f6'; e.currentTarget.style.borderColor = action.accent; }}
            onMouseLeave={e => { e.currentTarget.style.background = '#fafafa'; e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.borderLeftColor = action.accent; }}
          >
            <span style={{ color: action.accent, flexShrink: 0 }}>{action.icon}</span>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#111827', lineHeight: 1.3 }}>{action.label}</div>
              <div style={{ fontSize: '10px', color: '#9ca3af', marginTop: '1px' }}>{action.desc}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default QuickActions;
