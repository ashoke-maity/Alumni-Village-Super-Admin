import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from "../../apis/axios";

const MONTH_COLORS = ['#2563eb', '#7c3aed', '#0891b2', '#16a34a', '#d97706', '#dc2626'];

const EventsChart = () => {
  const [eventsData, setEventsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalEvents, setTotalEvents] = useState(0);
  const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE;

  useEffect(() => {
    const fetchEventsData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("developerAuthToken");
        const res = await axios.get(`${import.meta.env.VITE_DEVELOPER_API_URL}/developer/events`, { headers: { Authorization: `Bearer ${token}` } });

        const events = res.data?.events || [];
        setTotalEvents(events.length);

        // Group by month (last 6 months)
        const now = new Date();
        const months = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          months.push({ label: d.toLocaleString('default', { month: 'short' }), year: d.getFullYear(), month: d.getMonth(), count: 0 });
        }
        events.forEach(ev => {
          const d = new Date(ev.eventDate || ev.date || ev.createdAt);
          const m = months.find(x => x.year === d.getFullYear() && x.month === d.getMonth());
          if (m) m.count++;
        });
        setEventsData(months);
      } catch (error) {
        console.error("Error fetching events data:", error);
        setEventsData([]);
      } finally { setLoading(false); }
    };
    fetchEventsData();
  }, []);

  const max = Math.max(...eventsData.map(d => d.count), 1);

  return (
    <div className="cr-panel">
      <div className="cr-panel-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#0891b2" strokeWidth="2" width="14" height="14"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <span className="cr-panel-title">Events by Month</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {!loading && <span className="cr-badge cr-badge-blue">{totalEvents} total</span>}
          <Link to={`${developerRoute}/developer/dashboard/events`} style={{ fontSize: "11px", fontWeight: 600, color: "#2563eb", textDecoration: "none" }}>Manage →</Link>
        </div>
      </div>

      <div style={{ padding: "16px" }}>
        {loading ? (
          <div style={{ height: "180px", display: "flex", alignItems: "center", justifyContent: "center", color: "#9ca3af", fontSize: "13px" }}>Loading events data...</div>
        ) : (
          <>
            {/* Bar chart */}
            <div style={{ display: "flex", alignItems: "flex-end", gap: "8px", height: "140px", marginBottom: "8px" }}>
              {eventsData.map((d, i) => (
                <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", height: "100%" }}>
                  <div style={{ flex: 1, display: "flex", alignItems: "flex-end", width: "100%" }}>
                    <div
                      style={{ width: "100%", background: MONTH_COLORS[i % MONTH_COLORS.length], borderRadius: "2px 2px 0 0", height: `${(d.count / max) * 100}%`, minHeight: d.count > 0 ? "4px" : "0", opacity: 0.85, transition: "height 0.4s" }}
                      title={`${d.label}: ${d.count} events`}
                    />
                  </div>
                  {d.count > 0 && (
                    <div style={{ fontSize: "9px", fontFamily: "'JetBrains Mono', monospace", color: MONTH_COLORS[i % MONTH_COLORS.length], fontWeight: 700 }}>{d.count}</div>
                  )}
                </div>
              ))}
            </div>
            {/* X-axis */}
            <div style={{ display: "flex", gap: "8px" }}>
              {eventsData.map((d, i) => (
                <div key={i} style={{ flex: 1, textAlign: "center", fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af", fontWeight: 600 }}>{d.label}</div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default EventsChart;