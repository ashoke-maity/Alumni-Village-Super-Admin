import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { PageTransition } from "../../components/layout";
import axios from "../../apis/axios";
import socket from "../../socket/socket";
import {
  Users,
  ShieldCheck,
  Briefcase,
  Plus,
  RefreshCw,
  Megaphone,
  ClipboardList,
  MessageSquare,
  GraduationCap,
  CalendarDays,
  Sparkles,
  ExternalLink,
  X,
} from "lucide-react";

const API = import.meta.env.VITE_DEVELOPER_API_URL;
const TOKEN = () => localStorage.getItem("developerAuthToken");

function buildActivitySeries(records, rangeKey) {
  const now = new Date();
  let buckets = [];

  if (rangeKey === "7D" || rangeKey === "1M") {
    const days = rangeKey === "7D" ? 7 : 30;
    const map = new Map();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
      const entry = { key, label, count: 0 };
      map.set(key, entry);
      buckets.push(entry);
    }
    const cutoff = new Date(now);
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - (days - 1));

    for (const dt of records) {
      if (dt < cutoff) continue;
      const d = new Date(dt);
      d.setHours(0, 0, 0, 0);
      const key = d.toISOString().slice(0, 10);
      if (map.has(key)) map.get(key).count += 1;
    }
    return buckets;
  }

  const monthsCount = rangeKey === "3M" ? 3 : rangeKey === "6M" ? 6 : 12;
  const map = new Map();
  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
    const entry = { key, label, count: 0 };
    map.set(key, entry);
    buckets.push(entry);
  }

  if (rangeKey === "ALL" && records.length > 0) {
    const allMap = new Map();
    const sorted = [...records].sort((a, b) => a - b);
    for (const dt of sorted) {
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
      const label = dt.toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
      if (!allMap.has(key)) allMap.set(key, { key, label, count: 0 });
      allMap.get(key).count += 1;
    }
    return Array.from(allMap.values());
  }

  for (const dt of records) {
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    if (map.has(key)) map.get(key).count += 1;
  }
  return buckets;
}

export default function DeveloperDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE || "";
  const basePath = `${developerRoute}/developer/dashboard`;

  const [isLive, setIsLive] = useState(socket.connected);
  const [refreshing, setRefreshing] = useState(false);

  const [controls, setControls] = useState({
    admin_portal_enabled: true,
    admin_login_enabled: true,
    user_portal_enabled: true,
    user_login_enabled: true,
    smtp_enabled: true,
    server_lockdown: false,
    admin_donations_enabled: true,
  });

  const [usersList, setUsersList] = useState([]);
  const [devTeam, setDevTeam] = useState([]);
  const [adminTeam, setAdminTeam] = useState([]);
  const [userNotices, setUserNotices] = useState([]);
  const [adminNotices, setAdminNotices] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [events, setEvents] = useState([]);
  const [stories, setStories] = useState([]);
  const [userFeedPosts, setUserFeedPosts] = useState([]);
  const [inviteStats, setInviteStats] = useState({
    userSent: 0,
    userAcc: 0,
    adminSent: 0,
    adminAcc: 0,
  });
  const [activeUserStats, setActiveUserStats] = useState({ active: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);

  const [chartRange, setChartRange] = useState("1M");
  const [hoverIdx, setHoverIdx] = useState(null);
  const [bottomTab, setBottomTab] = useState("userNotices");
  const [selectedCardIdx, setSelectedCardIdx] = useState(0);

  // Notice composer modal (real announcement creation endpoint)
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [noticeTarget, setNoticeTarget] = useState("user");
  const [noticeForm, setNoticeForm] = useState({ title: "", content: "", link: "" });
  const [noticeSubmitting, setNoticeSubmitting] = useState(false);

  const fetchControls = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/developer/control-room/status`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      if (res.data?.controls) {
        setControls((p) => ({ ...p, ...res.data.controls }));
      }
    } catch {
      /* keep current controls */
    }
  }, []);

  const fetchAllDashboardData = useCallback(async () => {
    setRefreshing(true);
    try {
      const headers = { Authorization: `Bearer ${TOKEN()}` };
      const [
        usersRes,
        devsRes,
        adminsRes,
        annRes,
        jobsRes,
        eventsRes,
        storiesRes,
        uInvRes,
        aInvRes,
        postsRes,
      ] = await Promise.all([
        axios.get(`${API}/developer/users`, { headers }).catch(() => ({ data: {} })),
        axios.get(`${API}/developer/all`, { headers }).catch(() => ({ data: {} })),
        axios.get(`${API}/developer/admin/all-admins`, { headers }).catch(() => ({ data: {} })),
        axios.get(`${API}/developer/get-announcements`, { headers }).catch(() => ({ data: {} })),
        axios.get(`${API}/developer/jobs`, { headers }).catch(() => ({ data: {} })),
        axios.get(`${API}/developer/events`, { headers }).catch(() => ({ data: {} })),
        axios.get(`${API}/developer/stories`, { headers }).catch(() => ({ data: {} })),
        axios.get(`${API}/developer/user-invitations`, { headers }).catch(() => ({ data: {} })),
        axios.get(`${API}/developer/admin/invitations`, { headers }).catch(() => ({ data: {} })),
        axios.get(`${API}/developer/view/user-posts`, { headers }).catch(() => ({ data: {} })),
      ]);

      const uList = usersRes.data?.status === 1 ? usersRes.data.users || [] : [];
      setUsersList(uList);
      const onlineCount = uList.filter((u) => u.isOnline).length;
      setActiveUserStats({ active: onlineCount, inactive: uList.length - onlineCount });

      setDevTeam(devsRes.data?.developers || []);
      setAdminTeam(adminsRes.data?.admins || []);

      const allAnns = annRes.data?.announcements || [];
      setUserNotices(allAnns.filter((a) => a.target === "user"));
      setAdminNotices(allAnns.filter((a) => a.target === "admin"));

      setJobs(jobsRes.data?.jobs || []);
      setEvents(
        eventsRes.data?.events ||
          (Array.isArray(eventsRes.data?.data) ? eventsRes.data.data : [])
      );
      setStories(
        storiesRes.data?.stories ||
          (Array.isArray(storiesRes.data?.data) ? storiesRes.data.data : [])
      );

      const ui = uInvRes.data?.data || [];
      const ai = aInvRes.data?.data || aInvRes.data?.invitations || [];
      setInviteStats({
        userSent: ui.length,
        userAcc: ui.filter((i) => i.status === "accepted").length,
        adminSent: ai.length,
        adminAcc: ai.filter((i) => i.status === "accepted").length,
      });

      const postsData = postsRes.data?.data || [];
      const flattenedPosts = [];
      postsData.forEach((uObj) => {
        if (Array.isArray(uObj.posts)) {
          uObj.posts.forEach((p) =>
            flattenedPosts.push({ ...p, userDetails: uObj.user })
          );
        }
      });
      flattenedPosts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setUserFeedPosts(flattenedPosts);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchControls();
    fetchAllDashboardData();
  }, [fetchControls, fetchAllDashboardData]);

  useEffect(() => {
    const onConnect = () => setIsLive(true);
    const onDisconnect = () => setIsLive(false);
    const onControl = ({ key, value }) =>
      setControls((p) => ({ ...p, [key]: value }));

    const onNewAnn = (a) => {
      if (a.target === "user") {
        setUserNotices((p) => (p.some((x) => x._id === a._id) ? p : [a, ...p]));
      } else if (a.target === "admin") {
        setAdminNotices((p) => (p.some((x) => x._id === a._id) ? p : [a, ...p]));
      }
    };
    const onEditAnn = (a) => {
      if (a.target === "user") {
        setUserNotices((p) => p.map((x) => (x._id === a._id ? a : x)));
      } else if (a.target === "admin") {
        setAdminNotices((p) => p.map((x) => (x._id === a._id ? a : x)));
      }
    };
    const onDelAnn = (id) => {
      setUserNotices((p) => p.filter((x) => x._id !== id));
      setAdminNotices((p) => p.filter((x) => x._id !== id));
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("systemControlChanged", onControl);
    socket.on("newAnnouncement", onNewAnn);
    socket.on("announcementEdited", onEditAnn);
    socket.on("announcementDeleted", onDelAnn);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("systemControlChanged", onControl);
      socket.off("newAnnouncement", onNewAnn);
      socket.off("announcementEdited", onEditAnn);
      socket.off("announcementDeleted", onDelAnn);
    };
  }, []);

  const alumniCount = useMemo(
    () =>
      usersList.filter(
        (u) => String(u.collegeStatus || "").trim().toLowerCase() === "alumni"
      ).length,
    [usersList]
  );
  const studentCount = Math.max(0, usersList.length - alumniCount);
  const totalAccounts = usersList.length + adminTeam.length + devTeam.length;

  const alumniPct = totalAccounts > 0 ? (alumniCount / totalAccounts) * 100 : 0;
  const studentPct = totalAccounts > 0 ? (studentCount / totalAccounts) * 100 : 0;
  const adminPct = totalAccounts > 0 ? (adminTeam.length / totalAccounts) * 100 : 0;
  const devPct = totalAccounts > 0 ? (devTeam.length / totalAccounts) * 100 : 0;

  // Real timestamps aggregated from backend platform entities for the chart
  const activityDates = useMemo(() => {
    const dates = [];
    const pushDate = (val) => {
      if (!val) return;
      const d = new Date(val);
      if (!Number.isNaN(d.getTime())) dates.push(d);
    };
    usersList.forEach((u) => pushDate(u.createdAt));
    userFeedPosts.forEach((p) => pushDate(p.createdAt));
    jobs.forEach((j) => pushDate(j.createdAt));
    events.forEach((e) => pushDate(e.createdAt || e.EventDate || e.date));
    stories.forEach((s) => pushDate(s.createdAt));
    userNotices.forEach((n) => pushDate(n.createdAt || n.created_at));
    adminNotices.forEach((n) => pushDate(n.createdAt || n.created_at));
    return dates;
  }, [usersList, userFeedPosts, jobs, events, stories, userNotices, adminNotices]);

  const series = useMemo(
    () => buildActivitySeries(activityDates, chartRange),
    [activityDates, chartRange]
  );

  const seriesTotal = useMemo(
    () => series.reduce((sum, pt) => sum + pt.count, 0),
    [series]
  );

  // Build SVG path points for smooth-looking polyline + area fill
  const chartGeometry = useMemo(() => {
    const width = 920;
    const height = 210;
    const padTop = 26;
    const padBottom = 18;
    const maxVal = Math.max(...series.map((s) => s.count), 1);

    if (series.length === 0) {
      return { width, height, points: [], linePath: "", areaPath: "" };
    }

    const stepX = series.length > 1 ? width / (series.length - 1) : width / 2;
    const points = series.map((item, i) => {
      const x = series.length > 1 ? i * stepX : width / 2;
      const ratio = item.count / maxVal;
      const y = height - padBottom - ratio * (height - padTop - padBottom);
      return { ...item, x, y };
    });

    const linePath = points
      .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(" ");
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - padBottom} L ${points[0].x.toFixed(1)} ${height - padBottom} Z`
        : "";

    return { width, height, points, linePath, areaPath };
  }, [series]);

  const activeHoverPoint =
    hoverIdx !== null && chartGeometry.points[hoverIdx]
      ? chartGeometry.points[hoverIdx]
      : chartGeometry.points.length > 0
      ? chartGeometry.points[chartGeometry.points.length - 1]
      : null;

  const getPosterDetails = (item) => {
    if (item.developerId) {
      const dev = devTeam.find((d) => String(d._id) === String(item.developerId));
      return {
        name: dev ? `${dev.FirstName || ""} ${dev.LastName || ""}`.trim() : "Super Admin",
        role: "Super Admin",
      };
    }
    if (item.adminId || item.admin_id) {
      const admId = item.adminId || item.admin_id;
      const adm = adminTeam.find((a) => String(a._id) === String(admId));
      return {
        name: adm ? `${adm.FirstName || ""} ${adm.LastName || ""}`.trim() : "Admin",
        role: "Admin",
      };
    }
    return null;
  };

  const handleNoticeSubmit = async (e) => {
    e.preventDefault();
    if (!noticeForm.title.trim() || !noticeForm.content.trim()) return;
    setNoticeSubmitting(true);
    try {
      await axios.post(
        `${API}/developer/create-announcement`,
        {
          title: noticeForm.title.trim(),
          content: noticeForm.content.trim(),
          link: noticeForm.link.trim(),
          target: noticeTarget,
        },
        { headers: { Authorization: `Bearer ${TOKEN()}` } }
      );
      setNoticeForm({ title: "", content: "", link: "" });
      setShowNoticeModal(false);
      fetchAllDashboardData();
    } catch {
      alert("Failed to publish notice.");
    } finally {
      setNoticeSubmitting(false);
    }
  };

  const bottomItems = useMemo(() => {
    if (bottomTab === "userNotices") return userNotices;
    if (bottomTab === "adminNotices") return adminNotices;
    if (bottomTab === "staff") {
      return [
        ...devTeam.map((d) => ({ ...d, _staffRole: "Super Admin" })),
        ...adminTeam.map((a) => ({ ...a, _staffRole: "Admin" })),
      ];
    }
    return userFeedPosts;
  }, [bottomTab, userNotices, adminNotices, devTeam, adminTeam, userFeedPosts]);

  return (
    <PageTransition locationKey={location.pathname}>
      <div className="cr-page max-w-[1440px] mx-auto">
        {/* Page Heading */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-extrabold text-[#111827] tracking-tight">
              Dashboard
            </h1>
            <p className="text-[12.5px] text-gray-500 mt-0.5">
              Live overview of users, admins, batch messaging, and portal publications
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                controls.server_lockdown
                  ? "bg-red-50 text-red-600 border-red-200"
                  : isLive
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  controls.server_lockdown
                    ? "bg-red-500"
                    : isLive
                    ? "bg-emerald-500"
                    : "bg-amber-500"
                }`}
              />
              {controls.server_lockdown
                ? "Server Lockdown"
                : isLive
                ? "Realtime Connected"
                : "Connecting"}
            </span>

            <button
              type="button"
              onClick={() => {
                fetchControls();
                fetchAllDashboardData();
              }}
              disabled={refreshing}
              className="cr-btn cr-btn-secondary"
            >
              <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* ── BAND 1: Balance / Overview + Quick Slot + Entity Cards ── */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          {/* Primary Overview Card (Balance equivalent) */}
          <div className="xl:col-span-5 bg-white border border-[#eef0f6] rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-gray-500">
                  <span className="w-7 h-7 rounded-lg bg-[#fff4ec] text-[#ff6b26] flex items-center justify-center">
                    <Users size={15} />
                  </span>
                  <span>Directory Overview</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`${basePath}/users`)}
                  className="text-xs font-semibold text-gray-400 hover:text-[#ff6b26] transition-colors cursor-pointer"
                >
                  View all →
                </button>
              </div>

              <div className="text-[32px] font-extrabold text-[#111827] tracking-tight tabular-nums leading-none mb-5">
                {loading ? "—" : totalAccounts.toLocaleString()}
                <span className="text-sm font-semibold text-gray-400 ml-2">accounts</span>
              </div>

              {/* Multi-segment distribution bar */}
              <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden flex gap-0.5 mb-3.5">
                {totalAccounts === 0 ? (
                  <div className="w-full bg-gray-200 rounded-full" />
                ) : (
                  <>
                    {alumniPct > 0 && (
                      <div
                        style={{ width: `${alumniPct}%` }}
                        className="bg-[#f59e0b] h-full rounded-full"
                        title={`Alumni: ${alumniCount}`}
                      />
                    )}
                    {studentPct > 0 && (
                      <div
                        style={{ width: `${studentPct}%` }}
                        className="bg-[#4f46e5] h-full rounded-full"
                        title={`Students: ${studentCount}`}
                      />
                    )}
                    {adminPct > 0 && (
                      <div
                        style={{ width: `${adminPct}%` }}
                        className="bg-[#10b981] h-full rounded-full"
                        title={`Admins: ${adminTeam.length}`}
                      />
                    )}
                    {devPct > 0 && (
                      <div
                        style={{ width: `${devPct}%` }}
                        className="bg-[#f45d48] h-full rounded-full"
                        title={`Super Admins: ${devTeam.length}`}
                      />
                    )}
                  </>
                )}
              </div>

              {/* Legend */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-gray-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b] flex-shrink-0" />
                  <span className="font-semibold text-gray-800">{alumniCount}</span>
                  <span className="text-gray-400 truncate">Alumni</span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#4f46e5] flex-shrink-0" />
                  <span className="font-semibold text-gray-800">{studentCount}</span>
                  <span className="text-gray-400 truncate">Students</span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10b981] flex-shrink-0" />
                  <span className="font-semibold text-gray-800">{adminTeam.length}</span>
                  <span className="text-gray-400 truncate">Admins</span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f45d48] flex-shrink-0" />
                  <span className="font-semibold text-gray-800">{devTeam.length}</span>
                  <span className="text-gray-400 truncate">Super</span>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-5 border-t border-[#f1f3f8] flex items-center justify-between text-xs">
              <div>
                <span className="text-gray-400 block">Online Users</span>
                <span className="text-sm font-bold text-emerald-600 tabular-nums">
                  {activeUserStats.active} active
                </span>
                <span className="text-gray-400 ml-1.5">/ {activeUserStats.inactive} offline</span>
              </div>
              <div className="text-right">
                <span className="text-gray-400 block">User Invites</span>
                <span className="text-sm font-bold text-emerald-600 tabular-nums">
                  {inviteStats.userAcc} / {inviteStats.userSent} accepted
                </span>
              </div>
            </div>
          </div>

          {/* Slim Dashed Action Slot (+ ADD equivalent) */}
          <button
            type="button"
            onClick={() => navigate(`${basePath}/batches`)}
            className="xl:col-span-1 min-h-[92px] rounded-2xl border-2 border-dashed border-[#dce1eb] bg-white/60 hover:bg-white hover:border-[#ff8a2b] text-gray-400 hover:text-[#ff6b26] flex xl:flex-col items-center justify-center gap-1.5 p-3 transition-all cursor-pointer group"
            title="Open Alumni Batches & Messaging"
          >
            <span className="w-8 h-8 rounded-full bg-[#f4f5f9] group-hover:bg-[#fff4ec] flex items-center justify-center transition-colors">
              <GraduationCap size={16} />
            </span>
            <span className="text-[11px] font-bold tracking-wide uppercase">Batches</span>
          </button>

          {/* Entity Card 1: Administration & Team (Bitcoin-style card) */}
          <div className="xl:col-span-3 bg-white border border-[#eef0f6] rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                    <ShieldCheck size={15} />
                  </span>
                  <span className="text-[14px] font-bold text-gray-900">Admins & Team</span>
                </div>
                <span className="text-[11px] font-semibold text-gray-400">STAFF</span>
              </div>

              <div className="flex items-baseline justify-between gap-2 mb-1">
                <div className="text-[26px] font-extrabold text-gray-900 tabular-nums leading-none">
                  {loading ? "—" : adminTeam.length}{" "}
                  <span className="text-xs font-semibold text-gray-500">Admins</span>
                </div>
                <span className="text-xs text-gray-400 tabular-nums">
                  {devTeam.length} Super Admins
                </span>
              </div>

              <div className="flex items-center justify-between mt-3 mb-4 text-xs">
                <div>
                  <span className="text-gray-400 block">Admin Invites</span>
                  <span className="font-bold text-emerald-600 tabular-nums">
                    {inviteStats.adminAcc} accepted
                  </span>
                </div>
                <span className="font-semibold text-gray-500 tabular-nums">
                  {inviteStats.adminSent} sent
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => navigate(`${basePath}/admins`)}
                className="py-2 px-2 rounded-xl text-xs font-semibold text-white cursor-pointer transition-opacity hover:opacity-95"
                style={{ background: "linear-gradient(135deg, #FFA23A 0%, #FF7A29 100%)" }}
              >
                Admins
              </button>
              <button
                type="button"
                onClick={() => navigate(`${basePath}/developers`)}
                className="py-2 px-2 rounded-xl text-xs font-semibold text-white bg-[#f59e0b] hover:bg-[#d97706] cursor-pointer transition-colors"
              >
                Team
              </button>
              <button
                type="button"
                onClick={() => navigate(`${basePath}/control-room`)}
                className="py-2 px-2 rounded-xl text-xs font-semibold text-white bg-[#f45d48] hover:bg-[#dc4834] cursor-pointer transition-colors"
              >
                Controls
              </button>
            </div>
          </div>

          {/* Entity Card 2: Portal Content (Ethereum-style card) */}
          <div className="xl:col-span-3 bg-white border border-[#eef0f6] rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center">
                    <Briefcase size={14} />
                  </span>
                  <span className="text-[14px] font-bold text-gray-900">Portal Content</span>
                </div>
                <span className="text-[11px] font-semibold text-gray-400">LIVE</span>
              </div>

              <div className="flex items-baseline justify-between gap-2 mb-1">
                <div className="text-[26px] font-extrabold text-gray-900 tabular-nums leading-none">
                  {loading ? "—" : jobs.length + events.length + stories.length}{" "}
                  <span className="text-xs font-semibold text-gray-500">Items</span>
                </div>
                <span className="text-xs text-gray-400 tabular-nums">
                  {userFeedPosts.length} Feed Posts
                </span>
              </div>

              <div className="flex items-center justify-between mt-3 mb-4 text-xs">
                <div>
                  <span className="text-gray-400 block">Breakdown</span>
                  <span className="font-bold text-gray-800 tabular-nums">
                    {jobs.length} Jobs · {events.length} Events
                  </span>
                </div>
                <span className="font-semibold text-emerald-600 tabular-nums">
                  {stories.length} Stories
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => navigate(`${basePath}/jobs`)}
                className="py-2 px-2 rounded-xl text-xs font-semibold text-white cursor-pointer transition-opacity hover:opacity-95"
                style={{ background: "linear-gradient(135deg, #FFA23A 0%, #FF7A29 100%)" }}
              >
                Jobs
              </button>
              <button
                type="button"
                onClick={() => navigate(`${basePath}/events`)}
                className="py-2 px-2 rounded-xl text-xs font-semibold text-white bg-[#f59e0b] hover:bg-[#d97706] cursor-pointer transition-colors"
              >
                Events
              </button>
              <button
                type="button"
                onClick={() => navigate(`${basePath}/stories`)}
                className="py-2 px-2 rounded-xl text-xs font-semibold text-white bg-[#f45d48] hover:bg-[#dc4834] cursor-pointer transition-colors"
              >
                Stories
              </button>
            </div>
          </div>
        </div>

        {/* ── BAND 2: Full-Width Real Activity Chart (My Wallets style) ── */}
        <section className="bg-white border border-[#eef0f6] rounded-2xl p-6 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[17px] font-bold text-[#111827]">Platform Activity</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Combined timeline of user registrations, feed posts, notices, jobs, events, and stories ({seriesTotal} recorded)
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#f6f7fb] p-1 rounded-xl">
              {["7D", "1M", "3M", "6M", "ALL"].map((rng) => {
                const active = chartRange === rng;
                return (
                  <button
                    key={rng}
                    type="button"
                    onClick={() => {
                      setChartRange(rng);
                      setHoverIdx(null);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? "bg-[#ff8528] text-white shadow-sm"
                        : "text-gray-500 hover:text-gray-900"
                    }`}
                  >
                    {rng}
                  </button>
                );
              })}
            </div>
          </div>

          {series.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-sm text-gray-400">
              No timestamped platform activity recorded yet.
            </div>
          ) : (
            <div className="relative">
              {/* Floating Tooltip Badge matching screenshot */}
              {activeHoverPoint && (
                <div
                  className="inline-flex flex-col bg-white border border-[#eef0f6] rounded-xl px-3.5 py-2 shadow-md mb-2 sm:mb-0 sm:absolute sm:top-2 sm:right-4 z-10 pointer-events-none"
                >
                  <span className="text-[11px] font-medium text-gray-400">
                    {activeHoverPoint.label}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-extrabold text-[#111827] tabular-nums">
                      {activeHoverPoint.count} events
                    </span>
                    <span className="text-[11px] font-semibold text-amber-600">
                      Real data
                    </span>
                  </div>
                </div>
              )}

              <svg
                viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                className="w-full h-[210px] overflow-visible"
                preserveAspectRatio="none"
                onMouseLeave={() => setHoverIdx(null)}
              >
                <defs>
                  <linearGradient id="saActivityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff9436" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#ff9436" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {[0.25, 0.5, 0.75].map((ratio) => {
                  const y = 26 + ratio * (chartGeometry.height - 44);
                  return (
                    <line
                      key={ratio}
                      x1="0"
                      x2={chartGeometry.width}
                      y1={y}
                      y2={y}
                      stroke="#f1f3f8"
                      strokeDasharray="4 4"
                    />
                  );
                })}

                {chartGeometry.areaPath && (
                  <path d={chartGeometry.areaPath} fill="url(#saActivityFill)" />
                )}

                {chartGeometry.linePath && (
                  <path
                    d={chartGeometry.linePath}
                    fill="none"
                    stroke="#e58e26"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}

                {activeHoverPoint && (
                  <g>
                    <line
                      x1={activeHoverPoint.x}
                      x2={activeHoverPoint.x}
                      y1={activeHoverPoint.y}
                      y2={chartGeometry.height - 18}
                      stroke="#3b82f6"
                      strokeWidth="1.5"
                      strokeOpacity="0.6"
                    />
                    <circle
                      cx={activeHoverPoint.x}
                      cy={activeHoverPoint.y}
                      r="5"
                      fill="#ffffff"
                      stroke="#3b82f6"
                      strokeWidth="2.5"
                    />
                  </g>
                )}

                {chartGeometry.points.map((pt, idx) => (
                  <rect
                    key={pt.key}
                    x={pt.x - chartGeometry.width / Math.max(series.length * 2, 2)}
                    y="0"
                    width={chartGeometry.width / Math.max(series.length, 1)}
                    height={chartGeometry.height}
                    fill="transparent"
                    onMouseEnter={() => setHoverIdx(idx)}
                    style={{ cursor: "crosshair" }}
                  />
                ))}
              </svg>

              {/* Sparse X-axis labels */}
              <div className="flex justify-between text-[11px] font-medium text-gray-400 px-1 pt-1">
                {series
                  .filter((_, idx) => {
                    if (series.length <= 7) return true;
                    const step = Math.ceil(series.length / 6);
                    return idx === 0 || idx === series.length - 1 || idx % step === 0;
                  })
                  .map((pt) => (
                    <span key={pt.key}>{pt.label}</span>
                  ))}
              </div>
            </div>
          )}
        </section>

        {/* ── BAND 3: Notices & Live Portal Cards (My Card style) ── */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-bold text-[#111827] mr-3">
                Portal Updates & Rosters
              </h2>
              {[
                { key: "userNotices", label: `User Notices (${userNotices.length})` },
                { key: "adminNotices", label: `Admin Notices (${adminNotices.length})` },
                { key: "staff", label: `Admins & Super Admins (${adminTeam.length + devTeam.length})` },
                { key: "feed", label: `User Feed Posts (${userFeedPosts.length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setBottomTab(t.key);
                    setSelectedCardIdx(0);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    bottomTab === t.key
                      ? "bg-white text-[#ff6b26] border border-[#ff8a2b]/50 shadow-sm"
                      : "text-gray-500 hover:text-gray-900 bg-white/60 border border-[#eceef4]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setNoticeTarget(bottomTab === "adminNotices" ? "admin" : "user");
                  setShowNoticeModal(true);
                }}
                className="cr-btn cr-btn-primary"
              >
                <Plus size={14} />
                <span>Add Notice</span>
              </button>
            </div>
          </div>

          {bottomItems.length === 0 ? (
            <div className="bg-white border border-[#eef0f6] rounded-2xl p-10 text-center text-sm text-gray-400">
              No records available in this section yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {bottomItems.slice(0, 6).map((item, idx) => {
                const isSelected = selectedCardIdx === idx;
                const cardRingClass = isSelected
                  ? "border-[#ff8a2b] ring-2 ring-[#ff8a2b]/15"
                  : "border-[#eef0f6] hover:border-gray-200";

                if (bottomTab === "staff") {
                  const full = `${item.FirstName || ""} ${item.LastName || ""}`.trim() || "Staff";
                  return (
                    <div
                      key={item._id || idx}
                      onClick={() => setSelectedCardIdx(idx)}
                      className={`bg-white border ${cardRingClass} rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] transition-all cursor-pointer flex flex-col justify-between gap-4`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            item._staffRole === "Super Admin"
                              ? "bg-orange-50 text-[#ff6b26]"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {item._staffRole}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                            item.isOnline ? "text-emerald-600" : "text-gray-400"
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              item.isOnline ? "bg-emerald-500" : "bg-gray-300"
                            }`}
                          />
                          {item.isOnline ? "Online" : "Offline"}
                        </span>
                      </div>

                      <div>
                        <div className="text-[15px] font-bold text-gray-900 truncate">
                          {full}
                        </div>
                        <div className="text-xs text-gray-500 truncate mt-0.5">
                          {item.Email || "No email"}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-[#f3f5f9] text-[11px] text-gray-400">
                        <span>ID: {item.AdminID || item.DeveloperID || "—"}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(
                              item._staffRole === "Super Admin"
                                ? `${basePath}/developers`
                                : `${basePath}/admins`
                            );
                          }}
                          className="font-semibold text-[#ff6b26] hover:underline cursor-pointer"
                        >
                          Open Roster →
                        </button>
                      </div>
                    </div>
                  );
                }

                if (bottomTab === "feed") {
                  const author = `${item.userDetails?.FirstName || "User"} ${
                    item.userDetails?.LastName || ""
                  }`.trim();
                  return (
                    <div
                      key={item._id || idx}
                      onClick={() => setSelectedCardIdx(idx)}
                      className={`bg-white border ${cardRingClass} rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] transition-all cursor-pointer flex flex-col justify-between gap-3`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-800">
                          <MessageSquare size={14} className="text-[#ff7a29]" />
                          {author}
                        </span>
                        <span className="text-[11px] text-gray-400">
                          {new Date(item.createdAt).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">
                        {item.caption || item.content || "No text content"}
                      </p>
                      <div className="flex items-center justify-between pt-3 border-t border-[#f3f5f9] text-[11px] text-gray-400">
                        <span>
                          {item.likes?.length || 0} Likes · {item.comments?.length || 0} Comments
                        </span>
                        {item.mediaUrl && (
                          <a
                            href={item.mediaUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[#ff6b26] font-semibold hover:underline"
                          >
                            Media <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                }

                const poster = getPosterDetails(item);
                const isAdminTab = bottomTab === "adminNotices";
                return (
                  <div
                    key={item._id || idx}
                    onClick={() => setSelectedCardIdx(idx)}
                    className={`bg-white border ${cardRingClass} rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] transition-all cursor-pointer flex flex-col justify-between gap-3`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          isAdminTab
                            ? "bg-rose-50 text-rose-600"
                            : "bg-orange-50 text-[#ff6b26]"
                        }`}
                      >
                        {isAdminTab ? <ClipboardList size={12} /> : <Megaphone size={12} />}
                        {isAdminTab ? "Admin Notice" : "User Notice"}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {new Date(item.createdAt || item.created_at).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-[15px] font-bold text-gray-900 line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                        {item.content || item.message}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#f3f5f9] text-[11px]">
                      <span className="text-gray-400 truncate">
                        {poster ? `${poster.name} · ${poster.role}` : "System Broadcast"}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(
                            isAdminTab
                              ? `${basePath}/admin-announcements`
                              : `${basePath}/announcements`
                          );
                        }}
                        className="font-semibold text-[#ff6b26] hover:underline flex-shrink-0 cursor-pointer"
                      >
                        Manage →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Notice Creation Modal */}
        {showNoticeModal && (
          <div className="cr-modal-overlay" onClick={() => setShowNoticeModal(false)}>
            <div className="cr-modal" onClick={(e) => e.stopPropagation()}>
              <div className="cr-modal-header">
                <div className="cr-modal-title">Broadcast New Notice</div>
                <button
                  type="button"
                  onClick={() => setShowNoticeModal(false)}
                  className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleNoticeSubmit}>
                <div className="cr-modal-body space-y-4">
                  <div>
                    <label className="cr-label">Audience</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: "user", label: "Users & Alumni" },
                        { id: "admin", label: "System Admins" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setNoticeTarget(opt.id)}
                          className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                            noticeTarget === opt.id
                              ? "bg-[#fff4ec] border-[#ff8a2b] text-[#ff6b26]"
                              : "bg-white border-gray-200 text-gray-600"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="cr-label">Title</label>
                    <input
                      type="text"
                      required
                      value={noticeForm.title}
                      onChange={(e) =>
                        setNoticeForm((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="Notice headline"
                      className="cr-input"
                    />
                  </div>

                  <div>
                    <label className="cr-label">Message</label>
                    <textarea
                      rows={4}
                      required
                      value={noticeForm.content}
                      onChange={(e) =>
                        setNoticeForm((p) => ({ ...p, content: e.target.value }))
                      }
                      placeholder="Notice details..."
                      className="cr-input"
                    />
                  </div>

                  <div>
                    <label className="cr-label">Link (Optional)</label>
                    <input
                      type="url"
                      value={noticeForm.link}
                      onChange={(e) =>
                        setNoticeForm((p) => ({ ...p, link: e.target.value }))
                      }
                      placeholder="https://..."
                      className="cr-input"
                    />
                  </div>
                </div>

                <div className="cr-modal-footer">
                  <button
                    type="button"
                    onClick={() => setShowNoticeModal(false)}
                    className="cr-btn cr-btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={noticeSubmitting}
                    className="cr-btn cr-btn-primary"
                  >
                    {noticeSubmitting ? "Publishing..." : "Broadcast Notice"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
