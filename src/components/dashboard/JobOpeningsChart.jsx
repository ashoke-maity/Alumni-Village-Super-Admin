import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from "../../apis/axios";

const COLORS = ['#2563eb', '#7c3aed', '#0891b2', '#d97706', '#16a34a', '#dc2626'];

const JobOpeningsChart = () => {
  const [jobData, setJobData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalJobs, setTotalJobs] = useState(0);
  const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE;

  useEffect(() => {
    const fetchJobData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("developerAuthToken");
        const res = await axios.get(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/jobs`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.data?.jobs) {
          const jobs = res.data.jobs;
          setTotalJobs(jobs.length);
          const map = {};
          jobs.forEach(job => { const t = job.jobType || 'Other'; map[t] = (map[t] || 0) + 1; });
          setJobData(Object.entries(map).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count));
        }
      } catch (error) { console.error("Error fetching job data:", error); }
      finally { setLoading(false); }
    };
    fetchJobData();
  }, []);

  const max = Math.max(...jobData.map(d => d.count), 1);

  return (
    <div className="cr-panel">
      <div className="cr-panel-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="2" width="14" height="14"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
          <span className="cr-panel-title">Jobs by Category</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {!loading && <span className="cr-badge cr-badge-purple">{totalJobs} total</span>}
          <Link to={`${developerRoute}/developer/dashboard/jobs`} style={{ fontSize: "11px", fontWeight: 600, color: "#2563eb", textDecoration: "none" }}>Manage →</Link>
        </div>
      </div>

      <div style={{ padding: "16px" }}>
        {loading ? (
          <div style={{ height: "180px", display: "flex", alignItems: "center", justifyContent: "center", color: "#9ca3af", fontSize: "13px" }}>Loading job data...</div>
        ) : jobData.length === 0 ? (
          <div style={{ height: "180px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#9ca3af" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32" style={{ color: "#e5e7eb", marginBottom: "8px" }}><rect x="2" y="7" width="20" height="14" rx="2"/></svg>
            <div style={{ fontSize: "12px", fontWeight: 600 }}>No jobs posted yet</div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {jobData.map((d, i) => (
              <div key={d.label}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                  <span style={{ fontSize: "12px", fontWeight: 600, color: "#374151" }}>{d.label}</span>
                  <span style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: COLORS[i % COLORS.length], fontWeight: 700 }}>{d.count}</span>
                </div>
                <div style={{ height: "6px", background: "#f3f4f6", borderRadius: "3px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(d.count / max) * 100}%`, background: COLORS[i % COLORS.length], borderRadius: "3px", transition: "width 0.4s" }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default JobOpeningsChart;