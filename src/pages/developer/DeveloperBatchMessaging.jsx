import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { PageTransition } from "../../components/layout";
import axios from "../../apis/axios";
import socket from "../../socket/socket";
import Toast from "../../utils/toast";
import { Skeleton } from "../../components/shared";
import {
  GraduationCap,
  Users,
  Send,
  Search,
  Mail,
  X,
  Trash2,
  Clock,
  CheckCheck,
  Building2,
  MessageSquare,
} from "lucide-react";

const API = () => import.meta.env.VITE_DEVELOPER_API_URL;
const TOKEN = () => localStorage.getItem("developerAuthToken");

function formatTimeAgo(dateStr) {
  if (!dateStr) return "—";
  const ms = Date.now() - new Date(dateStr);
  const m = Math.floor(ms / 60000);
  const h = Math.floor(ms / 3600000);
  const d = Math.floor(ms / 86400000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d < 7) return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function DeveloperBatchMessaging() {
  const location = useLocation();
  const [batches, setBatches] = useState([]);
  const [totalAlumni, setTotalAlumni] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedBatchKey, setSelectedBatchKey] = useState(null);
  const [batchSearch, setBatchSearch] = useState("");
  const [alumniSearch, setAlumniSearch] = useState("");
  const [activeTab, setActiveTab] = useState("batches");

  const [sentMessages, setSentMessages] = useState([]);
  const [sentLoading, setSentLoading] = useState(false);

  const [composeTarget, setComposeTarget] = useState(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyingId, setReplyingId] = useState(null);
  const [sentFilter, setSentFilter] = useState("all");
  const [alumnusFilter, setAlumnusFilter] = useState(null);

  const fetchBatches = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API()}/developer/batches`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      if (res.data?.status === 1) {
        const list = res.data.batches || [];
        setBatches(list);
        setTotalAlumni(res.data.totalAlumni || 0);
        setSelectedBatchKey((prev) =>
          prev && list.some((b) => b.batchKey === prev)
            ? prev
            : list[0]?.batchKey || null
        );
      }
    } catch (err) {
      Toast.error("Failed to load alumni batches");
    } finally {
      setLoading(false);
    }
  };

  const fetchSentMessages = async () => {
    setSentLoading(true);
    try {
      const res = await axios.get(`${API()}/developer/batch-messages`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      if (res.data?.status === 1) {
        setSentMessages(res.data.messages || []);
      }
    } catch (err) {
      Toast.error("Failed to load sent messages");
    } finally {
      setSentLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
    fetchSentMessages();

    const registerStaffRoom = () => {
      socket.emit("register", "staff_batch_messages");
    };
    registerStaffRoom();
    socket.on("connect", registerStaffRoom);

    const handleReply = ({ messageId, reply }) => {
      if (!reply) return;
      setSentMessages((prev) =>
        prev.map((m) => {
          if (m._id !== messageId) return m;
          const existing = m.replies || [];
          if (existing.some((r) => r._id === reply._id)) return m;
          return {
            ...m,
            replies: [...existing, reply],
            replyCount: existing.length + 1,
          };
        })
      );
      if (reply.senderType === "user") {
        Toast.info(`New reply from ${reply.senderName}`);
      }
    };

    socket.on("newBatchMessageReply", handleReply);
    return () => {
      socket.off("connect", registerStaffRoom);
      socket.off("newBatchMessageReply", handleReply);
    };
  }, []);

  useEffect(() => {
    if (activeTab === "sent") {
      fetchSentMessages();
    }
  }, [activeTab]);

  const handleStaffReply = async (e, messageId) => {
    e.preventDefault();
    const text = (replyDrafts[messageId] || "").trim();
    if (!text || replyingId === messageId) return;
    setReplyingId(messageId);
    try {
      const res = await axios.post(
        `${API()}/developer/batch-messages/${messageId}/reply`,
        { body: text },
        { headers: { Authorization: `Bearer ${TOKEN()}` } }
      );
      if (res.data?.status === 1 && res.data.reply) {
        const reply = res.data.reply;
        setSentMessages((prev) =>
          prev.map((m) => {
            if (m._id !== messageId) return m;
            const existing = m.replies || [];
            if (existing.some((r) => r._id === reply._id)) return m;
            return { ...m, replies: [...existing, reply], replyCount: existing.length + 1 };
          })
        );
        setReplyDrafts((prev) => ({ ...prev, [messageId]: "" }));
      } else {
        Toast.error(res.data?.msg || "Failed to send reply");
      }
    } catch (err) {
      Toast.error(err.response?.data?.msg || "Failed to send reply");
    } finally {
      setReplyingId(null);
    }
  };

  const filteredBatches = useMemo(() => {
    const q = batchSearch.trim().toLowerCase();
    if (!q) return batches;
    return batches.filter(
      (b) =>
        b.label.toLowerCase().includes(q) ||
        b.batchKey.toLowerCase().includes(q) ||
        b.alumni.some(
          (a) =>
            `${a.FirstName} ${a.LastName}`.toLowerCase().includes(q) ||
            a.Email?.toLowerCase().includes(q)
        )
    );
  }, [batches, batchSearch]);

  const activeBatch = useMemo(() => {
    return (
      batches.find((b) => b.batchKey === selectedBatchKey) ||
      filteredBatches[0] ||
      null
    );
  }, [batches, filteredBatches, selectedBatchKey]);

  const filteredAlumni = useMemo(() => {
    if (!activeBatch) return [];
    const q = alumniSearch.trim().toLowerCase();
    if (!q) return activeBatch.alumni;
    return activeBatch.alumni.filter((a) => {
      const fullName = `${a.FirstName} ${a.LastName}`.toLowerCase();
      return (
        fullName.includes(q) ||
        a.Email?.toLowerCase().includes(q) ||
        a.department?.toLowerCase().includes(q) ||
        a.course?.toLowerCase().includes(q) ||
        a.rollNumber?.toLowerCase().includes(q) ||
        a.companyName?.toLowerCase().includes(q)
      );
    });
  }, [activeBatch, alumniSearch]);

  const openBatchCompose = (batch) => {
    setComposeTarget({
      targetType: "batch",
      batchKey: batch.batchKey,
      batchLabel: batch.label,
      count: batch.count,
    });
    setSubject("");
    setBody("");
  };

  const openIndividualCompose = (batch, alumnus) => {
    setComposeTarget({
      targetType: "individual",
      batchKey: batch.batchKey,
      batchLabel: batch.label,
      alumnus,
    });
    setSubject("");
    setBody("");
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!composeTarget) return;
    if (!subject.trim() || !body.trim()) {
      Toast.error("Subject and message are required");
      return;
    }

    setSending(true);
    try {
      const payload = {
        targetType: composeTarget.targetType,
        batchKey: composeTarget.batchKey,
        recipientUserId: composeTarget.alumnus?._id,
        subject: subject.trim(),
        body: body.trim(),
      };
      const res = await axios.post(`${API()}/developer/batch-messages`, payload, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      if (res.data?.status === 1) {
        Toast.success(res.data.msg || "Message sent successfully");
        if (res.data.sentMessage) {
          setSentMessages((prev) => [res.data.sentMessage, ...prev]);
        } else {
          fetchSentMessages();
        }
        setComposeTarget(null);
        setSubject("");
        setBody("");
      } else {
        Toast.error(res.data?.msg || "Failed to send message");
      }
    } catch (err) {
      Toast.error(err.response?.data?.msg || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleDeleteSent = async (messageId) => {
    if (!window.confirm("Delete this sent message for all recipients?")) return;
    try {
      const res = await axios.delete(`${API()}/developer/batch-messages/${messageId}`, {
        headers: { Authorization: `Bearer ${TOKEN()}` },
      });
      if (res.data?.status === 1) {
        setSentMessages((prev) => prev.filter((m) => m._id !== messageId));
        Toast.success("Message deleted");
      } else {
        Toast.error(res.data?.msg || "Failed to delete message");
      }
    } catch (err) {
      Toast.error(err.response?.data?.msg || "Failed to delete message");
    }
  };

  const totalUserReplies = useMemo(
    () =>
      sentMessages.reduce(
        (sum, m) => sum + (m.replies || []).filter((r) => r.senderType === "user").length,
        0
      ),
    [sentMessages]
  );

  const visibleSentMessages = useMemo(() => {
    return sentMessages.filter((msg) => {
      if (sentFilter !== "all" && msg.targetType !== sentFilter) return false;
      if (alumnusFilter && String(msg.recipientUserId) !== String(alumnusFilter._id)) {
        return false;
      }
      return true;
    });
  }, [sentMessages, sentFilter, alumnusFilter]);

  const tabStyle = (tab) => ({
    padding: "14px 0",
    borderTop: "none",
    borderLeft: "none",
    borderRight: "none",
    borderBottom: `2px solid ${activeTab === tab ? "#2563eb" : "transparent"}`,
    color: activeTab === tab ? "#2563eb" : "#6b7280",
    fontWeight: 600,
    fontSize: "14px",
    cursor: "pointer",
    background: "none",
    transition: "all 0.15s ease",
    display: "flex",
    alignItems: "center",
    gap: "6px",
  });

  return (
    <PageTransition locationKey={location.pathname}>
      <div className="cr-page">
        {/* Page Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#6b7280", marginBottom: "3px" }}>
              Classification & Outreach
            </div>
            <div style={{ fontSize: "18px", fontWeight: 700, color: "#111827" }}>
              Alumni Batches & Messaging
            </div>
          </div>
          <div style={{ display: "flex", gap: "6px" }}>
            <span className="cr-badge cr-badge-blue">{batches.length} Batches</span>
            <span className="cr-badge cr-badge-gray">{totalAlumni} Registered Alumni</span>
          </div>
        </div>

        <div className="cr-panel">
          {/* Tabs */}
          <div style={{ padding: "0 24px", borderBottom: "1px solid #f1f5f9", display: "flex", gap: "24px" }}>
            <button style={tabStyle("batches")} onClick={() => setActiveTab("batches")}>
              <GraduationCap size={15} /> Batch Classification ({batches.length})
            </button>
            <button
              style={tabStyle("sent")}
              onClick={() => {
                setAlumnusFilter(null);
                setActiveTab("sent");
              }}
            >
              <Mail size={15} /> Conversations &amp; Sent ({sentMessages.length})
              {totalUserReplies > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700">
                  {totalUserReplies} {totalUserReplies === 1 ? "reply" : "replies"}
                </span>
              )}
            </button>
          </div>

          {activeTab === "batches" ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
              {/* Left Column: Batch list */}
              <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/60 p-4 flex flex-col gap-3">
                <div className="relative">
                  <Search size={15} className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={batchSearch}
                    onChange={(e) => setBatchSearch(e.target.value)}
                    placeholder="Search batch or alumnus..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                </div>

                {loading ? (
                  <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-14 w-full rounded-lg" />
                    ))}
                  </div>
                ) : filteredBatches.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 text-sm">
                    <GraduationCap size={32} className="mx-auto mb-2 opacity-40" />
                    No alumni batches found
                  </div>
                ) : (
                  <div className="space-y-1.5 overflow-y-auto max-h-[480px] pr-1">
                    {filteredBatches.map((batch) => {
                      const isSelected = activeBatch?.batchKey === batch.batchKey;
                      return (
                        <button
                          key={batch.batchKey}
                          onClick={() => {
                            setSelectedBatchKey(batch.batchKey);
                            setAlumniSearch("");
                          }}
                          className={`w-full text-left px-3.5 py-3 rounded-lg border transition-all flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                              : "bg-white text-slate-800 border-slate-200 hover:border-blue-300 hover:bg-blue-50/40"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-sm truncate">{batch.label}</div>
                            <div className={`text-xs mt-0.5 ${isSelected ? "text-blue-100" : "text-slate-500"}`}>
                              {batch.count} registered {batch.count === 1 ? "alumnus" : "alumni"}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                              isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {batch.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right Column: Alumni in selected batch */}
              <div className="lg:col-span-8 p-5 flex flex-col">
                {loading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-12 w-full rounded-lg" />
                    {[...Array(4)].map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full rounded-lg" />
                    ))}
                  </div>
                ) : !activeBatch ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-16">
                    <Users size={38} className="mb-3 opacity-40" />
                    <p className="font-medium text-sm">Select a batch to view registered alumni</p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                          <GraduationCap size={20} className="text-blue-600" />
                          {activeBatch.label}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {activeBatch.count} registered {activeBatch.count === 1 ? "alumnus" : "alumni"} in this batch
                        </p>
                      </div>
                      <button
                        onClick={() => openBatchCompose(activeBatch)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        <Send size={15} />
                        Message Entire Batch
                      </button>
                    </div>

                    <div className="relative my-4">
                      <Search size={15} className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={alumniSearch}
                        onChange={(e) => setAlumniSearch(e.target.value)}
                        placeholder={`Filter alumni in ${activeBatch.label} by name, email, department, or company...`}
                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                      />
                    </div>

                    {filteredAlumni.length === 0 ? (
                      <div className="text-center py-12 text-slate-400 text-sm">
                        No alumni match your search in this batch.
                      </div>
                    ) : (
                      <div className="space-y-2.5 overflow-y-auto max-h-[420px] pr-1">
                        {filteredAlumni.map((alumnus) => {
                          const initials = `${alumnus.FirstName?.[0] || ""}${alumnus.LastName?.[0] || ""}`.toUpperCase() || "A";
                          const academic = [alumnus.department, alumnus.course]
                            .filter(Boolean)
                            .join(" • ");
                          const work = [alumnus.jobTitle, alumnus.companyName]
                            .filter(Boolean)
                            .join(" at ");
                          const personalThreads = sentMessages.filter(
                            (m) =>
                              m.targetType === "individual" &&
                              String(m.recipientUserId) === String(alumnus._id)
                          );
                          const userRepliesCount = personalThreads.reduce(
                            (sum, m) =>
                              sum + (m.replies || []).filter((r) => r.senderType === "user").length,
                            0
                          );
                          return (
                            <div
                              key={alumnus._id}
                              className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-blue-200 hover:shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {alumnus.profileImage ? (
                                  <img
                                    src={alumnus.profileImage}
                                    alt={`${alumnus.FirstName} ${alumnus.LastName}`}
                                    className="w-11 h-11 rounded-full object-cover flex-shrink-0 border border-slate-200"
                                  />
                                ) : (
                                  <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-600 font-bold text-sm flex items-center justify-center flex-shrink-0 border border-blue-200">
                                    {initials}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="font-semibold text-sm text-slate-900 truncate">
                                    {alumnus.FirstName} {alumnus.LastName}
                                  </div>
                                  <div className="text-xs text-slate-500 truncate">
                                    {alumnus.Email}
                                    {alumnus.rollNumber ? ` • Roll: ${alumnus.rollNumber}` : ""}
                                  </div>
                                  {(academic || work) && (
                                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                                      {academic && <span>{academic}</span>}
                                      {work && (
                                        <span className="inline-flex items-center gap-1 text-slate-600">
                                          <Building2 size={12} />
                                          {work}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 flex-shrink-0">
                                {personalThreads.length > 0 && (
                                  <button
                                    onClick={() => {
                                      setAlumnusFilter({
                                        _id: alumnus._id,
                                        name: `${alumnus.FirstName} ${alumnus.LastName}`.trim(),
                                      });
                                      setSentFilter("individual");
                                      setActiveTab("sent");
                                    }}
                                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                                  >
                                    <MessageSquare size={13} />
                                    Thread ({personalThreads.length})
                                    {userRepliesCount > 0 && (
                                      <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-600 text-white rounded-full leading-none">
                                        {userRepliesCount}
                                      </span>
                                    )}
                                  </button>
                                )}
                                <button
                                  onClick={() => openIndividualCompose(activeBatch, alumnus)}
                                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-600 hover:text-white border border-blue-200 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Mail size={13} />
                                  Message
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6">
              <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  {[
                    { key: "all", label: "All Messages" },
                    { key: "individual", label: "Personal Chats" },
                    { key: "batch", label: "Batch Broadcasts" },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setSentFilter(f.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        sentFilter === f.key
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  {alumnusFilter && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Alumnus: {alumnusFilter.name}
                      <button
                        onClick={() => setAlumnusFilter(null)}
                        className="hover:text-emerald-900 cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </span>
                  )}
                </div>
                <button
                  onClick={fetchSentMessages}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Refresh
                </button>
              </div>

              {sentLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-xl" />
                  ))}
                </div>
              ) : visibleSentMessages.length === 0 ? (
                <div className="text-center py-14 text-slate-400">
                  <Mail size={38} className="mx-auto mb-2 opacity-40" />
                  <p className="font-medium text-sm">No messages match this filter</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleSentMessages.map((msg) => (
                    <div
                      key={msg._id}
                      className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap mb-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                msg.targetType === "batch"
                                  ? "bg-blue-50 text-blue-600 border border-blue-200"
                                  : "bg-indigo-50 text-indigo-600 border border-indigo-200"
                              }`}
                            >
                              {msg.targetType === "batch"
                                ? `Batch: ${msg.batchLabel}`
                                : `Alumnus: ${msg.recipientName} (${msg.batchLabel})`}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
                              {msg.senderType === "developer" ? "Super Admin" : "Admin"}: {msg.senderName}
                            </span>
                            <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                              <Clock size={12} />
                              {formatTimeAgo(msg.createdAt)}
                            </span>
                            <span className="text-xs text-emerald-600 font-medium inline-flex items-center gap-1">
                              <CheckCheck size={13} />
                              {msg.readCount}/{msg.totalRecipients} read
                            </span>
                            {msg.targetType === "individual" && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                                <MessageSquare size={11} />
                                {(msg.replies || []).length} {(msg.replies || []).length === 1 ? "reply" : "replies"}
                              </span>
                            )}
                          </div>
                          <h4 className="font-semibold text-sm text-slate-900">{msg.subject}</h4>
                          <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{msg.body}</p>

                          {msg.targetType === "individual" && (
                            <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                              {(msg.replies || []).length > 0 && (
                                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                                  {(msg.replies || []).map((rep) => {
                                    const isUser = rep.senderType === "user";
                                    return (
                                      <div
                                        key={rep._id}
                                        className={`rounded-lg px-3 py-2 text-xs border ${
                                          isUser
                                            ? "bg-blue-50/70 border-blue-200 text-slate-800"
                                            : "bg-slate-50 border-slate-200 text-slate-800"
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-2 mb-0.5">
                                          <span className="font-semibold text-slate-900">
                                            {isUser
                                              ? `${rep.senderName} (Alumnus)`
                                              : `${rep.senderType === "developer" ? "Super Admin" : "Admin"}: ${rep.senderName}`}
                                          </span>
                                          <span className="text-[11px] text-slate-400">
                                            {formatTimeAgo(rep.createdAt)}
                                          </span>
                                        </div>
                                        <p className="whitespace-pre-wrap">{rep.body}</p>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              <form
                                onSubmit={(e) => handleStaffReply(e, msg._id)}
                                className="flex items-center gap-2 pt-1"
                              >
                                <input
                                  type="text"
                                  value={replyDrafts[msg._id] || ""}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({ ...prev, [msg._id]: e.target.value }))
                                  }
                                  placeholder={`Reply to ${msg.recipientName || "alumnus"}...`}
                                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                                />
                                <button
                                  type="submit"
                                  disabled={replyingId === msg._id || !(replyDrafts[msg._id] || "").trim()}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                                >
                                  <Send size={13} />
                                  {replyingId === msg._id ? "Sending..." : "Reply"}
                                </button>
                              </form>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteSent(msg._id)}
                          title="Delete message"
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Compose Modal */}
      {composeTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !sending && setComposeTarget(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-blue-50/60">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {composeTarget.targetType === "batch"
                    ? `Message ${composeTarget.batchLabel}`
                    : `Message ${composeTarget.alumnus.FirstName} ${composeTarget.alumnus.LastName}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {composeTarget.targetType === "batch"
                    ? `Will be delivered to all ${composeTarget.count} registered alumni in this batch`
                    : `${composeTarget.alumnus.Email} • ${composeTarget.batchLabel}`}
                </p>
              </div>
              <button
                onClick={() => !sending && setComposeTarget(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSendMessage} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Subject *
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  placeholder="Enter message subject"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Message *
                </label>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  required
                  rows={5}
                  placeholder="Write your message..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 resize-y"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => setComposeTarget(null)}
                  className="flex-1 py-2.5 px-4 border border-slate-300 text-slate-700 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <Send size={15} />
                  {sending ? "Sending..." : "Send Message"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageTransition>
  );
}

export default DeveloperBatchMessaging;
