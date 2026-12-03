import React, { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import axios from "../../apis/axios";
import socket from "../../socket/socket";
import { PageTransition } from "../../components/layout";
import DeveloperManageUsers from "./DeveloperManageUsers";
import DeveloperManageAdmins from "./DeveloperManageAdmins";
import DeveloperAdminAnnouncements from "./DeveloperAdminAnnouncements";
import DeveloperAnnouncements from "./DeveloperAnnouncements";
import DeveloperDonations from "./DeveloperDonations";
import DeveloperPostControl from "./DeveloperPostControl";
import DeveloperBatchMessaging from "./DeveloperBatchMessaging";
import { RefreshCw, ArrowLeft, ShieldAlert, Search, Trash2 } from "lucide-react";

const API = import.meta.env.VITE_DEVELOPER_API_URL;
const TOKEN = () => localStorage.getItem("developerAuthToken");

function fmtTime(d) {
  if (!d) return "--:--:--";
  const dt = new Date(d);
  return (
    dt.toLocaleTimeString("en-GB", { hour12: false }) +
    " " +
    dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
  );
}

function timeAgo(d) {
  if (!d) return "—";
  const ms = Date.now() - new Date(d);
  const s = Math.floor(ms / 1000);
  const m = Math.floor(ms / 60000);
  const h = Math.floor(ms / 3600000);
  if (s < 10) return "Just now";
  if (s < 60) return `${s}s`;
  if (m < 60) return `${m}m`;
  if (h < 24) return `${h}h`;
  return `${Math.floor(ms / 86400000)}d`;
}

const ACTOR_BADGE = {
  superadmin: "bg-orange-50 text-[#ff6b26] border-orange-200",
  admin: "bg-amber-50 text-amber-700 border-amber-200",
  user: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const ACTION_COLOR = {
  USER_LOGIN: "text-emerald-600",
  ADMIN_LOGIN: "text-amber-600",
  SUPERADMIN_LOGIN: "text-[#ff6b26]",
  SYSTEM_CONTROL_CHANGED: "text-red-600",
  LOGS_CLEARED: "text-gray-500",
};

function PanelCard({ title, badge, badgeTone = "orange", children, className = "" }) {
  const toneCls =
    badgeTone === "green"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : badgeTone === "red"
      ? "bg-red-50 text-red-600 border-red-200"
      : badgeTone === "amber"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-[#fff4ec] text-[#ff6b26] border-orange-200";

  return (
    <div
      className={`bg-white border border-[#eef0f6] rounded-2xl shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col ${className}`}
    >
      <div className="px-5 py-3.5 border-b border-[#f1f3f8] flex items-center justify-between gap-2 bg-white">
        <span className="text-[13.5px] font-bold text-[#111827]">{title}</span>
        {badge && (
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${toneCls}`}
          >
            {badge}
          </span>
        )}
      </div>
      <div className="flex-1 flex flex-col min-h-0">{children}</div>
    </div>
  );
}

function ControlSwitch({ label, sublabel, on, onToggle, loading, danger, readonly }) {
  const activeColor = danger ? "#ef4444" : "#10b981";
  const offColor = danger ? "#9ca3af" : "#ef4444";
  const pillColor = on ? activeColor : offColor;

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-[#f1f3f8] bg-[#fafbfe] hover:bg-white transition-colors">
      <span
        className="w-2 h-2 rounded-full flex-shrink-0"
        style={{ backgroundColor: pillColor }}
      />
      <div className="flex-1 min-w-0">
        <div className="text-[12.5px] font-semibold text-gray-800 truncate">{label}</div>
        {sublabel && (
          <div className="text-[11px] text-gray-400 truncate">{sublabel}</div>
        )}
      </div>
      <span
        className="text-[10px] font-bold tracking-wider uppercase flex-shrink-0"
        style={{ color: pillColor }}
      >
        {on ? "ON" : "OFF"}
      </span>
      {!readonly && (
        <button
          type="button"
          onClick={() => !loading && onToggle(!on)}
          disabled={loading}
          className="relative w-10 h-5 rounded-full transition-colors cursor-pointer disabled:opacity-50 flex-shrink-0"
          style={{
            backgroundColor: on
              ? danger
                ? "#ef4444"
                : "#ff7a29"
              : "#e5e7eb",
          }}
        >
          <span
            className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform"
            style={{ left: on ? "22px" : "2px" }}
          />
        </button>
      )}
    </div>
  );
}

export default function DeveloperControlRoom() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("system");

  const DEF = {
    admin_portal_enabled: true,
    admin_login_enabled: true,
    admin_job_posting_enabled: true,
    admin_event_posting_enabled: true,
    admin_story_posting_enabled: true,
    admin_announcements_enabled: true,
    admin_donations_enabled: true,
    user_portal_enabled: true,
    user_login_enabled: true,
    user_registration_enabled: true,
    user_posting_enabled: true,
    user_comments_enabled: true,
    user_profile_updates_enabled: true,
    smtp_enabled: true,
    server_lockdown: false,
  };
  const [controls, setControls] = useState(DEF);
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [logsLoading, setLogsLoading] = useState(true);
  const [ctrlLoading, setCtrlLoading] = useState({});
  const [logFilter, setLogFilter] = useState("all");
  const [logSearch, setLogSearch] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [clearing, setClearing] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/developer/control-room/status`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      setControls((p) => ({ ...p, ...res.data.controls }));
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const type = logFilter !== "all" ? logFilter : undefined;
      const res = await axios.get(`${API}/developer/control-room/logs`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
        params: { limit: 300, type },
      });
      setLogs(res.data.logs || []);
      setTotal(res.data.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLogsLoading(false);
    }
  }, [logFilter]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    const h = ({ key, value }) => setControls((p) => ({ ...p, [key]: value }));
    socket.on("systemControlChanged", h);
    return () => socket.off("systemControlChanged", h);
  }, []);

  const applyToggle = async (key, value) => {
    setCtrlLoading((p) => ({ ...p, [key]: true }));
    try {
      await axios.post(
        `${API}/developer/control-room/update`,
        { key, value },
        { headers: { Authorization: `Bearer ${TOKEN()}` } }
      );
      setControls((p) => ({ ...p, [key]: value }));
      setTimeout(fetchLogs, 500);
    } catch {
      alert("Failed to update. Please try again.");
    } finally {
      setCtrlLoading((p) => ({ ...p, [key]: false }));
    }
  };

  const handleToggle = (key, label, value) => {
    const dangerous =
      !value ||
      key === "server_lockdown" ||
      key === "admin_portal_enabled" ||
      key === "user_portal_enabled";
    if (dangerous) setConfirmAction({ key, value, label });
    else applyToggle(key, value);
  };

  const handleClearLogs = async () => {
    if (!window.confirm("Permanently delete all server logs? This cannot be undone."))
      return;
    setClearing(true);
    try {
      await axios.delete(`${API}/developer/control-room/logs`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      setLogs([]);
      setTotal(0);
    } catch {
      alert("Failed to clear logs.");
    } finally {
      setClearing(false);
    }
  };

  const filteredLogs = logs.filter((l) => {
    if (!logSearch) return true;
    const q = logSearch.toLowerCase();
    return [l.actor_name, l.actor_email, l.action, l.ip_address].some((v) =>
      (v || "").toLowerCase().includes(q)
    );
  });

  const adminOn = [
    controls.admin_portal_enabled,
    controls.admin_login_enabled,
    controls.admin_job_posting_enabled,
    controls.admin_event_posting_enabled,
    controls.admin_story_posting_enabled,
    controls.admin_announcements_enabled,
    controls.admin_donations_enabled,
  ].filter(Boolean).length;

  const userOn = [
    controls.user_portal_enabled,
    controls.user_login_enabled,
    controls.user_registration_enabled,
    controls.user_posting_enabled,
    controls.user_comments_enabled,
    controls.user_profile_updates_enabled,
  ].filter(Boolean).length;

  return (
    <PageTransition locationKey={location.pathname}>
      <div className="cr-page max-w-[1440px] mx-auto">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-extrabold text-[#111827] tracking-tight">
              Control Room
            </h1>
            <p className="text-[12.5px] text-gray-500 mt-0.5">
              Real-time portal feature switches, emergency lockdown, and server access logs
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {activeTab !== "system" && (
              <button
                type="button"
                onClick={() => setActiveTab("system")}
                className="cr-btn cr-btn-secondary"
              >
                <ArrowLeft size={14} />
                <span>Back to System Controls</span>
              </button>
            )}
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                controls.server_lockdown
                  ? "bg-red-50 text-red-600 border-red-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  controls.server_lockdown ? "bg-red-500" : "bg-emerald-500"
                }`}
              />
              {controls.server_lockdown ? "LOCKDOWN ACTIVE" : "OPERATIONAL"}
            </span>
            <button
              type="button"
              onClick={() => {
                fetchStatus();
                fetchLogs();
              }}
              className="cr-btn cr-btn-secondary"
            >
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* System Controls Tab */}
        {activeTab === "system" && (
          <div className="space-y-5">
            {/* Status Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {[
                { label: "Server Online", on: !controls.server_lockdown },
                { label: "Admin Portal", on: controls.admin_portal_enabled },
                { label: "Admin Login", on: controls.admin_login_enabled },
                { label: "User Portal", on: controls.user_portal_enabled },
                { label: "User Login", on: controls.user_login_enabled },
                { label: "Email Service", on: controls.smtp_enabled },
                { label: "Emergency Lock", on: controls.server_lockdown, inv: true },
              ].map((item) => {
                const healthy = item.inv ? !item.on : item.on;
                return (
                  <div
                    key={item.label}
                    className="bg-white border border-[#eef0f6] rounded-2xl px-3.5 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-2.5"
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                        healthy ? "bg-emerald-500" : "bg-red-500"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] text-gray-400 font-medium truncate">
                        {item.label}
                      </div>
                      <div
                        className={`text-xs font-bold ${
                          healthy ? "text-emerald-600" : "text-red-600"
                        }`}
                      >
                        {item.inv
                          ? item.on
                            ? "ACTIVE"
                            : "CLEAR"
                          : item.on
                          ? "ONLINE"
                          : "OFFLINE"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 3 Control Panels */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
              {/* Global System */}
              <PanelCard title="Global System" badge="MASTER" badgeTone="red">
                <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <ControlSwitch
                      label="Server Online"
                      sublabel="System reachability"
                      on={!controls.server_lockdown}
                      onToggle={() => {}}
                      readonly
                    />
                    <ControlSwitch
                      label="Email Service"
                      sublabel="Sends emails & OTPs"
                      on={controls.smtp_enabled}
                      onToggle={(v) => handleToggle("smtp_enabled", "Email Service", v)}
                      loading={ctrlLoading.smtp_enabled}
                      danger={!controls.smtp_enabled}
                    />
                    <ControlSwitch
                      label="Emergency Lockdown"
                      sublabel="Blocks all logins"
                      on={controls.server_lockdown}
                      onToggle={(v) =>
                        handleToggle("server_lockdown", "Emergency Lockdown", v)
                      }
                      loading={ctrlLoading.server_lockdown}
                      danger
                    />
                  </div>

                  <div className="pt-3 border-t border-[#f1f3f8]">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                      Quick Modules
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: "users", label: "Manage Users" },
                        { id: "admins", label: "Manage Admins" },
                        { id: "notices", label: "Admin Notices" },
                        { id: "userNotices", label: "User Notices" },
                        { id: "donations", label: "Donations" },
                        { id: "postControl", label: "Post Control" },
                      ].map((btn) => (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() => setActiveTab(btn.id)}
                          className="px-3 py-2 rounded-xl border border-[#eceef4] bg-[#fafbfe] hover:bg-[#fff4ec] hover:border-[#ff8a2b]/40 text-xs font-semibold text-gray-700 hover:text-[#ff6b26] transition-colors cursor-pointer text-left"
                        >
                          {btn.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setActiveTab("batches")}
                        className="col-span-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer transition-opacity hover:opacity-95"
                        style={{
                          background: "linear-gradient(135deg, #FF993A 0%, #FF6B26 100%)",
                        }}
                      >
                        Alumni Batches & Messaging
                      </button>
                    </div>
                  </div>
                </div>
              </PanelCard>

              {/* Admin Portal Controls */}
              <PanelCard
                title="Admin Portal Controls"
                badge={`${adminOn}/7 Online`}
                badgeTone="amber"
              >
                <div className="p-4 space-y-2">
                  <ControlSwitch
                    label="Admin Access"
                    sublabel="Master toggle for admin services"
                    on={controls.admin_portal_enabled}
                    onToggle={(v) =>
                      handleToggle("admin_portal_enabled", "Admin Access", v)
                    }
                    loading={ctrlLoading.admin_portal_enabled}
                    danger={!controls.admin_portal_enabled}
                  />
                  <div className="border-t border-[#f1f3f8] my-2" />
                  <ControlSwitch
                    label="Admin Login"
                    sublabel="Admins can sign in"
                    on={controls.admin_login_enabled}
                    onToggle={(v) =>
                      handleToggle("admin_login_enabled", "Admin Login", v)
                    }
                    loading={ctrlLoading.admin_login_enabled}
                    danger={!controls.admin_login_enabled}
                  />
                  <ControlSwitch
                    label="Job Postings"
                    sublabel="Admins can post jobs"
                    on={controls.admin_job_posting_enabled}
                    onToggle={(v) =>
                      handleToggle("admin_job_posting_enabled", "Job Postings", v)
                    }
                    loading={ctrlLoading.admin_job_posting_enabled}
                    danger={!controls.admin_job_posting_enabled}
                  />
                  <ControlSwitch
                    label="Event Publishing"
                    sublabel="Admins can post events"
                    on={controls.admin_event_posting_enabled}
                    onToggle={(v) =>
                      handleToggle("admin_event_posting_enabled", "Event Publishing", v)
                    }
                    loading={ctrlLoading.admin_event_posting_enabled}
                    danger={!controls.admin_event_posting_enabled}
                  />
                  <ControlSwitch
                    label="Success Stories"
                    sublabel="Admins can publish stories"
                    on={controls.admin_story_posting_enabled}
                    onToggle={(v) =>
                      handleToggle("admin_story_posting_enabled", "Success Stories", v)
                    }
                    loading={ctrlLoading.admin_story_posting_enabled}
                    danger={!controls.admin_story_posting_enabled}
                  />
                  <ControlSwitch
                    label="Announcements"
                    sublabel="Admins can send notices"
                    on={controls.admin_announcements_enabled}
                    onToggle={(v) =>
                      handleToggle("admin_announcements_enabled", "Announcements", v)
                    }
                    loading={ctrlLoading.admin_announcements_enabled}
                    danger={!controls.admin_announcements_enabled}
                  />
                  <ControlSwitch
                    label="Donations"
                    sublabel="Donation portal for users"
                    on={controls.admin_donations_enabled}
                    onToggle={(v) =>
                      handleToggle("admin_donations_enabled", "Donations", v)
                    }
                    loading={ctrlLoading.admin_donations_enabled}
                    danger={!controls.admin_donations_enabled}
                  />
                </div>
              </PanelCard>

              {/* User Portal Controls */}
              <PanelCard
                title="User Portal Controls"
                badge={`${userOn}/6 Online`}
                badgeTone="green"
              >
                <div className="p-4 space-y-2">
                  <ControlSwitch
                    label="User Access"
                    sublabel="Master toggle for user services"
                    on={controls.user_portal_enabled}
                    onToggle={(v) =>
                      handleToggle("user_portal_enabled", "User Access", v)
                    }
                    loading={ctrlLoading.user_portal_enabled}
                    danger={!controls.user_portal_enabled}
                  />
                  <div className="border-t border-[#f1f3f8] my-2" />
                  <ControlSwitch
                    label="User Login"
                    sublabel="Users can sign in"
                    on={controls.user_login_enabled}
                    onToggle={(v) =>
                      handleToggle("user_login_enabled", "User Login", v)
                    }
                    loading={ctrlLoading.user_login_enabled}
                    danger={!controls.user_login_enabled}
                  />
                  <ControlSwitch
                    label="New Registrations"
                    sublabel="New users can sign up"
                    on={controls.user_registration_enabled}
                    onToggle={(v) =>
                      handleToggle(
                        "user_registration_enabled",
                        "New Registrations",
                        v
                      )
                    }
                    loading={ctrlLoading.user_registration_enabled}
                    danger={!controls.user_registration_enabled}
                  />
                  <ControlSwitch
                    label="Feed & Posts"
                    sublabel="Users can create posts"
                    on={controls.user_posting_enabled}
                    onToggle={(v) =>
                      handleToggle("user_posting_enabled", "Feed & Posts", v)
                    }
                    loading={ctrlLoading.user_posting_enabled}
                    danger={!controls.user_posting_enabled}
                  />
                  <ControlSwitch
                    label="Comments & Replies"
                    sublabel="Users can comment & reply"
                    on={controls.user_comments_enabled}
                    onToggle={(v) =>
                      handleToggle("user_comments_enabled", "Comments & Replies", v)
                    }
                    loading={ctrlLoading.user_comments_enabled}
                    danger={!controls.user_comments_enabled}
                  />
                  <ControlSwitch
                    label="Profile Editing"
                    sublabel="Users can update profile"
                    on={controls.user_profile_updates_enabled}
                    onToggle={(v) =>
                      handleToggle(
                        "user_profile_updates_enabled",
                        "Profile Editing",
                        v
                      )
                    }
                    loading={ctrlLoading.user_profile_updates_enabled}
                    danger={!controls.user_profile_updates_enabled}
                  />
                </div>
              </PanelCard>
            </div>

            {/* Server Access Log */}
            <PanelCard
              title="Server Access Log"
              badge={`${filteredLogs.length} / ${total} entries`}
              badgeTone="orange"
            >
              <div className="px-5 py-3 border-b border-[#f1f3f8] flex flex-wrap items-center gap-2.5 bg-[#fafbfe]">
                <div className="flex items-center gap-1 bg-white border border-[#eceef4] p-1 rounded-xl">
                  {[
                    ["all", "All"],
                    ["user", "Users"],
                    ["admin", "Admins"],
                    ["superadmin", "Super Admin"],
                  ].map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setLogFilter(val);
                        setLogSearch("");
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        logFilter === val
                          ? "bg-[#ff8528] text-white"
                          : "text-gray-500 hover:text-gray-900"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1 min-w-[200px]">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Search by name, email, action or IP..."
                    className="cr-input pl-9 py-1.5 text-xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleClearLogs}
                  disabled={clearing || logs.length === 0}
                  className="cr-btn cr-btn-danger py-1.5 px-3 text-xs"
                >
                  <Trash2 size={13} />
                  <span>{clearing ? "Clearing..." : "Clear Logs"}</span>
                </button>
              </div>

              <div className="max-h-[420px] overflow-auto">
                {logsLoading ? (
                  <div className="p-10 text-center text-sm text-gray-400">
                    Loading server logs...
                  </div>
                ) : filteredLogs.length === 0 ? (
                  <div className="p-10 text-center text-sm text-gray-400">
                    No log entries found.
                  </div>
                ) : (
                  <table className="cr-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Role</th>
                        <th>Actor</th>
                        <th>Action</th>
                        <th>IP Address</th>
                        <th>Age</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLogs.map((log, i) => {
                        const key = (log.action || "").split(":")[0].trim();
                        const badgeCls =
                          ACTOR_BADGE[log.actor_type] ||
                          "bg-gray-100 text-gray-600 border-gray-200";
                        const actColor = ACTION_COLOR[key] || "text-gray-800";
                        return (
                          <tr key={log.log_id || i}>
                            <td className="text-xs text-gray-500 whitespace-nowrap mono">
                              {fmtTime(log.created_at)}
                            </td>
                            <td>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${badgeCls}`}
                              >
                                {log.actor_type || "unknown"}
                              </span>
                            </td>
                            <td>
                              <div className="text-xs font-semibold text-gray-900">
                                {log.actor_name || "Unknown"}
                              </div>
                              {log.actor_email && (
                                <div className="text-[11px] text-gray-400">
                                  {log.actor_email}
                                </div>
                              )}
                            </td>
                            <td className={`text-xs font-bold ${actColor}`}>
                              {key.replace(/_/g, " ")}
                            </td>
                            <td className="text-xs text-gray-500 mono">
                              {log.ip_address || "—"}
                            </td>
                            <td className="text-xs text-gray-400 whitespace-nowrap">
                              {timeAgo(log.created_at)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </PanelCard>
          </div>
        )}

        {activeTab === "users" && <DeveloperManageUsers />}
        {activeTab === "admins" && <DeveloperManageAdmins />}
        {activeTab === "notices" && <DeveloperAdminAnnouncements />}
        {activeTab === "userNotices" && <DeveloperAnnouncements />}
        {activeTab === "donations" && <DeveloperDonations />}
        {activeTab === "postControl" && <DeveloperPostControl />}
        {activeTab === "batches" && <DeveloperBatchMessaging />}
      </div>

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="cr-modal-overlay" onClick={() => setConfirmAction(null)}>
          <div className="cr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cr-modal-header bg-red-50/70">
              <div className="flex items-center gap-2.5 text-red-700 font-bold text-sm">
                <ShieldAlert size={18} />
                <span>Confirm System Change</span>
              </div>
            </div>
            <div className="cr-modal-body space-y-3">
              <div className="bg-[#f9fafc] border border-[#eceef4] rounded-xl p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Action</span>
                  <span
                    className={`font-bold ${
                      confirmAction.value ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {confirmAction.value ? "Enable" : "Disable"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Target</span>
                  <span className="font-bold text-gray-900">{confirmAction.label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Audit Log</span>
                  <span className="font-semibold text-[#ff6b26]">
                    Recorded automatically
                  </span>
                </div>
              </div>
              {!confirmAction.value && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 leading-relaxed">
                  Live users will be affected immediately. Existing sessions remain active — new requests and logins will follow the updated setting.
                </div>
              )}
            </div>
            <div className="cr-modal-footer">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="cr-btn cr-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  applyToggle(confirmAction.key, confirmAction.value);
                  setConfirmAction(null);
                }}
                className="cr-btn bg-red-600 hover:bg-red-700 text-white"
              >
                Yes, {confirmAction.value ? "Enable" : "Disable"} It
              </button>
            </div>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
