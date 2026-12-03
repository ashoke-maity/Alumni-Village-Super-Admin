import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ShieldAlert,
  GraduationCap,
  Users,
  ShieldCheck,
  Code2,
  Megaphone,
  ClipboardList,
  Briefcase,
  CalendarDays,
  Sparkles,
  HeartHandshake,
  Settings,
  ChevronRight,
  LogOut,
} from "lucide-react";

/**
 * Single source of truth for Super Admin sidebar navigation sections and routes.
 */
export function getDeveloperNavSections(developerRoute = "") {
  const base = `${developerRoute}/developer/dashboard`;
  return [
    {
      section: "PAGES",
      items: [
        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: base, exact: true },
        { id: "control-room", label: "Control Room", icon: ShieldAlert, href: `${base}/control-room` },
        { id: "batches", label: "Alumni Batches", icon: GraduationCap, href: `${base}/batches` },
        { id: "users", label: "Manage Users", icon: Users, href: `${base}/users` },
        { id: "admins", label: "Manage Admins", icon: ShieldCheck, href: `${base}/admins` },
        { id: "developers", label: "Developer Team", icon: Code2, href: `${base}/developers` },
      ],
    },
    {
      section: "PORTAL CONTENT",
      items: [
        { id: "announcements", label: "User Notices", icon: Megaphone, href: `${base}/announcements` },
        { id: "admin-announcements", label: "Admin Notices", icon: ClipboardList, href: `${base}/admin-announcements` },
        { id: "jobs", label: "Job Postings", icon: Briefcase, href: `${base}/jobs` },
        { id: "events", label: "Events", icon: CalendarDays, href: `${base}/events` },
        { id: "stories", label: "Success Stories", icon: Sparkles, href: `${base}/stories` },
        { id: "donations", label: "Donations", icon: HeartHandshake, href: `${base}/donations` },
      ],
    },
    {
      section: "SYSTEM",
      items: [
        { id: "settings", label: "Settings", icon: Settings, href: `${base}/settings` },
      ],
    },
  ];
}

export default function Navitems({ onNavigate, developerInfo }) {
  const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE || "";
  const navigate = useNavigate();
  const sections = getDeveloperNavSections(developerRoute);

  const firstName = developerInfo?.FirstName || "Super";
  const lastName = developerInfo?.LastName || "Admin";
  const fullName = `${firstName} ${lastName}`.trim();
  const email = developerInfo?.Email || "";
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "SA";

  const handleLogout = () => {
    localStorage.removeItem("developerAuthToken");
    if (onNavigate) onNavigate();
    navigate(`${developerRoute}/developer/login`);
  };

  return (
    <section className="w-full h-full bg-white flex flex-col justify-between select-none">
      <div className="overflow-y-auto flex-1">
        {/* Brand */}
        <div className="h-[68px] px-5 flex items-center gap-3 border-b border-[#eef0f6]">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white shadow-sm"
            style={{ background: "linear-gradient(135deg, #FF993A 0%, #EF4444 100%)" }}
          >
            <GraduationCap size={18} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="font-extrabold text-[15px] tracking-tight text-gray-900 truncate">
              AlumniConnect
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              Super Admin
            </div>
          </div>
        </div>

        <nav className="p-3 space-y-4">
          {sections.map((group) => (
            <div key={group.section}>
              <div className="cr-nav-section">{group.section}</div>
              <div>
                {group.items.map(({ id, label, icon: Icon, href, exact }) => (
                  <NavLink
                    key={id}
                    to={href}
                    end={exact}
                    onClick={onNavigate}
                    className={({ isActive }) => `cr-nav-item${isActive ? " active" : ""}`}
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          size={16}
                          strokeWidth={isActive ? 2.2 : 1.8}
                          className={isActive ? "text-white flex-shrink-0" : "text-gray-400 flex-shrink-0"}
                        />
                        <span className="flex-1 truncate">{label}</span>
                        <ChevronRight
                          size={14}
                          className={isActive ? "text-white/90 flex-shrink-0" : "text-gray-300 flex-shrink-0"}
                        />
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#eef0f6] p-3 bg-gray-50/60">
        <div className="flex items-center gap-2.5 px-2 py-2">
          {developerInfo?.ProfileImage ? (
            <img
              src={developerInfo.ProfileImage}
              alt={fullName}
              className="w-9 h-9 rounded-full object-cover flex-shrink-0 border border-gray-200"
            />
          ) : (
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0"
              style={{ background: "linear-gradient(135deg, #FF993A 0%, #FF6B26 100%)" }}
            >
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-gray-900 truncate">{fullName}</div>
            <div className="text-[11px] text-gray-400 truncate">{email || "Super Admin"}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut size={15} />
          </button>
        </div>
      </footer>
    </section>
  );
}
