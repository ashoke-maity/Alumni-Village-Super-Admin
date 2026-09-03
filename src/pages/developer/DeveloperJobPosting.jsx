import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import axios from "../../apis/axios";
import socket from "../../socket/socket";
import { PageTransition } from "../../components/layout";
import JobForm from "./forms/JobForm";

const inputCls = "cr-input";
const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE;

const DeveloperJobPosting = () => {
  const location = useLocation();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editJob, setEditJob] = useState(null);
  const [editForm, setEditForm] = useState({ jobTitle: "", jobType: "", location: "", salary: "", description: "", requirements: "", deadline: "", applyLink: "" });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState(null);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("developerAuthToken");
      const response = await axios.get(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/jobs`, { headers: { Authorization: `Bearer ${token}` } });
      setJobs(response.data.jobs || []);
      setError(null);
    } catch (err) {
      setError("Failed to load jobs.");
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchJobs(); }, []);

  useEffect(() => {
    const handleNewJob = (j) => setJobs(prev => { if (prev.some(x => x._id === j._id)) return prev; return [j, ...prev]; });
    const handleJobEdited = (j) => setJobs(prev => prev.map(x => x._id === j._id ? j : x));
    const handleJobDeleted = (id) => setJobs(prev => prev.filter(x => x._id !== id));
    socket.on("new_job", handleNewJob); socket.on("jobEdited", handleJobEdited); socket.on("jobDeleted", handleJobDeleted);
    return () => { socket.off("new_job", handleNewJob); socket.off("jobEdited", handleJobEdited); socket.off("jobDeleted", handleJobDeleted); };
  }, []);

  const handleJobSubmitSuccess = (newJob) => { setJobs(prev => [newJob, ...prev]); setShowForm(false); };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm("Delete this job posting?")) return;
    try {
      const token = localStorage.getItem("developerAuthToken");
      await axios.delete(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/jobs/${jobId}`, { headers: { Authorization: `Bearer ${token}` } });
      setJobs(jobs.filter(j => j._id !== jobId));
    } catch (err) { alert("Failed to delete job."); }
  };

  const openEditModal = (job) => {
    setEditJob(job);
    setEditForm({ jobTitle: job.jobTitle || "", jobType: job.jobType || "", location: job.location || "", salary: job.salary || "", description: job.description || "", requirements: job.requirements || "", deadline: job.deadline ? job.deadline.slice(0, 10) : "", applyLink: job.applyLink || "" });
    setEditError(null); setIsEditModalOpen(true);
  };

  const handleEditFormChange = (e) => { const { name, value } = e.target; setEditForm(p => ({ ...p, [name]: value })); };

  const handleEditFormSubmit = async (e) => {
    e.preventDefault(); setEditLoading(true); setEditError(null);
    try {
      const token = localStorage.getItem("developerAuthToken");
      await axios.put(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/jobs/${editJob._id}`, editForm, { headers: { Authorization: `Bearer ${token}` } });
      await fetchJobs(); setIsEditModalOpen(false); setEditJob(null);
    } catch { setEditError("Failed to update job."); }
    finally { setEditLoading(false); }
  };

  const JOB_TYPE_COLORS = { "Full-time": "cr-badge-blue", "Part-time": "cr-badge-purple", "Contract": "cr-badge-amber", "Internship": "cr-badge-green", "Remote": "cr-badge-gray" };

  return (
    <PageTransition locationKey={location.pathname}>
      <div className="cr-page">
        {/* Page Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#6b7280", marginBottom: "3px" }}>Career Hub</div>
            <div style={{ fontSize: "18px", fontWeight: 700, color: "#111827" }}>Job Postings</div>
          </div>
          <button onClick={() => setShowForm(!showForm)} className={`cr-btn ${showForm ? "cr-btn-secondary" : "cr-btn-primary"}`}>
            {showForm ? "Cancel" : <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Post New Job</>}
          </button>
        </div>

        {/* New Job Form */}
        {showForm && (
          <div className="cr-panel">
            <div className="cr-panel-header"><span className="cr-panel-title">New Job Posting</span></div>
            <div style={{ padding: "16px" }}><JobForm onSubmitSuccess={handleJobSubmitSuccess} /></div>
          </div>
        )}

        {/* Jobs Table */}
        <div className="cr-panel">
          <div className="cr-panel-header">
            <span className="cr-panel-title">Active Listings</span>
            {!loading && <span className="cr-badge cr-badge-blue">{jobs.length} listings</span>}
          </div>
          {loading ? (
            <div style={{ padding: "32px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading...</div>
          ) : error ? (
            <div style={{ padding: "24px", color: "#b91c1c", fontSize: "13px" }}>{error}</div>
          ) : jobs.length === 0 ? (
            <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32" style={{ margin: "0 auto 10px", display: "block", color: "#d1d5db" }}><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
              <div style={{ fontSize: "13px", fontWeight: 600 }}>No jobs posted yet</div>
            </div>
          ) : (
            <table className="cr-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Company</th>
                  <th>Type</th>
                  <th>Location</th>
                  <th>Salary</th>
                  <th>Deadline</th>
                  <th style={{ width: "80px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map(job => (
                  <tr key={job._id}>
                    <td style={{ fontWeight: 600, color: "#111827" }}>{job.jobTitle}</td>
                    <td style={{ color: "#6b7280", fontSize: "12px" }}>{job.companyName || "—"}</td>
                    <td><span className={`cr-badge ${JOB_TYPE_COLORS[job.jobType] || "cr-badge-gray"}`}>{job.jobType || "—"}</span></td>
                    <td style={{ fontSize: "12px", color: "#6b7280" }}>{job.location || "—"}</td>
                    <td style={{ fontSize: "12px", color: "#374151", fontFamily: "'JetBrains Mono', monospace" }}>{job.salary || "—"}</td>
                    <td style={{ fontSize: "11px", color: "#9ca3af", fontFamily: "'JetBrains Mono', monospace" }}>
                      {job.deadline ? new Date(job.deadline).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "4px" }}>
                        <button onClick={() => openEditModal(job)} className="cr-btn cr-btn-ghost" style={{ padding: "4px 6px" }} title="Edit">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button onClick={() => handleDeleteJob(job._id)} className="cr-btn cr-btn-ghost" style={{ padding: "4px 6px", color: "#9ca3af" }}
                          onMouseEnter={e => e.currentTarget.style.color = "#dc2626"}
                          onMouseLeave={e => e.currentTarget.style.color = "#9ca3af"} title="Delete">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Edit Modal */}
        {isEditModalOpen && (
          <div className="cr-modal-overlay" onClick={() => !editLoading && setIsEditModalOpen(false)}>
            <div className="cr-modal" onClick={e => e.stopPropagation()}>
              <div className="cr-modal-header">
                <span className="cr-modal-title">Edit Job — {editJob?.jobTitle}</span>
                <button onClick={() => setIsEditModalOpen(false)} className="cr-btn cr-btn-ghost" style={{ padding: "4px" }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <div className="cr-modal-body">
                {editError && <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderLeft: "3px solid #dc2626", padding: "8px 12px", borderRadius: "3px", fontSize: "12px", color: "#b91c1c", marginBottom: "12px" }}>{editError}</div>}
                <form id="edit-job-form" onSubmit={handleEditFormSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div><label className="cr-label">Job Title</label><input name="jobTitle" value={editForm.jobTitle} onChange={handleEditFormChange} className={inputCls} required /></div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    <div><label className="cr-label">Job Type</label><input name="jobType" value={editForm.jobType} onChange={handleEditFormChange} className={inputCls} required /></div>
                    <div><label className="cr-label">Location</label><input name="location" value={editForm.location} onChange={handleEditFormChange} className={inputCls} required /></div>
                  </div>
                  <div><label className="cr-label">Salary</label><input name="salary" value={editForm.salary} onChange={handleEditFormChange} className={inputCls} /></div>
                  <div><label className="cr-label">Description</label><textarea name="description" value={editForm.description} onChange={handleEditFormChange} className={inputCls} rows={3} style={{ resize: "vertical" }} required /></div>
                  <div><label className="cr-label">Requirements</label><textarea name="requirements" value={editForm.requirements} onChange={handleEditFormChange} className={inputCls} rows={3} style={{ resize: "vertical" }} required /></div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    <div><label className="cr-label">Deadline</label><input type="date" name="deadline" value={editForm.deadline} onChange={handleEditFormChange} className={inputCls} /></div>
                    <div><label className="cr-label">Apply Link</label><input type="url" name="applyLink" value={editForm.applyLink} onChange={handleEditFormChange} className={inputCls} /></div>
                  </div>
                </form>
              </div>
              <div className="cr-modal-footer">
                <button onClick={() => setIsEditModalOpen(false)} className="cr-btn cr-btn-secondary">Cancel</button>
                <button type="submit" form="edit-job-form" disabled={editLoading} className="cr-btn cr-btn-primary">{editLoading ? "Saving..." : "Save Changes"}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
};

export default DeveloperJobPosting;
