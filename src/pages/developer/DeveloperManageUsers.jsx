import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { PageTransition } from "../../components/layout";
import { ManageUsersTable } from "../../components/users";
import axios from "../../apis/axios";
import { FaChevronDown, FaChevronUp } from "react-icons/fa";
import { Plus, X, Users, FileText, Mail, Trash2, BarChart2 } from "lucide-react";
import Toast from "../../utils/toast";
import { Skeleton } from "../../components/shared";
import socket from "../../socket/socket";

function DeveloperManageUsers() {
  const navigate = useNavigate();
  const location = useLocation();
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [activeTab, setActiveTab] = useState('users');
  const [refreshKey, setRefreshKey] = useState(0);
  const [invitationCount, setInvitationCount] = useState(0);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const token = localStorage.getItem("developerAuthToken");
        if (!token) return navigate(`${import.meta.env.VITE_DEVELOPER_ROUTE}/developer/login`);
        await axios.get(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/dashboard`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (error) { console.error("Error fetching admin data:", error); }
    };
    fetchAdminData();
  }, [navigate]);

  const tabs = [
    { key: 'users',       label: 'All Users',     icon: <Users size={13} /> },
    { key: 'posts',       label: 'User Posts',    icon: <FileText size={13} /> },
    { key: 'invitations', label: `Invitations (${invitationCount})`, icon: <Mail size={13} /> },
    { key: 'behavior',    label: 'User Behavior', icon: <BarChart2 size={13} /> },
  ];

  return (
    <PageTransition locationKey={location.pathname}>
      <div className="cr-page">

        {/* Page Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#6b7280", marginBottom: "3px" }}>Platform</div>
            <div style={{ fontSize: "18px", fontWeight: 700, color: "#111827" }}>Manage Users</div>
          </div>
          <button onClick={() => setShowAddUserModal(true)} className="cr-btn cr-btn-primary">
            <Plus size={13} /> Invite New User
          </button>
        </div>

        {/* Main Panel */}
        <div className="cr-panel">
          {/* Tabs */}
          <div className="cr-tabs" style={{ padding: "0 16px" }}>
            {tabs.map(t => (
              <button key={t.key} className={`cr-tab ${activeTab === t.key ? 'active' : ''}`} onClick={() => setActiveTab(t.key)}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div style={{ padding: "16px" }}>
            {activeTab === 'users' ? (
              <ManageUsersTable apiUrl={`${import.meta.env.VITE_DEVELOPER_API_URL}/developer`} tokenKey="developerAuthToken" />
            ) : activeTab === 'posts' ? (
              <UserPostsSection />
            ) : activeTab === 'behavior' ? (
              <UserBehaviorSection />
            ) : (
              <InvitationsTable key={refreshKey} setInvitationCount={setInvitationCount} />
            )}
          </div>
        </div>

        {/* Invite Modal */}
        {showAddUserModal && (
          <AddUserModal
            isOpen={showAddUserModal}
            onClose={() => setShowAddUserModal(false)}
            onSuccess={() => { setActiveTab('invitations'); setRefreshKey(prev => prev + 1); }}
          />
        )}
      </div>
    </PageTransition>
  );
}

// ─── User Posts Section ───────────────────────────────────────────────────────
function UserPostsSection() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState({});
  const [lightbox, setLightbox] = useState({ open: false, url: null, isVideo: false });

  useEffect(() => {
    const fetchPosts = async () => {
      setLoading(true); setError(null);
      try {
        const token = localStorage.getItem("developerAuthToken");
        const res = await axios.get(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/view/user-posts`, { headers: { Authorization: `Bearer ${token}` } });
        setPosts(res.data.data || []);
      } catch { setError("Failed to fetch user posts."); }
      finally { setLoading(false); }
    };
    fetchPosts();
  }, []);

  useEffect(() => {
    const handleNewPost = (post) => {
      setPosts((prev) => {
        const userKey = post.userId ? (post.userId._id || post.userId).toString() : 'unknown';
        const userIndex = prev.findIndex((item) => item.user && item.user._id.toString() === userKey);
        const formattedPost = { _id: post._id || post.id, title: post.jobDetails?.jobTitle || post.eventDetails?.eventName || post.content?.substring(0, 40) || "", content: post.content, createdAt: post.createdAt, postType: post.postType, mediaUrl: post.mediaUrl, jobDetails: post.jobDetails || null, eventDetails: post.eventDetails || null, comments: post.comments || [], likes: post.likes || [], savedBy: post.savedBy || [] };
        if (userIndex > -1) {
          return prev.map((item, idx) => idx === userIndex ? (item.posts.some(p => p._id === formattedPost._id) ? item : { ...item, posts: [formattedPost, ...item.posts] }) : item);
        }
        return [{ user: post.userId ? { _id: post.userId._id || post.userId, FirstName: post.userId.FirstName || "", LastName: post.userId.LastName || "", Email: post.userId.Email || "" } : null, posts: [formattedPost] }, ...prev];
      });
    };
    const handlePostDeleted = (id) => setPosts(prev => prev.map(u => ({ ...u, posts: u.posts.filter(p => p._id !== id) })).filter(u => u.posts.length > 0));
    socket.on("newPost", handleNewPost); socket.on("postDeleted", handlePostDeleted);
    return () => { socket.off("newPost", handleNewPost); socket.off("postDeleted", handlePostDeleted); };
  }, []);

  const handleDelete = async (userId, postId) => {
    try {
      const token = localStorage.getItem("developerAuthToken");
      await axios.delete(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/delete/user-post/${postId}`, { headers: { Authorization: `Bearer ${token}` } });
      setPosts(prev => prev.map(u => u.user?._id === userId ? { ...u, posts: u.posts.filter(p => p._id !== postId) } : u));
    } catch { alert("Failed to delete post."); }
  };

  const filteredPosts = posts.filter(u => {
    if (!u.user) return false;
    const q = search.toLowerCase();
    return `${u.user.FirstName} ${u.user.LastName}`.toLowerCase().includes(q) || (u.user.Email || '').toLowerCase().includes(q);
  });

  const toggleExpand = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  const typeBadge = (type) => {
    const map = { job: 'cr-badge-blue', event: 'cr-badge-green', regular: 'cr-badge-gray', media: 'cr-badge-purple' };
    return <span className={`cr-badge ${map[type] || 'cr-badge-gray'}`}>{(type || 'post').toUpperCase()}</span>;
  };

  return (
    <div>
      {/* Search */}
      <div className="cr-search" style={{ marginBottom: "14px", maxWidth: "320px" }}>
        <svg className="cr-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <input type="text" className="cr-input" style={{ paddingLeft: "32px" }} placeholder="Search by name or email…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div style={{ padding: "32px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading posts...</div>
      ) : error ? (
        <div style={{ padding: "16px", color: "#b91c1c", fontSize: "13px" }}>{error}</div>
      ) : filteredPosts.length === 0 ? (
        <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
          <FileText size={32} style={{ margin: "0 auto 10px", display: "block", color: "#d1d5db" }} />
          <div style={{ fontSize: "13px", fontWeight: 600 }}>No posts found</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {filteredPosts.map(userObj => {
            const user = userObj.user;
            if (!user) return null;
            const initials = `${user.FirstName?.[0] || ''}${user.LastName?.[0] || ''}`.toUpperCase();
            const isExpanded = expanded[user._id];
            return (
              <div key={user._id} className="cr-panel" style={{ overflow: "hidden" }}>
                {/* User row */}
                <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", background: "#fafafa", borderBottom: isExpanded ? "1px solid #e5e7eb" : "none", cursor: "pointer" }} onClick={() => toggleExpand(user._id)}>
                  <div style={{ width: "32px", height: "32px", borderRadius: "3px", background: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700, fontSize: "11px", flexShrink: 0 }}>{initials}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#111827" }}>{user.FirstName} {user.LastName}</div>
                    <div style={{ fontSize: "11px", color: "#9ca3af" }}>{user.Email}</div>
                  </div>
                  <span className="cr-badge cr-badge-blue">{userObj.posts.length} post{userObj.posts.length !== 1 ? 's' : ''}</span>
                  {isExpanded ? <FaChevronUp size={11} color="#9ca3af" /> : <FaChevronDown size={11} color="#9ca3af" />}
                </div>

                {/* Expanded posts table */}
                {isExpanded && (
                  <table className="cr-table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Content / Title</th>
                        <th style={{ width: "80px" }}>Media</th>
                        <th style={{ width: "100px" }}>Date</th>
                        <th style={{ width: "60px" }}>Del</th>
                      </tr>
                    </thead>
                    <tbody>
                      {userObj.posts.map(post => (
                        <tr key={post._id}>
                          <td>{typeBadge(post.postType)}</td>
                          <td style={{ fontSize: "12px", maxWidth: "240px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {post.postType === 'job' && post.jobDetails ? (
                              <span><strong>{post.jobDetails.jobTitle}</strong> @ {post.jobDetails.companyName}</span>
                            ) : post.postType === 'event' && post.eventDetails ? (
                              <span><strong>{post.eventDetails.eventName}</strong> — {post.eventDetails.location}</span>
                            ) : (
                              post.content || "—"
                            )}
                          </td>
                          <td>
                            {post.mediaUrl
                              ? <span className="cr-badge cr-badge-purple" style={{ cursor: "pointer" }} onClick={() => setLightbox({ open: true, url: post.mediaUrl, isVideo: /\.(mp4|webm|ogg|mov)$/i.test(post.mediaUrl) })}>VIEW</span>
                              : <span className="cr-badge cr-badge-gray">NONE</span>}
                          </td>
                          <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af", whiteSpace: "nowrap" }}>
                            {post.createdAt ? new Date(post.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                          </td>
                          <td>
                            <button className="cr-btn cr-btn-ghost" style={{ padding: "4px 6px", color: "#9ca3af" }}
                              onMouseEnter={e => e.currentTarget.style.color = "#dc2626"}
                              onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"}
                              onClick={() => handleDelete(user._id, post._id)} title="Delete Post">
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox */}
      {lightbox.open && (
        <div className="cr-modal-overlay" onClick={() => setLightbox({ open: false, url: null, isVideo: false })}>
          <div className="cr-modal" style={{ maxWidth: "640px" }} onClick={e => e.stopPropagation()}>
            <div className="cr-modal-header">
              <span className="cr-modal-title">Media Preview</span>
              <button onClick={() => setLightbox({ open: false, url: null, isVideo: false })} className="cr-btn cr-btn-ghost" style={{ padding: "4px" }}>
                <X size={16} />
              </button>
            </div>
            <div className="cr-modal-body" style={{ textAlign: "center", padding: "16px" }}>
              {lightbox.isVideo
                ? <video src={lightbox.url} className="w-full" style={{ maxHeight: "400px" }} controls autoPlay />
                : <img src={lightbox.url} alt="media" style={{ maxWidth: "100%", maxHeight: "400px", objectFit: "contain", borderRadius: "4px" }} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Invitations Table ────────────────────────────────────────────────────────
function InvitationsTable({ setInvitationCount }) {
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => { fetchInvitations(); }, []);

  const fetchInvitations = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("developerAuthToken");
      const res = await axios.get(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/user-invitations`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.data.status === 1) {
        setInvitations(res.data.data || []);
        if (setInvitationCount) setInvitationCount((res.data.data || []).length);
      }
    } catch { setError("Failed to fetch invitations."); setInvitations([]); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Cancel this invitation?")) return;
    try {
      const token = localStorage.getItem("developerAuthToken");
      const res = await axios.delete(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/user-invitation/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.data.status === 1) { Toast.success("Invitation cancelled!"); fetchInvitations(); }
      else Toast.error(res.data.msg || "Failed.");
    } catch { Toast.error("Failed to cancel invitation."); }
  };

  const getStatus = (invite) => {
    if (invite.status === "accepted") return { label: "Accepted", cls: "cr-badge-green" };
    if (new Date() > new Date(invite.expiresAt)) return { label: "Expired", cls: "cr-badge-red" };
    return { label: "Pending", cls: "cr-badge-amber" };
  };

  if (loading) return <div style={{ padding: "32px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading invitations...</div>;
  if (error) return <div style={{ padding: "16px", color: "#b91c1c", fontSize: "13px" }}>{error}</div>;
  if (!invitations.length) return (
    <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
      <Mail size={32} style={{ margin: "0 auto 10px", display: "block", color: "#d1d5db" }} />
      <div style={{ fontSize: "13px", fontWeight: 600 }}>No pending invitations</div>
      <button onClick={fetchInvitations} style={{ marginTop: "8px", fontSize: "11px", color: "#2563eb", background: "none", border: "none", cursor: "pointer" }}>Refresh</button>
    </div>
  );

  return (
    <table className="cr-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Email</th>
          <th>Temp Password</th>
          <th style={{ width: "90px" }}>Status</th>
          <th style={{ width: "130px" }}>Expires</th>
          <th style={{ width: "100px" }}>Sent On</th>
          <th style={{ width: "60px" }}>Del</th>
        </tr>
      </thead>
      <tbody>
        {invitations.map(invite => {
          const s = getStatus(invite);
          return (
            <tr key={invite._id}>
              <td style={{ fontWeight: 600, color: "#111827" }}>{invite.firstName} {invite.lastName}</td>
              <td style={{ fontSize: "12px", color: "#6b7280" }}>{invite.email}</td>
              <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#374151" }}>{invite.plainPassword || <span style={{ color: "#d1d5db" }}>—</span>}</td>
              <td><span className={`cr-badge ${s.cls}`}>{s.label}</span></td>
              <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af", whiteSpace: "nowrap" }}>{new Date(invite.expiresAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
              <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af", whiteSpace: "nowrap" }}>{new Date(invite.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
              <td>
                <button onClick={() => handleDelete(invite._id)} className="cr-btn cr-btn-ghost" style={{ padding: "4px 6px", color: "#9ca3af" }}
                  onMouseEnter={e => e.currentTarget.style.color = "#dc2626"}
                  onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"}>
                  <Trash2 size={13} />
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// ─── Add User Modal ───────────────────────────────────────────────────────────
function AddUserModal({ isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({ fullName: '', email: '', role: 'student', password: '', graduationYear: '', admissionYear: '', department: '', course: '', specialization: '', batch: '', rollNumber: '' });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const needsGradYear = formData.role === 'student' || formData.role === 'alumni';
    const hasEnoughData = formData.fullName.trim() && formData.email.trim() && (!needsGradYear || (formData.graduationYear && formData.graduationYear.length === 4));
    if (hasEnoughData) generatePassword();
    else if (formData.password) setFormData(prev => ({ ...prev, password: '' }));
  }, [formData.fullName, formData.email, formData.graduationYear, formData.role]);

  const handleInputChange = (e) => { const { name, value } = e.target; setFormData(prev => ({ ...prev, [name]: value })); };

  const generatePassword = () => {
    let yearSuffix = formData.graduationYear?.length === 4 ? formData.graduationYear.slice(-2) : new Date().getFullYear().toString().slice(-2);
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    const rand = () => chars[Math.floor(Math.random() * chars.length)];
    const typeCode = formData.role === "faculty" ? "FLT" : formData.role === "student" ? "STD" : "ALM";
    setFormData(prev => ({ ...prev, password: `TIU@${yearSuffix}-${typeCode}${rand()}${rand()}` }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.fullName.trim() || !formData.email.trim() || !formData.password.trim()) { Toast.error('Please fill all fields'); return; }
    const names = formData.fullName.trim().split(' ');
    setIsLoading(true);
    try {
      const response = await axios.post(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/create/user`,
        { firstName: names[0], lastName: names.slice(1).join(' ') || '.', email: formData.email, password: formData.password, role: formData.role, graduationYear: formData.graduationYear, admissionYear: formData.admissionYear, department: formData.department, course: formData.course, specialization: formData.specialization, batch: formData.batch, rollNumber: formData.rollNumber },
        { headers: { Authorization: `Bearer ${localStorage.getItem("developerAuthToken")}` } }
      );
      if (response.data.status === 1 || response.status === 201) {
        Toast.success('Invitation sent!'); if (onSuccess) onSuccess(); onClose();
      } else { Toast.error(response.data.msg || 'Failed'); }
    } catch (error) { Toast.error(error.response?.data?.msg || 'An error occurred'); }
    finally { setIsLoading(false); }
  };

  if (!isOpen) return null;
  const needsDates = formData.role === 'student' || formData.role === 'alumni';

  return (
    <div className="cr-modal-overlay" onClick={onClose}>
      <div className="cr-modal" onClick={e => e.stopPropagation()}>
        <div className="cr-modal-header">
          <span className="cr-modal-title">Invite New User</span>
          <button onClick={onClose} className="cr-btn cr-btn-ghost" style={{ padding: "4px" }}><X size={16} /></button>
        </div>
        <div className="cr-modal-body">
          <form id="add-user-form" onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <label className="cr-label">Full Name</label>
                <input type="text" name="fullName" value={formData.fullName} onChange={handleInputChange} className="cr-input" required placeholder="e.g. Jane Doe" />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label className="cr-label">Email</label>
                <input type="email" name="email" value={formData.email} onChange={handleInputChange} className="cr-input" required placeholder="user@example.com" />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label className="cr-label">Role</label>
                <select name="role" value={formData.role} onChange={handleInputChange} className="cr-input">
                  <option value="student">Student</option>
                  <option value="alumni">Alumni</option>
                  <option value="faculty">Faculty</option>
                </select>
              </div>
              {needsDates && (<>
                <div><label className="cr-label">Admission Year</label><input type="number" name="admissionYear" value={formData.admissionYear} onChange={handleInputChange} className="cr-input" placeholder="YYYY" min="1950" max="2099" /></div>
                <div><label className="cr-label">Graduation Year</label><input type="number" name="graduationYear" value={formData.graduationYear} onChange={handleInputChange} className="cr-input" placeholder="YYYY" min="1950" max="2099" /></div>
                <div style={{ gridColumn: "1 / -1" }}><label className="cr-label">Department</label><input type="text" name="department" value={formData.department} onChange={handleInputChange} className="cr-input" placeholder="e.g. CSE, ECE" /></div>
              </>)}
              {formData.role === 'student' && (<>
                <div><label className="cr-label">Stream / Specialization</label><input type="text" name="specialization" value={formData.specialization} onChange={handleInputChange} className="cr-input" placeholder="e.g. IoT" /></div>
                <div><label className="cr-label">Batch</label><input type="text" name="batch" value={formData.batch} onChange={handleInputChange} className="cr-input" placeholder="2021-2025" /></div>
                <div style={{ gridColumn: "1 / -1" }}><label className="cr-label">Student ID / Roll No.</label><input type="text" name="rollNumber" value={formData.rollNumber} onChange={handleInputChange} className="cr-input" placeholder="Registration No." /></div>
              </>)}
              {formData.role === 'alumni' && (
                <div><label className="cr-label">Course</label><input type="text" name="course" value={formData.course} onChange={handleInputChange} className="cr-input" placeholder="e.g. B.Tech, MCA" /></div>
              )}
              <div style={{ gridColumn: "1 / -1" }}>
                <label className="cr-label">Temp Password (Auto-generated)</label>
                <input type="text" name="password" value={formData.password} readOnly className="cr-input" style={{ background: "#f9fafb", color: "#6b7280", cursor: "not-allowed", fontFamily: "'JetBrains Mono', monospace", fontSize: "12px" }} placeholder="Fill fields above to generate" />
              </div>
            </div>
          </form>
        </div>
        <div className="cr-modal-footer">
          <button onClick={onClose} className="cr-btn cr-btn-secondary">Cancel</button>
          <button type="submit" form="add-user-form" disabled={isLoading} className="cr-btn cr-btn-primary">{isLoading ? 'Sending...' : 'Send Invitation'}</button>
        </div>
      </div>
    </div>
  );
}

// ─── User Behavior Section ────────────────────────────────────────────────────
function UserBehaviorSection() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortCol, setSortCol] = useState('posts');
  const [sortDir, setSortDir] = useState('desc');
  const [filter, setFilter] = useState('all');

  const buildRows = (users, postData) => {
    const postMap = {};
    postData.forEach(userObj => {
      if (!userObj.user) return;
      const uid = userObj.user._id.toString();
      let posts = userObj.posts.length, likes = 0, comments = 0, lastActive = null;
      userObj.posts.forEach(p => { likes += (p.likes?.length || 0); comments += (p.comments?.length || 0); if (!lastActive || new Date(p.createdAt) > new Date(lastActive)) lastActive = p.createdAt; });
      postMap[uid] = { posts, likes, comments, lastActive };
    });
    return users.map(u => {
      const b = postMap[u._id?.toString() || u.id?.toString()] || { posts: 0, likes: 0, comments: 0, lastActive: null };
      const tier = b.posts === 0 ? 'inactive' : b.posts <= 3 ? 'low' : 'active';
      return { id: u._id || u.id, name: `${u.FirstName} ${u.LastName}`, email: u.Email, role: u.collegeStatus || u.Role || 'user', joinedAt: u.createdAt, posts: b.posts, likes: b.likes, comments: b.comments, lastActive: b.lastActive, tier };
    });
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('developerAuthToken');
        const base = import.meta.env.VITE_DEVELOPER_API_URL;
        const headers = { Authorization: `Bearer ${token}` };
        const [usersRes, postsRes] = await Promise.all([
          axios.get(`${base}/developer/users`, { headers }),
          axios.get(`${base}/developer/view/user-posts`, { headers }),
        ]);
        setRows(buildRows(usersRes.data.status === 1 ? usersRes.data.users : [], postsRes.data.data || []));
      } catch (e) { console.error('UserBehavior error:', e); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  useEffect(() => {
    const handleNewPost = (post) => {
      const uid = post.userId ? (post.userId._id || post.userId).toString() : null;
      if (!uid) return;
      setRows(prev => prev.map(r => {
        if (r.id?.toString() !== uid) return r;
        const np = r.posts + 1;
        return { ...r, posts: np, lastActive: new Date().toISOString(), tier: np === 0 ? 'inactive' : np <= 3 ? 'low' : 'active' };
      }));
    };
    socket.on('newPost', handleNewPost);
    return () => { socket.off('newPost', handleNewPost); };
  }, []);

  const tierMap = {
    active:   { label: 'Active',   cls: 'cr-badge-green' },
    low:      { label: 'Low',      cls: 'cr-badge-amber' },
    inactive: { label: 'Inactive', cls: 'cr-badge-gray' },
  };

  const tierCounts = { active: 0, low: 0, inactive: 0 };
  rows.forEach(r => { if (tierCounts[r.tier] !== undefined) tierCounts[r.tier]++; });

  const toggleSort = (col) => { if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc'); else { setSortCol(col); setSortDir('desc'); } };

  const processed = rows
    .filter(r => {
      const q = search.toLowerCase();
      return (!q || r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q)) && (filter === 'all' || r.tier === filter);
    })
    .sort((a, b) => {
      const d = sortDir === 'asc' ? 1 : -1;
      if (sortCol === 'name') return d * a.name.localeCompare(b.name);
      if (sortCol === 'role') return d * (a.role || '').localeCompare(b.role || '');
      if (sortCol === 'likes') return d * (a.likes - b.likes);
      if (sortCol === 'comments') return d * (a.comments - b.comments);
      if (sortCol === 'lastActive') return d * (new Date(a.lastActive || 0) - new Date(b.lastActive || 0));
      return d * (a.posts - b.posts);
    });

  const formatAgo = (d) => {
    if (!d) return '—';
    const ms = new Date() - new Date(d), m = Math.floor(ms / 60000), h = Math.floor(ms / 3600000), days = Math.floor(ms / 86400000);
    if (m < 1) return 'Just now'; if (m < 60) return `${m}m ago`; if (h < 24) return `${h}h ago`; if (days < 30) return `${days}d ago`;
    return new Date(d).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
  };

  const SortTh = ({ col, label }) => (
    <th onClick={() => toggleSort(col)} style={{ cursor: "pointer", userSelect: "none", color: sortCol === col ? "#2563eb" : undefined }}>
      {label} {sortCol === col ? (sortDir === 'asc' ? '↑' : '↓') : <span style={{ color: "#d1d5db" }}>↕</span>}
    </th>
  );

  return (
    <div>
      {/* Filter strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px", marginBottom: "14px" }}>
        {[
          { key: 'all', label: 'All Users', count: rows.length, cls: 'cr-badge-gray' },
          { key: 'active', label: 'Active', count: tierCounts.active, cls: 'cr-badge-green' },
          { key: 'low', label: 'Low Activity', count: tierCounts.low, cls: 'cr-badge-amber' },
          { key: 'inactive', label: 'Inactive', count: tierCounts.inactive, cls: 'cr-badge-gray' },
        ].map(c => (
          <button key={c.key} onClick={() => setFilter(c.key)}
            style={{ background: filter === c.key ? "#eff6ff" : "#fff", border: `1px solid ${filter === c.key ? "#bfdbfe" : "#e5e7eb"}`, borderRadius: "6px", padding: "10px 12px", cursor: "pointer", textAlign: "left", transition: "all 0.12s" }}>
            <div style={{ fontSize: "18px", fontWeight: 800, color: "#111827", fontFamily: "'JetBrains Mono', monospace", lineHeight: 1 }}>{loading ? "—" : c.count}</div>
            <div style={{ fontSize: "11px", color: "#6b7280", fontWeight: 600, marginTop: "3px" }}>{c.label}</div>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="cr-search" style={{ marginBottom: "14px", maxWidth: "320px" }}>
        <svg className="cr-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
        <input type="text" className="cr-input" style={{ paddingLeft: "32px" }} placeholder="Search by name or email…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div style={{ padding: "32px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading behavior data...</div>
      ) : processed.length === 0 ? (
        <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
          <BarChart2 size={32} style={{ margin: "0 auto 10px", display: "block", color: "#d1d5db" }} />
          <div style={{ fontSize: "13px", fontWeight: 600 }}>No users match filter</div>
        </div>
      ) : (
        <>
          <table className="cr-table">
            <thead>
              <tr>
                <th style={{ width: "40px" }}>#</th>
                <SortTh col="name" label="User" />
                <SortTh col="role" label="Role" />
                <th>Status</th>
                <SortTh col="posts" label="Posts" />
                <SortTh col="likes" label="Likes" />
                <SortTh col="comments" label="Comments" />
                <SortTh col="lastActive" label="Last Active" />
              </tr>
            </thead>
            <tbody>
              {processed.map((r, idx) => {
                const tc = tierMap[r.tier];
                const initials = r.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
                const isTop = idx < 3 && sortCol === 'posts' && r.posts > 0;
                return (
                  <tr key={r.id} style={{ background: isTop ? "#fffbeb" : undefined }}>
                    <td style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "11px", color: "#9ca3af" }}>
                      {sortCol === 'posts' && r.posts > 0 ? (idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`) : `#${idx + 1}`}
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div style={{ width: "28px", height: "28px", borderRadius: "3px", background: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: "10px", flexShrink: 0 }}>{initials}</div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: "12px", fontWeight: 700, color: "#111827", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "140px" }}>{r.name}</div>
                          <div style={{ fontSize: "11px", color: "#9ca3af", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "140px" }}>{r.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="cr-badge cr-badge-gray" style={{ textTransform: "capitalize" }}>{r.role}</span></td>
                    <td><span className={`cr-badge ${tc.cls}`}>{tc.label}</span></td>
                    <td style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, color: r.posts > 0 ? "#111827" : "#d1d5db", textAlign: "center" }}>{r.posts}</td>
                    <td style={{ textAlign: "center", color: r.likes > 0 ? "#dc2626" : "#d1d5db", fontSize: "12px" }}>{r.likes > 0 ? `❤ ${r.likes}` : '—'}</td>
                    <td style={{ textAlign: "center", color: r.comments > 0 ? "#6d28d9" : "#d1d5db", fontSize: "12px" }}>{r.comments > 0 ? `💬 ${r.comments}` : '—'}</td>
                    <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af" }}>{formatAgo(r.lastActive)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: "8px 12px", background: "#f9fafb", borderTop: "1px solid #e5e7eb", fontSize: "11px", color: "#9ca3af", fontFamily: "'JetBrains Mono', monospace" }}>
            Showing {processed.length} of {rows.length} users
          </div>
        </>
      )}
    </div>
  );
}

export default DeveloperManageUsers;
