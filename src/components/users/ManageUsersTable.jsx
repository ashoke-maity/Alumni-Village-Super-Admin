import React, { useState, useEffect } from 'react';
import { formatDate } from "../../utils/helpers";
import { Skeleton } from "../shared";
import Toast from "../../utils/toast";
import axios from "../../apis/axios";
import socket from '../../socket/socket';
import { Pencil, Trash2 } from "lucide-react";
import EditUserModal from './EditUserModal';

const ROLE_BADGE = {
  student: 'cr-badge-blue',
  alumni:  'cr-badge-green',
  faculty: 'cr-badge-amber',
  user:    'cr-badge-gray',
};

export default function ManageUsersTable({ apiUrl = import.meta.env.VITE_ADMIN_API_URL, tokenKey = "authToken" }) {
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const PAGE_SIZE = 10;

  // ── Data fetching ──────────────────────────────────────────
  useEffect(() => { fetchUsers(); }, []);

  useEffect(() => {
    const fmt = (u) => ({
      id: u._id,
      name: `${u.FirstName} ${u.LastName}`,
      email: u.Email,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt || null,
      status: u.Role || u.collegeStatus || "user",
      plainPassword: u.plainPassword,
      isGoogleUser: u.isGoogleUser,
      profilePic: u.isGoogleUser && u.profileImage
        ? u.profileImage
        : (u.profileImage?.trim()
          ? (u.profileImage.startsWith('http') ? u.profileImage : `${apiUrl.replace(/\/$/, '')}/${u.profileImage.replace(/^\//, '')}`)
          : null),
    });

    const handleReg  = (u) => { const f = fmt(u); setUsers(p => p.some(x => x.id === f.id) ? p : [f, ...p]); };
    const handleUpd  = (u) => { const f = fmt(u); setUsers(p => p.map(x => x.id === f.id ? f : x)); };
    const handleDel  = (id) => setUsers(p => p.filter(x => x.id !== id));

    socket.on("userRegistered", handleReg);
    socket.on("userUpdated",    handleUpd);
    socket.on("userDeleted",    handleDel);
    return () => {
      socket.off("userRegistered", handleReg);
      socket.off("userUpdated",    handleUpd);
      socket.off("userDeleted",    handleDel);
    };
  }, [apiUrl]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get(`${apiUrl}/users`, { headers: { Authorization: `Bearer ${localStorage.getItem(tokenKey)}` } });
      if (res.data.status === 1) {
        const formatted = res.data.users.map(u => ({
          id: u._id,
          name: `${u.FirstName} ${u.LastName}`,
          email: u.Email,
          createdAt: u.createdAt,
          updatedAt: u.updatedAt || null,
          status: u.Role || u.collegeStatus || "user",
          plainPassword: u.plainPassword,
          isGoogleUser: u.isGoogleUser,
          profilePic: u.isGoogleUser && u.profileImage
            ? u.profileImage
            : (u.profileImage?.trim()
              ? (u.profileImage.startsWith('http') ? u.profileImage : `${apiUrl.replace(/\/$/, '')}/${u.profileImage.replace(/^\//, '')}`)
              : null),
        }));
        setUsers(formatted);
      } else {
        Toast.error("Error fetching users: " + res.data.msg);
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
      Toast.error("Failed to fetch users");
    } finally { setIsLoading(false); }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm("Delete this user? This cannot be undone.")) return;
    setIsLoading(true);
    try {
      const res = await axios.delete(`${apiUrl}/delete/user`, {
        data: { userID: userId },
        headers: { Authorization: `Bearer ${localStorage.getItem(tokenKey)}` },
      });
      if (res.data.status === 1) {
        setUsers(p => p.filter(u => u.id !== userId));
        Toast.success("User deleted successfully");
      } else { Toast.error("Failed: " + res.data.msg); }
    } catch (e) { Toast.error("An error occurred"); }
    finally { setIsLoading(false); }
  };

  const handleEdit = (userId) => {
    const u = users.find(u => u.id === userId);
    if (u) { setSelectedUser(u); setShowEditModal(true); }
  };

  const handleEditSuccess = (updated) => {
    setUsers(p => p.map(u => u.id === updated._id ? {
      ...u,
      name: `${updated.FirstName} ${updated.LastName}`,
      email: updated.Email,
      plainPassword: updated.plainPassword || u.plainPassword,
    } : u));
  };

  // ── Filtering & Pagination ─────────────────────────────────
  const filtered = users.filter(u => {
    const q = searchQuery.toLowerCase();
    return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(currentPage, totalPages);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const getInitials = (name) => name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?';

  // ── Render ─────────────────────────────────────────────────
  return (
    <div>
      {/* Search + count */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
        <div className="cr-search" style={{ flex: "1", maxWidth: "360px" }}>
          <svg className="cr-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            type="text"
            className="cr-input"
            style={{ paddingLeft: "32px" }}
            placeholder="Search by name or email…"
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
          />
        </div>
        <span className="cr-badge cr-badge-gray">{filtered.length} user{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Table */}
      {isLoading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} style={{ height: "48px", background: "linear-gradient(90deg,#f3f4f6 25%,#e5e7eb 50%,#f3f4f6 75%)", backgroundSize: "200% 100%", animation: "cr-shimmer 1.4s infinite", borderRadius: "4px" }} />
          ))}
        </div>
      ) : paged.length === 0 ? (
        <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32" style={{ color: "#e5e7eb", margin: "0 auto 10px", display: "block" }}>
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
          </svg>
          <div style={{ fontSize: "13px", fontWeight: 600 }}>{searchQuery ? "No users match your search" : "No users found"}</div>
        </div>
      ) : (
        <>
          <table className="cr-table">
            <thead>
              <tr>
                <th style={{ width: "40px" }}>#</th>
                <th>Name</th>
                <th>Email</th>
                <th style={{ width: "90px" }}>Role</th>
                <th style={{ width: "130px" }}>Joined</th>
                <th style={{ width: "150px" }}>Temp Password</th>
                <th style={{ width: "80px" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.map((user, idx) => {
                const initials = getInitials(user.name);
                const badgeCls = ROLE_BADGE[user.status?.toLowerCase()] || 'cr-badge-gray';
                const rowNum = (page - 1) * PAGE_SIZE + idx + 1;
                return (
                  <tr key={user.id}>
                    <td style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "11px", color: "#9ca3af" }}>{rowNum}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        {user.profilePic ? (
                          <img
                            src={user.profilePic}
                            alt={user.name}
                            referrerPolicy="no-referrer"
                            crossOrigin="anonymous"
                            onError={e => { e.target.onerror = null; e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                            style={{ width: "28px", height: "28px", borderRadius: "3px", objectFit: "cover", flexShrink: 0 }}
                          />
                        ) : null}
                        <div style={{ width: "28px", height: "28px", borderRadius: "3px", background: "#2563eb", display: user.profilePic ? "none" : "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: "10px", flexShrink: 0 }}>
                          {initials}
                        </div>
                        <span style={{ fontSize: "12px", fontWeight: 600, color: "#111827" }}>{user.name}</span>
                      </div>
                    </td>
                    <td style={{ fontSize: "12px", color: "#6b7280" }}>{user.email}</td>
                    <td>
                      <span className={`cr-badge ${badgeCls}`} style={{ textTransform: "capitalize" }}>
                        {user.status || "user"}
                      </span>
                    </td>
                    <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af", whiteSpace: "nowrap" }}>
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#374151" }}>
                      {user.plainPassword || <span style={{ color: "#d1d5db" }}>—</span>}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "4px" }}>
                        <button
                          onClick={() => handleEdit(user.id)}
                          className="cr-btn cr-btn-ghost"
                          style={{ padding: "4px 6px" }}
                          title="Edit User"
                          onMouseEnter={e => e.currentTarget.style.color = "#2563eb"}
                          onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => handleDelete(user.id)}
                          className="cr-btn cr-btn-ghost"
                          style={{ padding: "4px 6px" }}
                          title="Delete User"
                          onMouseEnter={e => e.currentTarget.style.color = "#dc2626"}
                          onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderTop: "1px solid #f3f4f6", background: "#fafafa" }}>
              <span style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af" }}>
                Page {page} of {totalPages} — {filtered.length} users
              </span>
              <div style={{ display: "flex", gap: "4px" }}>
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="cr-btn cr-btn-secondary"
                  style={{ padding: "4px 10px", fontSize: "11px" }}
                >← Prev</button>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                  const pg = totalPages <= 7 ? i + 1 : (page <= 4 ? i + 1 : (page >= totalPages - 3 ? totalPages - 6 + i : page - 3 + i));
                  if (pg < 1 || pg > totalPages) return null;
                  return (
                    <button key={pg} onClick={() => setCurrentPage(pg)}
                      className="cr-btn"
                      style={{ padding: "4px 10px", fontSize: "11px", background: pg === page ? "#2563eb" : "white", color: pg === page ? "white" : "#374151", borderColor: pg === page ? "#2563eb" : "#d1d5db" }}>
                      {pg}
                    </button>
                  );
                })}
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="cr-btn cr-btn-secondary"
                  style={{ padding: "4px 10px", fontSize: "11px" }}
                >Next →</button>
              </div>
            </div>
          )}
        </>
      )}

      <EditUserModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        user={selectedUser}
        onSuccess={handleEditSuccess}
        apiUrl={apiUrl}
        tokenKey={tokenKey}
      />
    </div>
  );
}