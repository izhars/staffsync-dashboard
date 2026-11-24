// src/component/PunchButton.js
import React from "react";
import { PRIMARY, PRIMARY_HOVER, COLORS, font } from "../designSystem";

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0 }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  login: ["M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4", "M10 17l5-5-5-5", "M15 12H3"],
  logout: ["M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4", "M16 17l5-5-5-5", "M21 12H9"],
};

// ─── Style maps (no CSS vars — hardcoded from designSystem) ─────────────────
const CONFIG = {
  in: {
    label: "Punch In",
    icon: Icons.login,
    bg: COLORS.green.text,
    bgHover: "#0B5744",
  },
  out: {
    label: "Punch Out",
    icon: Icons.logout,
    // 🎯 hardcoded blue from designSystem PRIMARY
    bg: PRIMARY,
    bgHover: PRIMARY_HOVER,
  },
};

// ─── Component ──────────────────────────────────────────────────────────────
const PunchButton = React.memo(({ type, onClick, disabled, loading }) => {
  const cfg = CONFIG[type] || CONFIG.in;
  const isDisabled = disabled || loading;

  return (
    <button
      className="punch-btn"
      onClick={onClick}
      disabled={isDisabled}
      style={{
        // 🎯 explicit colors — no CSS var lookup, no inheritance risk
        background: cfg.bg,
        color: "#fff",

        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        height: 40,
        padding: "0 22px",
        minWidth: 140,
        border: "none",
        borderRadius: 10,
        fontSize: 13.5,
        fontWeight: 600,
        fontFamily: font,
        boxShadow: "0 2px 8px rgba(15,23,42,0.12)",
        cursor: isDisabled ? "not-allowed" : "pointer",
        opacity: isDisabled ? 0.6 : 1,
        transition: "background 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease",
      }}
      onMouseEnter={(e) => {
        if (!isDisabled) {
          e.currentTarget.style.background = cfg.bgHover;
          e.currentTarget.style.transform = "translateY(-1px)";
          e.currentTarget.style.boxShadow = "0 6px 16px rgba(15,23,42,0.16)";
        }
      }}
      onMouseLeave={(e) => {
        if (!isDisabled) {
          e.currentTarget.style.background = cfg.bg;
          e.currentTarget.style.transform = "translateY(0)";
          e.currentTarget.style.boxShadow = "0 2px 8px rgba(15,23,42,0.12)";
        }
      }}
    >
      {loading ? (
        <>
          <span style={{
            width: 14, height: 14, borderRadius: "50%",
            border: "2px solid rgba(255,255,255,0.3)",
            borderTopColor: "#fff",
            animation: "pb-spin 0.8s linear infinite",
            display: "inline-block",
          }} />
          <span>Processing…</span>
        </>
      ) : (
        <>
          <Icon d={cfg.icon} size={16} color="#fff" />
          <span>{cfg.label}</span>
        </>
      )}

      <style>{`@keyframes pb-spin { to { transform: rotate(360deg); } }`}</style>
    </button>
  );
});

export default PunchButton;