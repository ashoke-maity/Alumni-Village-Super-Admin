import React, { useState, useRef, useEffect } from "react";
import LoadingOverlay from "../../components/shared/LoadingOverlay";
import Toast from "../../utils/toast";
import axios from "../../apis/axios";
import { useNavigate } from "react-router-dom";

function DeveloperSettings() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Loading...");
  const [profileButtonLoading, setProfileButtonLoading] = useState(false);
  const [passwordButtonLoading, setPasswordButtonLoading] = useState(false);

  const [profile, setProfile] = useState({ FirstName: "", LastName: "", ProfileImage: "" });
  const [originalProfile, setOriginalProfile] = useState({ FirstName: "", LastName: "", ProfileImage: "" });
  const [selectedFile, setSelectedFile] = useState(null);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });

  useEffect(() => {
    const fetchAdminData = async () => {
      setIsLoading(true); setLoadingMessage("Loading your profile...");
      try {
        const token = localStorage.getItem("developerAuthToken");
        const res = await axios.get(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/dashboard`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.status === 200 && res.data.admin) {
          setProfile({ FirstName: res.data.admin.FirstName || "", LastName: res.data.admin.LastName || "", ProfileImage: res.data.admin.ProfileImage || "" });
          setOriginalProfile({ FirstName: res.data.admin.FirstName || "", LastName: res.data.admin.LastName || "", ProfileImage: res.data.admin.ProfileImage || "" });
        }
      } catch { Toast.error("Failed to load profile data"); }
      finally { setIsLoading(false); }
    };
    fetchAdminData();
  }, []);

  const handleProfileChange = (e) => { const { name, value } = e.target; setProfile(prev => ({ ...prev, [name]: value })); };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { Toast.warning("Image file should be less than 5MB"); return; }
      setSelectedFile(file);
      setProfile(prev => ({ ...prev, ProfileImage: URL.createObjectURL(file) }));
    }
  };

  const handleRemoveProfileImage = async () => {
    if (!profile.ProfileImage) return;
    setIsLoading(true); setLoadingMessage("Removing profile image...");
    try {
      const token = localStorage.getItem("developerAuthToken");
      await axios.delete(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/profile-image`, { headers: { Authorization: `Bearer ${token}` } });
      setProfile(prev => ({ ...prev, ProfileImage: "" })); setSelectedFile(null);
      Toast.success("Profile image removed");
    } catch (err) { Toast.error(err.response?.data?.msg || "Failed to remove profile image."); }
    finally { setIsLoading(false); }
  };

  const handleLogout = () => {
    setIsLoading(true); setLoadingMessage("Signing out...");
    setTimeout(() => { localStorage.clear(); navigate(`${import.meta.env.VITE_DEVELOPER_ROUTE}/developer/login`); }, 800);
  };

  const handlePasswordChange = (e) => { setPasswordForm({ ...passwordForm, [e.target.name]: e.target.value }); };

  const profileChanged = profile.FirstName !== originalProfile.FirstName || profile.LastName !== originalProfile.LastName || selectedFile !== null;

  const handleProfileSave = async (e) => {
    e.preventDefault(); setProfileButtonLoading(true);
    try {
      const token = localStorage.getItem("developerAuthToken");
      const formData = new FormData();
      formData.append("FirstName", profile.FirstName);
      formData.append("LastName", profile.LastName);
      if (selectedFile) formData.append("profilePic", selectedFile);
      await axios.put(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/update-profile`, formData, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" } });
      setOriginalProfile({ FirstName: profile.FirstName, LastName: profile.LastName, ProfileImage: profile.ProfileImage });
      setSelectedFile(null);
      Toast.success("Profile updated successfully!");
    } catch (err) { Toast.error(err.response?.data?.msg || "Failed to update profile."); }
    finally { setProfileButtonLoading(false); }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { Toast.error("Passwords do not match"); return; }
    setPasswordButtonLoading(true);
    try {
      const token = localStorage.getItem("developerAuthToken");
      const formData = new FormData();
      formData.append("currentPassword", passwordForm.currentPassword);
      formData.append("newPassword", passwordForm.newPassword);
      await axios.put(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/change-password`, formData, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" } });
      Toast.success("Password updated. Redirecting to login...");
      setTimeout(() => { localStorage.removeItem("developerAuthToken"); navigate(`${import.meta.env.VITE_DEVELOPER_ROUTE}/developer/login`); }, 2000);
    } catch (err) { Toast.error(err.response?.data?.msg || "Failed to change password."); }
    finally { setPasswordButtonLoading(false); }
  };

  const initials = `${profile.FirstName?.[0] || ''}${profile.LastName?.[0] || ''}`.toUpperCase();

  return (
    <div style={{ background: "#f0f2f5", minHeight: "100vh" }}>
      <LoadingOverlay loading={isLoading} message={loadingMessage} />

      <div style={{ padding: "20px", maxWidth: "900px" }}>
        {/* Page Header */}
        <div style={{ marginBottom: "20px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#6b7280", marginBottom: "3px" }}>Account</div>
          <div style={{ fontSize: "18px", fontWeight: 700, color: "#111827" }}>Settings</div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>

          {/* ── Profile Card ── */}
          <div className="cr-panel">
            <div className="cr-panel-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="1.8" width="14" height="14"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                <span className="cr-panel-title">Profile Settings</span>
              </div>
            </div>
            <div style={{ padding: "20px" }}>
              {/* Avatar */}
              <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "20px", paddingBottom: "16px", borderBottom: "1px solid #e5e7eb" }}>
                <div style={{ position: "relative", flexShrink: 0 }}>
                  <div
                    style={{ width: "64px", height: "64px", borderRadius: "4px", overflow: "hidden", cursor: "pointer", border: "1px solid #d1d5db", position: "relative" }}
                    onClick={() => fileInputRef.current.click()}
                  >
                    {profile.ProfileImage ? (
                      <img src={profile.ProfileImage} alt="Profile" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <div style={{ width: "100%", height: "100%", background: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700, fontSize: "20px" }}>{initials}</div>
                    )}
                    <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", opacity: 0, transition: "opacity 0.15s" }}
                      onMouseEnter={e => e.currentTarget.style.opacity = 1}
                      onMouseLeave={e => e.currentTarget.style.opacity = 0}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" width="18" height="18"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                    </div>
                    <input type="file" accept="image/*" onChange={handleImageSelect} ref={fileInputRef} hidden />
                  </div>
                  {profile.ProfileImage && (
                    <button
                      type="button"
                      onClick={handleRemoveProfileImage}
                      style={{ position: "absolute", top: "-6px", right: "-6px", width: "18px", height: "18px", borderRadius: "50%", background: "#dc2626", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" width="10" height="10"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: "14px", fontWeight: 700, color: "#111827" }}>{profile.FirstName} {profile.LastName}</div>
                  <div style={{ fontSize: "11px", color: "#6b7280", marginTop: "2px" }}>Super Administrator</div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current.click()}
                    className="cr-btn cr-btn-secondary"
                    style={{ marginTop: "8px", padding: "4px 10px", fontSize: "11px" }}
                  >Change Photo</button>
                </div>
              </div>

              {/* Name Form */}
              <form onSubmit={handleProfileSave} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label className="cr-label">First Name</label>
                    <input type="text" name="FirstName" className="cr-input" value={profile.FirstName} onChange={handleProfileChange} required />
                  </div>
                  <div>
                    <label className="cr-label">Last Name</label>
                    <input type="text" name="LastName" className="cr-input" value={profile.LastName} onChange={handleProfileChange} required />
                  </div>
                </div>
                {profileChanged && (
                  <button type="submit" disabled={profileButtonLoading} className="cr-btn cr-btn-primary" style={{ width: "100%", justifyContent: "center" }}>
                    {profileButtonLoading ? "Saving..." : "Save Changes"}
                  </button>
                )}
              </form>
            </div>
          </div>

          {/* ── Password Card ── */}
          <div className="cr-panel">
            <div className="cr-panel-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="1.8" width="14" height="14"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <span className="cr-panel-title">Change Password</span>
              </div>
            </div>
            <div style={{ padding: "20px" }}>
              <form onSubmit={handlePasswordSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label className="cr-label">Current Password</label>
                  <input type="password" name="currentPassword" className="cr-input" value={passwordForm.currentPassword} onChange={handlePasswordChange} required />
                </div>
                <div>
                  <label className="cr-label">New Password</label>
                  <input type="password" name="newPassword" className="cr-input" value={passwordForm.newPassword} onChange={handlePasswordChange} required />
                </div>
                <div>
                  <label className="cr-label">Confirm New Password</label>
                  <input type="password" name="confirmPassword" className="cr-input" value={passwordForm.confirmPassword} onChange={handlePasswordChange} required />
                </div>
                <button type="submit" disabled={passwordButtonLoading} className="cr-btn cr-btn-primary" style={{ width: "100%", justifyContent: "center" }}>
                  {passwordButtonLoading ? "Updating..." : "Update Password"}
                </button>
              </form>
            </div>
          </div>

          {/* ── Session / Danger Zone ── */}
          <div className="cr-panel" style={{ gridColumn: "1 / -1", borderLeft: "3px solid #dc2626" }}>
            <div className="cr-panel-header" style={{ background: "#fef2f2" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="1.8" width="14" height="14"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <span className="cr-panel-title" style={{ color: "#b91c1c" }}>Session Control</span>
              </div>
            </div>
            <div style={{ padding: "16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: "13px", fontWeight: 600, color: "#111827" }}>Sign Out</div>
                <div style={{ fontSize: "11px", color: "#6b7280", marginTop: "2px" }}>Terminate the current admin session and return to login</div>
              </div>
              <button onClick={handleLogout} className="cr-btn cr-btn-danger">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DeveloperSettings;
