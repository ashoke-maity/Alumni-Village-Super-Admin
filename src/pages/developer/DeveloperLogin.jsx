import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "../../apis/axios";

function DeveloperLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ DeveloperID: "", Password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);
  const developerRoute = import.meta.env.VITE_DEVELOPER_ROUTE;

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.DeveloperID.trim() || !form.Password.trim()) {
      setError("Super Admin Key and password are required.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_DEVELOPER_API_URL}/developer/login`,
        { DeveloperID: form.DeveloperID, Password: form.Password }
      );
      if (res.data.status === 1) {
        localStorage.setItem("developerAuthToken", res.data.token);
        navigate(`${developerRoute}/developer/dashboard`);
      } else {
        setError(res.data.msg || "Invalid credentials.");
      }
    } catch (err) {
      setError(err.response?.data?.msg || "Authentication failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f0f2f5", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div style={{ width: "100%", maxWidth: "820px", display: "grid", gridTemplateColumns: "1fr 1fr", background: "#fff", border: "1px solid #dde1e7", borderRadius: "6px", overflow: "hidden", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}>

        {/* ── Left: Brand Panel ── */}
        <div style={{ background: "#1a1d23", padding: "48px 40px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "24px" }}>

          {/* Tech Logo */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "20px" }}>
            {/* Hexagonal tech emblem */}
            <div style={{ position: "relative", width: "90px", height: "90px" }}>
              {/* Outer ring */}
              <svg viewBox="0 0 90 90" width="90" height="90" style={{ position: "absolute", top: 0, left: 0 }}>
                <polygon
                  points="45,4 82,24 82,66 45,86 8,66 8,24"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="1.5"
                  opacity="0.4"
                />
                <polygon
                  points="45,12 74,29 74,61 45,78 16,61 16,29"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="1"
                  opacity="0.3"
                />
                {/* Inner fill */}
                <polygon
                  points="45,18 69,32 69,58 45,72 21,58 21,32"
                  fill="#1e2433"
                  stroke="#2563eb"
                  strokeWidth="1.5"
                />
                {/* Center person icon */}
                <circle cx="45" cy="36" r="8" fill="#2563eb" />
                <path d="M27 62c0-9.9 8.1-18 18-18s18 8.1 18 18" fill="#2563eb" />
              </svg>
            </div>

            {/* Name */}
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "20px", fontWeight: 800, color: "#e2e8f0", letterSpacing: "0.02em", lineHeight: 1.2 }}>
                Alumni Connect
              </div>
              <div style={{ fontSize: "11px", fontWeight: 600, color: "#2563eb", letterSpacing: "0.18em", textTransform: "uppercase", marginTop: "6px" }}>
                Control Room
              </div>
              {/* Accent line */}
              <div style={{ width: "40px", height: "2px", background: "#2563eb", margin: "10px auto 0", borderRadius: "1px" }} />
            </div>
          </div>

          {/* Subtle tagline */}
          <div style={{ fontSize: "11px", color: "#374151", textAlign: "center", lineHeight: 1.8, marginTop: "4px" }}>
            Authorised personnel only.<br />All sessions are monitored.
          </div>
        </div>

        {/* ── Right: Login Form ── */}
        <div style={{ padding: "48px 40px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ marginBottom: "30px" }}>
            <div style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#9ca3af", marginBottom: "6px" }}>
              Authentication
            </div>
            <div style={{ fontSize: "22px", fontWeight: 700, color: "#111827" }}>Sign in</div>
            <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
              Enter your credentials to access the control room.
            </div>
          </div>

          {error && (
            <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderLeft: "3px solid #dc2626", borderRadius: "4px", padding: "10px 14px", marginBottom: "18px", fontSize: "12px", color: "#b91c1c", display: "flex", alignItems: "center", gap: "8px" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div>
              <label className="cr-label">Super Admin Key</label>
              <input
                type="text"
                name="DeveloperID"
                className="cr-input"
                placeholder="Enter your super admin key"
                value={form.DeveloperID}
                onChange={handleChange}
                autoComplete="username"
                autoFocus
                required
              />
            </div>

            <div>
              <label className="cr-label">Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  name="Password"
                  className="cr-input"
                  placeholder="Enter your password"
                  value={form.Password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  style={{ paddingRight: "40px" }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#9ca3af", padding: "2px", display: "flex" }}
                  title={showPass ? "Hide password" : "Show password"}
                >
                  {showPass ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                      <line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="cr-btn cr-btn-primary"
              style={{ width: "100%", padding: "11px", justifyContent: "center", fontSize: "13px", marginTop: "6px" }}
            >
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ width: "14px", height: "14px", border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "white", borderRadius: "50%", display: "inline-block", animation: "spin 0.7s linear infinite" }} />
                  Authenticating...
                </span>
              ) : (
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                    <polyline points="10,17 15,12 10,7"/>
                    <line x1="15" y1="12" x2="3" y2="12"/>
                  </svg>
                  Access Control Room
                </span>
              )}
            </button>
          </form>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export default DeveloperLogin;
