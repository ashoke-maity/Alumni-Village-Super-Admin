import React, { useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate, NavLink } from "react-router-dom";
import axios from "../../apis/axios";
import socket from "../../socket/socket";
import Sidebar from "./Sidebar";
import MobileSidebar from "./MobileSidebar";
import { getDeveloperNavSections } from "./Navitems";
import {
  Search,
  Bell,
  Mail,
  ChevronDown,
  Settings,
  LogOut,
  Menu,
  ShieldAlert,
} from "lucide-react";

const API = () => import.meta.env.VITE_DEVELOPER_API_URL;
const TOKEN = () => localStorage.getItem("developerAuthToken");

const DeveloperLayout = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE || "";

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [developerInfo, setDeveloperInfo] = useState({
    FirstName: "Super",
    LastName: "Admin",
    Email: "",
    ProfileImage: "",
  });
  const [serverLockdown, setServerLockdown] = useState(false);
  const [socketConnected, setSocketConnected] = useState(socket.connected);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const searchRef = useRef(null);
  const profileRef = useRef(null);

  const navItemsFlat = useMemo(() => {
    return getDeveloperNavSections(developerRoute).flatMap((group) =>
      group.items.map((item) => ({ ...item, section: group.section }))
    );
  }, [developerRoute]);

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return navItemsFlat;
    return navItemsFlat.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q)
    );
  }, [navItemsFlat, searchQuery]);

  useEffect(() => {
    const token = TOKEN();
    if (!token) {
      navigate(`${developerRoute}/developer/login`, { replace: true });
      return;
    }

    const fetchShellData = async () => {
      try {
        const [dashRes, ctrlRes] = await Promise.all([
          axios.get(`${API()}/developer/dashboard`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios
            .get(`${API()}/developer/control-room/status`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            .catch(() => null),
        ]);

        if (dashRes.status === 200 && dashRes.data?.admin) {
          setDeveloperInfo(dashRes.data.admin);
        }
        if (ctrlRes?.data?.controls) {
          setServerLockdown(Boolean(ctrlRes.data.controls.server_lockdown));
        }
      } catch (err) {
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          localStorage.removeItem("developerAuthToken");
          navigate(`${developerRoute}/developer/login`, { replace: true });
        }
      }
    };

    fetchShellData();
  }, [navigate, developerRoute]);

  useEffect(() => {
    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);
    const onControlChange = ({ key, value }) => {
      if (key === "server_lockdown") setServerLockdown(Boolean(value));
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("systemControlChanged", onControlChange);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("systemControlChanged", onControlChange);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setProfileMenuOpen(false);
  }, [pathname]);

  const handleLogout = () => {
    localStorage.removeItem("developerAuthToken");
    navigate(`${developerRoute}/developer/login`);
  };

  const fullName =
    [developerInfo.FirstName, developerInfo.LastName].filter(Boolean).join(" ").trim() ||
    "Super Admin";
  const initials = `${(developerInfo.FirstName || "S").charAt(0)}${(
    developerInfo.LastName || "A"
  ).charAt(0)}`.toUpperCase();

  return (
    <main className="developer-layout min-h-screen flex bg-[#f4f5f9] text-[#111827]">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <MobileSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        developerInfo={developerInfo}
      />

      <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
        {/* Top White SaaS Bar */}
        <header className="h-[68px] bg-white border-b border-[#eceef4] px-4 sm:px-7 flex items-center justify-between gap-4 flex-shrink-0 z-30">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#eceef4] text-gray-600 hover:bg-gray-50 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>

            {/* Quick Section Search */}
            <div ref={searchRef} className="relative w-full max-w-[380px]">
              <div className="flex items-center gap-2.5 bg-[#f4f5f9] border border-transparent focus-within:border-[#ff8a2b]/60 focus-within:bg-white rounded-xl px-3.5 py-2 transition-all">
                <Search size={15} className="text-gray-400 flex-shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && filteredRoutes.length > 0) {
                      navigate(filteredRoutes[0].href);
                      setSearchQuery("");
                      setSearchOpen(false);
                    }
                  }}
                  placeholder="Search"
                  className="w-full bg-transparent text-[13px] text-gray-800 placeholder-gray-400 outline-none"
                />
              </div>

              {searchOpen && (
                <div className="absolute left-0 right-0 mt-2 bg-white border border-[#eceef4] rounded-2xl shadow-xl py-2 z-50 max-h-72 overflow-y-auto">
                  {filteredRoutes.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-gray-400">
                      No matching portal sections
                    </div>
                  ) : (
                    filteredRoutes.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            navigate(item.href);
                            setSearchQuery("");
                            setSearchOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2 text-left hover:bg-[#fff7f0] transition-colors cursor-pointer"
                        >
                          <Icon size={15} className="text-[#ff7a29] flex-shrink-0" />
                          <span className="text-[13px] font-medium text-gray-800 flex-1 truncate">
                            {item.label}
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                            {item.section}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Header Cluster */}
          <div className="flex items-center gap-2 sm:gap-3.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => navigate(`${developerRoute}/developer/dashboard/announcements`)}
              title="User Notices"
              className="relative w-9 h-9 rounded-xl flex items-center justify-center text-gray-500 hover:text-[#ff6b26] hover:bg-[#fff4ec] transition-colors cursor-pointer"
            >
              <Bell size={18} />
            </button>

            <button
              type="button"
              onClick={() => navigate(`${developerRoute}/developer/dashboard/batches`)}
              title="Alumni Batches & Messaging"
              className="relative w-9 h-9 rounded-xl flex items-center justify-center text-gray-500 hover:text-[#ff6b26] hover:bg-[#fff4ec] transition-colors cursor-pointer"
            >
              <Mail size={18} />
            </button>

            <div className="hidden sm:block h-6 w-px bg-[#eceef4]" />

            {/* Profile Trigger */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-[#f6f7fb] transition-colors cursor-pointer"
              >
                {developerInfo.ProfileImage ? (
                  <img
                    src={developerInfo.ProfileImage}
                    alt={fullName}
                    className="w-9 h-9 rounded-full object-cover border border-gray-200 flex-shrink-0"
                  />
                ) : (
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 shadow-sm"
                    style={{ background: "linear-gradient(135deg, #FF993A 0%, #FF6B26 100%)" }}
                  >
                    {initials}
                  </div>
                )}

                <div className="hidden md:block text-left leading-tight">
                  <div className="text-[13px] font-bold text-gray-900 max-w-[140px] truncate">
                    {fullName}
                  </div>
                  <div className="text-[11px] font-medium text-gray-400">
                    Super Administrator
                  </div>
                </div>
                <ChevronDown size={14} className="text-gray-400 hidden md:block" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#eceef4] rounded-2xl shadow-xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-[#f1f3f8]">
                    <div className="text-xs font-bold text-gray-900 truncate">{fullName}</div>
                    <div className="text-[11px] text-gray-400 truncate">
                      {developerInfo.Email || "Super Admin"}
                    </div>
                  </div>
                  <NavLink
                    to={`${developerRoute}/developer/dashboard/settings`}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-gray-700 hover:bg-[#fff7f0] hover:text-[#ff6b26] transition-colors"
                  >
                    <Settings size={15} />
                    <span>Account Settings</span>
                  </NavLink>
                  <NavLink
                    to={`${developerRoute}/developer/dashboard/control-room`}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-gray-700 hover:bg-[#fff7f0] hover:text-[#ff6b26] transition-colors"
                  >
                    <ShieldAlert size={15} />
                    <span>Control Room</span>
                  </NavLink>
                  <div className="my-1 border-t border-[#f1f3f8]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-red-600 hover:bg-red-50 transition-colors cursor-pointer text-left"
                  >
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>

            {/* Live Server Health Status Pill */}
            <button
              type="button"
              onClick={() => navigate(`${developerRoute}/developer/dashboard/control-room`)}
              title={serverLockdown ? "Server in Lockdown" : "Server Operational"}
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                serverLockdown
                  ? "bg-red-50 text-red-600 border-red-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  serverLockdown
                    ? "bg-red-500"
                    : socketConnected
                    ? "bg-emerald-500"
                    : "bg-amber-500"
                }`}
              />
              <span>{serverLockdown ? "Lockdown" : "Live"}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Content Outlet */}
        <div className="flex-1 overflow-y-auto bg-[#f4f5f9]">
          <Outlet context={{ developerInfo, serverLockdown, socketConnected }} />
        </div>
      </div>
    </main>
  );
};

export default DeveloperLayout;
