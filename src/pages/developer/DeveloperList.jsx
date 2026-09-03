import React, { useState, useEffect } from 'react';
import axios from "../../apis/axios";
import { PageTransition } from '../../components/layout';
import { useLocation } from 'react-router-dom';

const DeveloperList = () => {
  const [developers, setDevelopers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const location = useLocation();

  useEffect(() => {
    const fetchDevelopers = async () => {
      try {
        const token = localStorage.getItem("developerAuthToken");
        const response = await axios.get(
          `${import.meta.env.VITE_DEVELOPER_API_URL}/developer/all`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (response.data.status === 1) {
          setDevelopers(response.data.developers);
        } else { setError("Failed to fetch developers"); }
      } catch (err) {
        console.error("Error fetching developers:", err);
        setError("An error occurred while fetching developers");
      } finally { setLoading(false); }
    };
    fetchDevelopers();
  }, []);

  const filtered = developers.filter(dev =>
    `${dev.FirstName} ${dev.LastName}`.toLowerCase().includes(search.toLowerCase()) ||
    (dev.Email || '').toLowerCase().includes(search.toLowerCase()) ||
    (dev.DeveloperID || '').toLowerCase().includes(search.toLowerCase())
  );

  const onlineCount = developers.filter(d => d.isOnline).length;

  return (
    <PageTransition locationKey={location.pathname}>
      <div className="cr-page">
        {/* Page Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", color: "#6b7280", marginBottom: "3px" }}>Engineering</div>
            <div style={{ fontSize: "18px", fontWeight: 700, color: "#111827" }}>Developer Team</div>
          </div>
          <div style={{ display: "flex", gap: "6px" }}>
            <span className="cr-badge cr-badge-green">{onlineCount} Online</span>
            <span className="cr-badge cr-badge-gray">{developers.length} Total</span>
          </div>
        </div>

        {/* Search + Table */}
        <div className="cr-panel">
          <div className="cr-panel-header">
            <span className="cr-panel-title">Registered Developers</span>
            <div className="cr-search" style={{ width: "260px" }}>
              <svg className="cr-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              <input
                type="text"
                className="cr-input"
                placeholder="Search by name, email, ID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div style={{ padding: "32px", textAlign: "center", color: "#9ca3af", fontSize: "13px" }}>Loading team data...</div>
          ) : error ? (
            <div style={{ padding: "24px", color: "#b91c1c", fontSize: "13px" }}>{error}</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32" style={{ margin: "0 auto 10px", display: "block", color: "#d1d5db" }}><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>
              <div style={{ fontSize: "13px", fontWeight: 600 }}>No developers found</div>
            </div>
          ) : (
            <table className="cr-table">
              <thead>
                <tr>
                  <th>Developer</th>
                  <th>ID</th>
                  <th>Email</th>
                  <th style={{ width: "80px" }}>Status</th>
                  <th style={{ width: "120px" }}>Joined</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(dev => {
                  const initials = `${dev.FirstName?.[0] || ''}${dev.LastName?.[0] || ''}`.toUpperCase();
                  const joinDate = dev.createdAt ? new Date(dev.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
                  return (
                    <tr key={dev._id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <div style={{ position: "relative", flexShrink: 0 }}>
                            {dev.ProfileImage ? (
                              <img src={dev.ProfileImage} alt={`${dev.FirstName} ${dev.LastName}`} style={{ width: "32px", height: "32px", borderRadius: "3px", objectFit: "cover" }} />
                            ) : (
                              <div style={{ width: "32px", height: "32px", borderRadius: "3px", background: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700, fontSize: "11px" }}>{initials}</div>
                            )}
                            <div style={{ position: "absolute", bottom: "-1px", right: "-1px", width: "8px", height: "8px", borderRadius: "50%", background: dev.isOnline ? "#16a34a" : "#9ca3af", border: "1.5px solid #fff" }} />
                          </div>
                          <span style={{ fontSize: "13px", fontWeight: 600, color: "#111827" }}>{dev.FirstName} {dev.LastName}</span>
                        </div>
                      </td>
                      <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#374151" }}>
                        <span style={{ background: "#f3f4f6", border: "1px solid #e5e7eb", padding: "2px 6px", borderRadius: "3px" }}>{dev.DeveloperID || '—'}</span>
                      </td>
                      <td style={{ fontSize: "12px", color: "#6b7280" }}>{dev.Email}</td>
                      <td>
                        <span className={`cr-badge ${dev.isOnline ? 'cr-badge-green' : 'cr-badge-gray'}`}>
                          {dev.isOnline ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td style={{ fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", color: "#9ca3af" }}>{joinDate}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </PageTransition>
  );
};

export default DeveloperList;
