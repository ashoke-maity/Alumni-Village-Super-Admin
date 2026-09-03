import React from "react";

/**
 * Control Room KPI metric card.
 * Compact, data-dense, no fluff.
 */
const StatsCard = ({ title, value, icon, loading, trend, accentColor = "#2563eb" }) => {
  const trendUp = trend > 0;
  const trendDown = trend < 0;

  return (
    <div className="cr-metric">
      {/* Left accent stripe */}
      <div className="cr-metric-stripe" style={{ background: accentColor }} />

      <div style={{ paddingLeft: "8px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "10px" }}>
          <div className="cr-metric-label">{title}</div>
          {icon && <img src={icon} alt={title} style={{ width: "18px", height: "18px", opacity: 0.5, flexShrink: 0 }} />}
        </div>

        <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
          <div className="cr-metric-value" style={{ color: loading ? "#e5e7eb" : "#111827" }}>
            {loading ? "—" : value.toLocaleString()}
          </div>
          {(trendUp || trendDown) && (
            <span style={{
              fontSize: "11px",
              fontWeight: 700,
              color: trendUp ? "#15803d" : "#b91c1c",
              background: trendUp ? "#f0fdf4" : "#fef2f2",
              border: `1px solid ${trendUp ? "#bbf7d0" : "#fecaca"}`,
              padding: "1px 6px",
              borderRadius: "3px",
              fontFamily: "'JetBrains Mono', monospace",
            }}>
              {trendUp ? `+${trend}` : trend}
            </span>
          )}
        </div>

        {(trendUp || trendDown) && (
          <div className="cr-metric-sub" style={{ color: trendUp ? "#15803d" : "#b91c1c", marginTop: 4 }}>
            {trendUp ? "▲" : "▼"} Live update
          </div>
        )}
        {!trendUp && !trendDown && (
          <div className="cr-metric-sub">Platform total</div>
        )}
      </div>
    </div>
  );
};

export default StatsCard;