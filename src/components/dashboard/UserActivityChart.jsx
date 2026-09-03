import React, { useState, useEffect } from 'react';
import axios from "../../apis/axios";

const UserActivityChart = () => {
  const [userData, setUserData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserActivity = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("developerAuthToken");
        const res = await axios.get(`${import.meta.env.VITE_DEVELOPER_API_URL}/user-activity`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const activities = res.data.userActivities || [];
        const monthlyStats = {};
        activities.forEach(act => {
          const date = new Date(act.createdAt);
          const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
          if (!monthlyStats[monthKey]) {
            monthlyStats[monthKey] = { label: date.toLocaleString('default', { month: 'short' }), month: new Date(date.getFullYear(), date.getMonth(), 1), registrations: 0, logins: 0 };
          }
          if (act.type === 'registration') monthlyStats[monthKey].registrations++;
          if (act.type === 'login') monthlyStats[monthKey].logins++;
        });
        const chartData = Object.values(monthlyStats).sort((a, b) => a.month - b.month).slice(-6);
        setUserData(chartData);
      } catch (error) {
        console.error("Error fetching user activity data:", error);
        setUserData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchUserActivity();
  }, []);

  const maxVal = Math.max(...userData.map(d => Math.max(d.registrations, d.logins)), 1);

  return (
    <div className="cr-panel">
      <div className="cr-panel-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" width="14" height="14"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          <span className="cr-panel-title">User Activity</span>
        </div>
        <div style={{ display: "flex", gap: "12px", fontSize: "11px" }}>
          <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#6b7280" }}><span style={{ width: "10px", height: "3px", background: "#2563eb", display: "inline-block", borderRadius: "2px" }} />Registrations</span>
          <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#6b7280" }}><span style={{ width: "10px", height: "3px", background: "#16a34a", display: "inline-block", borderRadius: "2px" }} />Logins</span>
        </div>
      </div>

      <div style={{ padding: "16px" }}>
        {loading ? (
          <div style={{ height: "180px", display: "flex", alignItems: "center", justifyContent: "center", color: "#9ca3af", fontSize: "13px" }}>Loading activity data...</div>
        ) : userData.length === 0 ? (
          <div style={{ height: "180px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#9ca3af" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32" style={{ color: "#e5e7eb", marginBottom: "8px" }}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            <div style={{ fontSize: "12px", fontWeight: 600 }}>No activity data yet</div>
          </div>
        ) : (
          <>
            {/* Bar Chart */}
            <div style={{ display: "flex", alignItems: "flex-end", gap: "10px", height: "160px", marginBottom: "8px" }}>
              {userData.map((d, i) => (
                <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", height: "100%" }}>
                  <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: "3px", width: "100%" }}>
                    {/* Registrations bar */}
                    <div style={{ flex: 1, background: "#2563eb", borderRadius: "2px 2px 0 0", height: `${(d.registrations / maxVal) * 100}%`, minHeight: d.registrations > 0 ? "3px" : "0", transition: "height 0.3s" }} title={`Registrations: ${d.registrations}`} />
                    {/* Logins bar */}
                    <div style={{ flex: 1, background: "#16a34a", borderRadius: "2px 2px 0 0", height: `${(d.logins / maxVal) * 100}%`, minHeight: d.logins > 0 ? "3px" : "0", transition: "height 0.3s" }} title={`Logins: ${d.logins}`} />
                  </div>
                </div>
              ))}
            </div>
            {/* X-axis labels */}
            <div style={{ display: "flex", gap: "10px" }}>
              {userData.map((d, i) => (
                <div key={i} style={{ flex: 1, textAlign: "center", fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af", fontWeight: 600 }}>{d.label}</div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default UserActivityChart;