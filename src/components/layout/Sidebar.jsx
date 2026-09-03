import React, { useEffect, useState, useRef } from "react";
import { Link, useNavigate, NavLink, useLocation } from "react-router-dom";

import axios from "../../apis/axios";

// Minimal SVG icons
const Ico = {
  dashboard: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
  users: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  shield: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  devTeam: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>,
  megaphone: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>,
  adminNote: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/></svg>,
  briefcase: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>,
  calendar: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  story: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 3"/></svg>,
  heart: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>,
  settings: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="14" height="14"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  logout: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="14" height="14"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  chevron: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12"><polyline points="6,9 12,15 18,9"/></svg>,
  controlRoom: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="15" height="15"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/><circle cx="7" cy="8" r="1"/><circle cx="12" cy="8" r="1"/><circle cx="17" cy="8" r="1"/><path d="M7 11h2M12 11h2M17 11h2"/></svg>,
};

function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE;

  const navItems = [
    { id: 0, icon: Ico.controlRoom, label: "Control Room", href: `${developerRoute}/developer/dashboard/control-room`, highlight: true },
    { id: 1, icon: Ico.dashboard,   label: "Dashboard",    href: `${developerRoute}/developer/dashboard`, exact: true },
  ];

  const [adminName, setAdminName] = useState("Developer");
  const [adminLastName, setAdminLastName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [profilePicUrl, setProfilePicUrl] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const token = localStorage.getItem("developerAuthToken");
        const res = await axios.get(
          `${import.meta.env.VITE_DEVELOPER_API_URL}/developer/dashboard`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.status === 200) {
          const admin = res.data.admin;
          setAdminName(admin.FirstName);
          setAdminLastName(admin.LastName);
          setAdminEmail(admin.Email);
          setProfilePicUrl(admin.ProfileImage || "");
        }
      } catch (error) {
        console.error("Error fetching developer data:", error);
      }
    };
    fetchAdminData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        const navItem = event.target.closest(".cr-nav-item");
        if (!navItem) setShowDropdown(false);
      }
    };
    if (showDropdown) {
      setTimeout(() => document.addEventListener("mousedown", handleClickOutside), 100);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showDropdown]);

  const handleLogout = () => {
    localStorage.removeItem("developerAuthToken");
    navigate(`${developerRoute}/developer/login`);
  };

  const initials = `${adminName.charAt(0)}${adminLastName.charAt(0)}`.toUpperCase();

  return (
    <aside className="cr-sidebar hidden lg:flex flex-col">
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>

          {/* Brand */}
          <div style={{ padding: "0 12px", height: "48px", display: "flex", alignItems: "center", borderBottom: "1px solid #252930", flexShrink: 0 }}>
            <Link to="/home" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none" }}>
              <div style={{ width: "28px", height: "28px", background: "#2563eb", borderRadius: "4px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" width="15" height="15">
                  <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                </svg>
              </div>
              <div>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#e2e8f0", lineHeight: 1.2 }}>AlumniConnect</div>
                <div style={{ fontSize: "10px", color: "#4b5563", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>Control Center</div>
              </div>
            </Link>
          </div>

          <nav style={{ flex: 1, overflowY: "auto", padding: "8px 8px" }}>
            <div className="cr-nav-section">Control</div>
            {navItems.map(({ id, icon, label, href, exact, disabled, highlight }) => {
              if (id === 1) return (
                <React.Fragment key="platform-section">
                  <div className="cr-nav-section" style={{ marginTop: "8px" }}>Platform</div>
                  <NavLink
                    to={href}
                    end={exact || href === `${developerRoute}/developer/dashboard`}
                    className={({ isActive }) => `cr-nav-item${isActive ? " active" : ""}`}
                  >
                    {({ isActive }) => (
                      <>
                        <span style={{ flexShrink: 0, display: "flex", color: isActive ? "white" : "#6b7280" }}>{icon}</span>
                        <span>{label}</span>
                      </>
                    )}
                  </NavLink>
                </React.Fragment>
              );

              if (disabled) {
                return (
                  <div
                    key={id}
                    onClick={() => alert("This section is under development")}
                    className="cr-nav-item"
                    style={{ opacity: 0.4, cursor: "default" }}
                    title="Under development"
                  >
                    <span style={{ flexShrink: 0, display: "flex" }}>{icon}</span>
                    <span style={{ flex: 1 }}>{label}</span>
                    <span style={{ fontSize: "9px", background: "#374151", color: "#6b7280", padding: "1px 5px", borderRadius: "2px", fontWeight: 700 }}>SOON</span>
                  </div>
                );
              }

              if (highlight) {
                return (
                  <NavLink
                    key={id}
                    to={href}
                    className={({ isActive }) => `cr-nav-item${isActive ? " active" : ""}`}
                    style={({ isActive }) => isActive ? {} : {
                      background: "rgba(220,38,38,0.08)",
                      border: "1px solid rgba(220,38,38,0.15)",
                      color: "#f87171",
                      marginBottom: "2px",
                    }}
                  >
                    {({ isActive }) => (
                      <>
                        <span style={{ flexShrink: 0, display: "flex", color: isActive ? "white" : "#f87171" }}>{icon}</span>
                        <span style={{ flex: 1 }}>{label}</span>
                        {!isActive && <span style={{ fontSize: "9px", background: "rgba(220,38,38,0.2)", color: "#f87171", padding: "1px 5px", borderRadius: "2px", fontWeight: 700 }}>LIVE</span>}
                      </>
                    )}
                  </NavLink>
                );
              }

              return (
                <NavLink
                  key={id}
                  to={href}
                  end={exact || href === `${developerRoute}/developer/dashboard`}
                  className={({ isActive }) => {
                    const isEventsActive = label === "Events" && location.pathname.includes("/addEvents");
                    const isJobsActive = label === "Job Postings" && location.pathname.includes("/addJobs");
                    const isStoriesActive = label === "Stories" && location.pathname.includes("/addStories");
                    const active = isActive || isEventsActive || isJobsActive || isStoriesActive;
                    return `cr-nav-item${active ? " active" : ""}`;
                  }}
                >
                  {({ isActive }) => {
                    const active = isActive ||
                      (label === "Events" && location.pathname.includes("/addEvents")) ||
                      (label === "Job Postings" && location.pathname.includes("/addJobs")) ||
                      (label === "Stories" && location.pathname.includes("/addStories"));
                    return (
                      <>
                        <span style={{ flexShrink: 0, display: "flex", color: active ? "white" : "#6b7280" }}>{icon}</span>
                        <span>{label}</span>
                      </>
                    );
                  }}
                </NavLink>
              );
            })}
          </nav>

          {/* Profile Footer */}
          <footer style={{ borderTop: "1px solid #252930", padding: "8px", position: "relative", flexShrink: 0 }} ref={dropdownRef}>
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: "8px", padding: "8px", borderRadius: "4px", background: "none", border: "none", cursor: "pointer", transition: "background 0.12s", textAlign: "left" }}
              onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"}
              onMouseLeave={e => e.currentTarget.style.background = "none"}
            >
              {profilePicUrl ? (
                <img src={profilePicUrl} alt="Profile" style={{ width: "32px", height: "32px", borderRadius: "3px", objectFit: "cover", flexShrink: 0 }} />
              ) : (
                <div style={{ width: "32px", height: "32px", borderRadius: "3px", background: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700, fontSize: "12px", flexShrink: 0 }}>
                  {initials}
                </div>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "12px", fontWeight: 600, color: "#e2e8f0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{adminName} {adminLastName}</div>
                <div style={{ fontSize: "10px", color: "#4b5563", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Super Admin</div>
              </div>
              <span style={{ color: "#4b5563", transition: "transform 0.2s", transform: showDropdown ? "rotate(180deg)" : "none", display: "flex" }}>{Ico.chevron}</span>
            </button>

            {showDropdown && (
              <div style={{ position: "absolute", bottom: "calc(100% + 4px)", left: "8px", right: "8px", background: "#252930", border: "1px solid #374151", borderRadius: "4px", boxShadow: "0 8px 24px rgba(0,0,0,0.4)", overflow: "hidden", zIndex: 50 }}>
                <NavLink
                  to={`${developerRoute}/developer/dashboard/settings`}
                  onClick={() => setShowDropdown(false)}
                  style={{ display: "flex", alignItems: "center", gap: "8px", padding: "9px 12px", fontSize: "12px", color: "#9ca3af", textDecoration: "none", transition: "all 0.1s" }}
                  onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.06)"; e.currentTarget.style.color = "#e2e8f0"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = "#9ca3af"; }}
                >
                  {Ico.settings}
                  <span>Account Settings</span>
                </NavLink>
                <div style={{ borderTop: "1px solid #374151" }} />
                <button
                  onClick={handleLogout}
                  style={{ width: "100%", display: "flex", alignItems: "center", gap: "8px", padding: "9px 12px", fontSize: "12px", color: "#f87171", background: "none", border: "none", cursor: "pointer", textAlign: "left", fontFamily: "inherit", transition: "all 0.1s" }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.1)"}
                  onMouseLeave={e => e.currentTarget.style.background = "none"}
                >
                  {Ico.logout}
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </footer>
      </div>
    </aside>
  );
}

export default Sidebar;
