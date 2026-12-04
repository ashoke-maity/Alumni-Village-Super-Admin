import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import axios from "../../apis/axios";
import socket from "../../socket/socket";
import Toast from "../../utils/toast";
import { PageTransition } from "../../components/layout";
import { Ban, ShieldCheck, Search, Flag, History, Users, ShieldAlert, CheckCircle2, X } from "lucide-react";

const API = () => import.meta.env.VITE_DEVELOPER_API_URL;
const TOKEN = () => localStorage.getItem("developerAuthToken");

export default function DeveloperModeration() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("users"); // 'users' | 'admins' | 'reports' | 'history'
  const [users, setUsers] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [reports, setReports] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [banModalTarget, setBanModalTarget] = useState(null); // { targetType, _id, FirstName, LastName, Email, reportId? }
  const [banReason, setBanReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${TOKEN()}` };
      const [uRes, aRes, rRes, hRes] = await Promise.all([
        axios.get(`${API()}/developer/moderation/users`, { headers }),
        axios.get(`${API()}/developer/moderation/admins`, { headers }),
        axios.get(`${API()}/developer/moderation/reports`, { headers }),
        axios.get(`${API()}/developer/moderation/history`, { headers }),
      ]);
      if (uRes.data?.status === 1) setUsers(uRes.data.users || []);
      if (aRes.data?.status === 1) setAdmins(aRes.data.admins || []);
      if (rRes.data?.status === 1) setReports(rRes.data.reports || []);
      if (hRes.data?.status === 1) setHistory(hRes.data.history || []);
    } catch {
      Toast.error("Failed to load moderation data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    const onNewReport = (report) => {
      if (!report) return;
      setReports((prev) => (prev.some((r) => r._id === report._id) ? prev : [report, ...prev]));
      Toast.info(`New user report: ${report.reason}`);
    };
    const onBanChanged = () => loadAll();
    socket.on("newUserReport", onNewReport);
    socket.on("accountBanStatusChanged", onBanChanged);
    return () => {
      socket.off("newUserReport", onNewReport);
      socket.off("accountBanStatusChanged", onBanChanged);
    };
  }, []);

  const filteredList = useMemo(() => {
    const src = activeTab === "admins" ? admins : users;
    const q = search.trim().toLowerCase();
    return src.filter((item) => {
      if (statusFilter === "banned" && !item.isBanned) return false;
      if (statusFilter === "active" && item.isBanned) return false;
      if (!q) return true;
      const full = `${item.FirstName} ${item.LastName}`.toLowerCase();
      return (
        full.includes(q) ||
        (item.Email || "").toLowerCase().includes(q) ||
        (item.AdminID || "").toLowerCase().includes(q) ||
        (item.department || "").toLowerCase().includes(q)
      );
    });
  }, [activeTab, users, admins, search, statusFilter]);

  const pendingReportsCount = useMemo(
    () => reports.filter((r) => r.status === "pending").length,
    [reports]
  );

  const handleConfirmBan = async (e) => {
    e.preventDefault();
    if (!banModalTarget) return;
    setSubmitting(true);
    try {
      const res = await axios.post(
        `${API()}/developer/moderation/ban/${banModalTarget.targetType}/${banModalTarget._id}`,
        { reason: banReason.trim() || "Policy violation" },
        { headers: { Authorization: `Bearer ${TOKEN()}` } }
      );
      if (res.data?.status === 1) {
        Toast.success(res.data.msg);
        if (banModalTarget.reportId) {
          await axios.patch(
            `${API()}/developer/moderation/reports/${banModalTarget.reportId}`,
            { status: "action_taken", resolutionNote: `Account banned: ${banReason.trim() || "Policy violation"}` },
            { headers: { Authorization: `Bearer ${TOKEN()}` } }
          );
        }
        setBanModalTarget(null);
        setBanReason("");
        loadAll();
      }
    } catch (err) {
      Toast.error(err.response?.data?.msg || "Failed to ban account");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnban = async (targetType, id) => {
    try {
      const res = await axios.post(
        `${API()}/developer/moderation/unban/${targetType}/${id}`,
        {},
        { headers: { Authorization: `Bearer ${TOKEN()}` } }
      );
      if (res.data?.status === 1) {
        Toast.success(res.data.msg);
        loadAll();
      }
    } catch (err) {
      Toast.error(err.response?.data?.msg || "Failed to unban account");
    }
  };

  const handleUpdateReport = async (reportId, status) => {
    try {
      await axios.patch(
        `${API()}/developer/moderation/reports/${reportId}`,
        { status },
        { headers: { Authorization: `Bearer ${TOKEN()}` } }
      );
      Toast.success("Report status updated");
      loadAll();
    } catch {
      Toast.error("Failed to update report");
    }
  };

  return (
    <PageTransition locationKey={location.pathname}>
      <div className="cr-page max-w-[1440px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-extrabold text-[#111827] tracking-tight">
              Ban &amp; Reports Center
            </h1>
            <p className="text-[12.5px] text-gray-500 mt-0.5">
              Ban or unban user and admin accounts, and review reported messages or accounts
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#eef0f6] rounded-2xl p-1.5 shadow-sm">
            {[
              { id: "users", label: `Users (${users.length})`, icon: Users },
              { id: "admins", label: `Admins (${admins.length})`, icon: ShieldAlert },
              { id: "reports", label: `Reports (${pendingReportsCount})`, icon: Flag },
              { id: "history", label: "Ban History", icon: History },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setSearch("");
                }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                  activeTab === id
                    ? "bg-[#ff8528] text-white shadow-sm"
                    : "text-gray-600 hover:bg-[#f6f7fb]"
                }`}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {(activeTab === "users" || activeTab === "admins") && (
          <div className="cr-panel">
            <div className="p-4 border-b border-[#f1f3f8] flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search ${activeTab} by name or email...`}
                  className="cr-input pl-9"
                />
              </div>
              <div className="flex gap-1.5">
                {["all", "banned", "active"].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setStatusFilter(f)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize cursor-pointer border ${
                      statusFilter === f
                        ? "bg-[#fff4ec] text-[#ff6b26] border-[#ff8a2b]/50"
                        : "bg-white text-gray-600 border-[#eceef4]"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="p-10 text-center text-sm text-gray-400">Loading accounts...</div>
            ) : filteredList.length === 0 ? (
              <div className="p-10 text-center text-sm text-gray-400">No matching accounts.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="cr-table">
                  <thead>
                    <tr>
                      <th>Account</th>
                      <th>{activeTab === "admins" ? "Admin ID" : "Role / Batch"}</th>
                      <th>Status</th>
                      <th>Ban Reason</th>
                      <th className="text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredList.map((item) => {
                      const tType = activeTab === "admins" ? "admin" : "user";
                      return (
                        <tr key={item._id}>
                          <td>
                            <div className="font-semibold text-gray-900">
                              {item.FirstName} {item.LastName}
                            </div>
                            <div className="text-xs text-gray-400">{item.Email}</div>
                          </td>
                          <td className="text-xs text-gray-600">
                            {activeTab === "admins"
                              ? item.AdminID || "—"
                              : `${item.collegeStatus || "user"}${
                                  item.yearOfPassout
                                    ? ` · ${item.yearOfPassout}`
                                    : item.batch
                                    ? ` · ${item.batch}`
                                    : ""
                                }`}
                          </td>
                          <td>
                            {item.isBanned ? (
                              <span className="cr-badge cr-badge-red gap-1">
                                <Ban size={11} /> Banned
                              </span>
                            ) : (
                              <span className="cr-badge cr-badge-green gap-1">
                                <ShieldCheck size={11} /> Active
                              </span>
                            )}
                          </td>
                          <td className="text-xs text-gray-500 max-w-xs">
                            {item.isBanned ? (
                              <div>
                                <div className="font-semibold text-red-600">{item.bannedReason}</div>
                                <div className="text-[11px] text-gray-400">
                                  By {item.bannedByName || item.bannedByRole || "Moderator"}
                                </div>
                              </div>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="text-right">
                            {item.isBanned ? (
                              <button
                                type="button"
                                onClick={() => handleUnban(tType, item._id)}
                                className="cr-btn cr-btn-secondary text-xs text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                              >
                                Unban
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setBanModalTarget({ ...item, targetType: tType });
                                  setBanReason("");
                                }}
                                className="cr-btn cr-btn-danger text-xs"
                              >
                                Ban {tType === "admin" ? "Admin" : "User"}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "reports" && (
          <div className="space-y-3">
            {reports.length === 0 ? (
              <div className="cr-panel p-10 text-center text-sm text-gray-400">
                No reports submitted yet.
              </div>
            ) : (
              reports.map((rep) => (
                <div
                  key={rep._id}
                  className="cr-panel p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`cr-badge ${
                          rep.status === "pending"
                            ? "cr-badge-amber"
                            : rep.status === "action_taken"
                            ? "cr-badge-red"
                            : "cr-badge-gray"
                        }`}
                      >
                        {rep.status.replace("_", " ")}
                      </span>
                      <span className="cr-badge cr-badge-blue">
                        {rep.reportType === "message" ? "Reported Message" : "Reported Account"}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(rep.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-gray-900">
                      Reported User: {rep.reportedUserName} ({rep.reportedUserEmail})
                    </div>
                    <div className="text-xs text-gray-500">
                      Reported By: {rep.reporterName} ({rep.reporterEmail})
                    </div>
                    <div className="text-xs font-semibold text-red-600">
                      Reason: {rep.reason}
                    </div>
                    {rep.reportedMessageBody && (
                      <div className="mt-2 p-3 rounded-xl bg-red-50 border border-red-100 text-xs text-gray-800">
                        <span className="font-bold text-red-700 block mb-0.5">
                          Reported Message:
                        </span>
                        &ldquo;{rep.reportedMessageBody}&rdquo;
                      </div>
                    )}
                    {rep.details && (
                      <div className="text-xs text-gray-600">Details: {rep.details}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    {!rep.reportedIsBanned ? (
                      <button
                        type="button"
                        onClick={() => {
                          setBanModalTarget({
                            targetType: "user",
                            _id: rep.reportedUserId,
                            FirstName: rep.reportedUserName,
                            LastName: "",
                            Email: rep.reportedUserEmail,
                            reportId: rep._id,
                          });
                          setBanReason(rep.reason || "Reported policy violation");
                        }}
                        className="cr-btn cr-btn-danger text-xs"
                      >
                        Ban User
                      </button>
                    ) : (
                      <span className="cr-badge cr-badge-red">Already Banned</span>
                    )}
                    {rep.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => handleUpdateReport(rep._id, "dismissed")}
                        className="cr-btn cr-btn-secondary text-xs"
                      >
                        <CheckCircle2 size={13} /> Dismiss
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "history" && (
          <div className="cr-panel overflow-x-auto">
            {history.length === 0 ? (
              <div className="p-10 text-center text-sm text-gray-400">No ban history recorded.</div>
            ) : (
              <table className="cr-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Type</th>
                    <th>Action</th>
                    <th>Account</th>
                    <th>Reason</th>
                    <th>By</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.audit_id}>
                      <td className="text-xs text-gray-500">
                        {new Date(h.created_at).toLocaleString()}
                      </td>
                      <td className="text-xs font-semibold uppercase text-gray-600">
                        {h.target_type}
                      </td>
                      <td>
                        <span
                          className={`cr-badge ${
                            h.action === "BAN" ? "cr-badge-red" : "cr-badge-green"
                          }`}
                        >
                          {h.action}
                        </span>
                      </td>
                      <td className="text-xs">
                        <div className="font-semibold text-gray-900">{h.target_name}</div>
                        <div className="text-gray-400">{h.target_email}</div>
                      </td>
                      <td className="text-xs text-gray-600">{h.reason}</td>
                      <td className="text-xs text-gray-500">
                        {h.actor_name} ({h.actor_type})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {banModalTarget && (
        <div className="cr-modal-overlay" onClick={() => setBanModalTarget(null)}>
          <div className="cr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cr-modal-header">
              <div className="cr-modal-title">
                Ban {banModalTarget.targetType === "admin" ? "Admin" : "User"}:{" "}
                {banModalTarget.FirstName} {banModalTarget.LastName}
              </div>
              <button
                type="button"
                onClick={() => setBanModalTarget(null)}
                className="p-1 rounded-lg text-gray-400 hover:bg-gray-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleConfirmBan}>
              <div className="cr-modal-body space-y-3">
                <p className="text-xs text-gray-500">
                  Banning immediately suspends active sessions and prevents login until unbanned.
                </p>
                <div>
                  <label className="cr-label">Ban Reason</label>
                  <textarea
                    rows={3}
                    required
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    placeholder="Provide clear reason for suspension..."
                    className="cr-input"
                  />
                </div>
              </div>
              <div className="cr-modal-footer">
                <button
                  type="button"
                  onClick={() => setBanModalTarget(null)}
                  className="cr-btn cr-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="cr-btn bg-red-600 hover:bg-red-700 text-white"
                >
                  {submitting ? "Banning..." : "Confirm Ban"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
