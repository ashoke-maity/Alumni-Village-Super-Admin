import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import axios from "../../apis/axios";

const navItems = (developerRoute) => [
  { id: 1, label: "Dashboard", icon: "🏠", href: `${developerRoute}/developer/dashboard`, exact: true },
  { id: 2, label: "Manage Users", icon: "👥", href: `${developerRoute}/developer/dashboard/users` },
  { id: 3, label: "Manage Admins", icon: "🛡️", href: `${developerRoute}/developer/dashboard/admins` },
  { id: 3.5, label: "Alumni Batches", icon: "🎓", href: `${developerRoute}/developer/dashboard/batches` },
  { id: 4, label: "Developer Team", icon: "💻", href: `${developerRoute}/developer/dashboard/developers` },
  { id: 4.1, label: "User Notices", icon: "📢", href: `${developerRoute}/developer/dashboard/announcements` },
  { id: 4.5, label: "Admin Notices", icon: "📋", href: `${developerRoute}/developer/dashboard/admin-announcements` },
  { id: 5, label: "Career Opportunities", icon: "💼", href: `${developerRoute}/developer/dashboard/jobs` },
  { id: 6, label: "Campus Calendar", icon: "📅", href: `${developerRoute}/developer/dashboard/events` },
  { id: 7, label: "Spotlight Stories", icon: "⭐", href: `${developerRoute}/developer/dashboard/stories` },
  { id: 8, label: "Donations", icon: "❤️", href: `${developerRoute}/developer/dashboard/donations`, isDisabled: true },
];

export default function Navitems() {
  const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE;
  const navigate = useNavigate();
  const location = useLocation();
  const [adminName, setAdminName] = useState("Developer");
  const [adminEmail, setAdminEmail] = useState("");
  const [profilePicUrl, setProfilePicUrl] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const token = localStorage.getItem("developerAuthToken");
        if (!token) return;
        const res = await axios.get(
          `${import.meta.env.VITE_DEVELOPER_API_URL}/developer/dashboard`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.status === 200) {
          const admin = res.data.admin;
          const first = admin.FirstName;
          const last = admin.LastName;
          setFirstName(first);
          setLastName(last);
          setAdminName(`${first} ${last}`.trim());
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
        if (!event.target.closest(".nav-item")) setShowDropdown(false);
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

  const sidebarItems = navItems(developerRoute);
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

  return (
    <section className="nav-items bg-slate-950 w-full flex flex-col justify-between h-full">
      {/* Header */}
      <div>
        <div className="py-4 px-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center flex-shrink-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" className="w-4 h-4">
                <circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              </svg>
            </div>
            <span className="text-white font-bold text-sm">Super Admin Portal</span>
          </div>
        </div>

        <nav className="mt-3 flex flex-col gap-0.5 px-2">
          {sidebarItems.map(({ id, icon, label, href, exact, isDisabled }) => {
            if (isDisabled) {
              return (
                <div
                  key={id}
                  onClick={() => alert("This section is under development")}
                  className="nav-item flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer text-slate-600 opacity-60"
                >
                  <span className="text-base">{icon}</span>
                  <span className="text-sm font-medium">{label}</span>
                  <span className="ml-auto text-[9px] bg-slate-800 text-slate-600 px-1.5 py-0.5 rounded font-medium">SOON</span>
                </div>
              );
            }
            return (
              <NavLink
                key={id}
                to={href}
                end={exact}
                className={({ isActive }) =>
                  `nav-item flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="text-base">{icon}</span>
                    <span className="text-sm font-medium">{label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800 relative" ref={dropdownRef}>
        <div className="px-3 py-3">
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Profile menu"
          >
            {profilePicUrl ? (
              <img src={profilePicUrl} alt={adminName} className="w-9 h-9 rounded-lg object-cover flex-shrink-0 ring-2 ring-slate-700" />
            ) : (
              <div className="bg-gradient-to-br from-blue-500 to-blue-700 text-white rounded-lg w-9 h-9 flex items-center justify-center font-bold text-sm flex-shrink-0">
                {initials}
              </div>
            )}
            <article className="flex-1 min-w-0 text-left">
              <h2 className="text-slate-200 text-sm font-medium truncate">{adminName}</h2>
              <p className="text-slate-500 text-xs truncate">{adminEmail}</p>
            </article>
            <svg
              className={`w-3.5 h-3.5 text-slate-500 transition-transform flex-shrink-0 ${showDropdown ? "rotate-180" : ""}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        {showDropdown && (
          <div className="absolute bottom-full left-2 right-2 mb-2 bg-slate-900 rounded-xl border border-slate-700 shadow-2xl shadow-black/50 py-1.5 z-50">
            <NavLink
              to={`${developerRoute}/developer/dashboard/settings`}
              onClick={() => setShowDropdown(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 text-sm transition-colors rounded-lg mx-1 ${
                  isActive ? "bg-blue-900/50 text-blue-300" : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-4 h-4 text-slate-400">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span>Account Settings</span>
            </NavLink>
            <div className="border-t border-slate-800 my-1" />
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors rounded-lg mx-1"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-4 h-4">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16,17 21,12 16,7" /><line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </footer>
    </section>
  );
}
