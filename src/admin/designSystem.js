import React from "react";

export const font = "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif";
export const mono = "'DM Mono', monospace";

/* ============================================================
   ORIGINAL API — DO NOT MODIFY (used across the app)
   ============================================================ */

export const COLORS = {
  blue:   { bg: "#E6F1FB", text: "#185FA5", border: "#85B7EB" },
  green:  { bg: "#E1F5EE", text: "#0F6E56", border: "#A8E3D0" },
  amber:  { bg: "#FAEEDA", text: "#854F0B", border: "#FAC775" },
  red:    { bg: "#FCEBEB", text: "#A32D2D", border: "#F7C1C1", dot: "#E24B4A" },
  purple: { bg: "#EEEDFE", text: "#3C3489", border: "#C7C4F5" },
  slate:  { bg: "#f3f4f6", text: "#6b7280", border: "#e5e7eb" },
};

export const PAGE_BG = "#f9fafb";
export const CARD_BG = "#fff";
export const PRIMARY = "#185FA5";
export const PRIMARY_HOVER = "#0C447C";

export const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=DM+Mono:wght@400;500&display=swap');
    .ds-root, .ds-root * { box-sizing: border-box; font-family: ${font}; }
    @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes shimmer { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes pulseGreen { 0% { box-shadow: 0 0 0 0 rgba(15,110,86,0.35); } 70% { box-shadow: 0 0 0 6px rgba(15,110,86,0); } 100% { box-shadow: 0 0 0 0 rgba(15,110,86,0); } }
    @keyframes pulseAmber { 0% { box-shadow: 0 0 0 0 rgba(133,79,11,0.35); } 70% { box-shadow: 0 0 0 6px rgba(133,79,11,0); } 100% { box-shadow: 0 0 0 0 rgba(133,79,11,0); } }
    .ds-btn-ghost:hover { background: #f3f4f6 !important; }
    .ds-btn-primary:hover:not(:disabled) { background: ${PRIMARY_HOVER} !important; }
    .ds-btn-ghost:disabled, .ds-btn-primary:disabled { opacity: 0.55; cursor: not-allowed; }
    .ds-metric:hover { border-color: #e5e7eb; }
    .ds-select:focus, .ds-input:focus { outline: none; border-color: ${PRIMARY} !important; }
  `}</style>
);

export const Card = ({ children, style, delay = 0, ...rest }) => (
  <div
    className="ds-metric"
    style={{
      background: CARD_BG,
      border: "0.5px solid #f3f4f6",
      borderRadius: 12,
      animation: `fadeUp 0.25s ease ${delay}ms both`,
      transition: "border-color 0.15s ease",
      ...style,
    }}
    {...rest}
  >
    {children}
  </div>
);

export const SectionLabel = ({ children, style }) => (
  <div style={{ marginBottom: 14, ...style }}>
    <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: "#9ca3af", marginBottom: 8 }}>
      {children}
    </div>
    <div style={{ borderBottom: "0.5px solid #f3f4f6" }} />
  </div>
);

export const Badge = ({ tone = "slate", dot, children }) => {
  const c = COLORS[tone] || COLORS.slate;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 9px", borderRadius: 6, fontSize: 10, fontWeight: 500,
      background: c.bg, color: c.text, border: `0.5px solid ${c.border}`, whiteSpace: "nowrap",
    }}>
      {dot && <span style={{ width: 5, height: 5, borderRadius: "50%", background: c.dot || c.text, flexShrink: 0 }} />}
      {children}
    </span>
  );
};

export const IconChip = ({ tone = "blue", size = 28, children }) => {
  const c = COLORS[tone] || COLORS.blue;
  return (
    <div style={{
      width: size, height: size, borderRadius: size >= 40 ? 11 : 8,
      background: c.bg, display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.5, flexShrink: 0,
    }}>
      {children}
    </div>
  );
};

export const InfoRow = ({ label, value, isMono, valueColor }) => (
  <div style={{
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "9px 0", borderBottom: "0.5px solid #f3f4f6",
  }}>
    <span style={{ fontSize: 11, color: "#9ca3af", fontWeight: 500 }}>{label}</span>
    <span style={{ fontSize: 12, color: valueColor || "#374151", fontWeight: 500, fontFamily: isMono ? mono : font }}>{value}</span>
  </div>
);

export const StatRow = ({ label, value, tone = "blue" }) => {
  const c = COLORS[tone] || COLORS.blue;
  return (
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "center",
      padding: "9px 0", borderBottom: "0.5px solid #f3f4f6",
    }}>
      <span style={{ fontSize: 12, color: "#6b7280", fontWeight: 500, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.text, flexShrink: 0 }} />
        {label}
      </span>
      <span style={{ fontSize: 13, color: c.text, fontWeight: 600, fontFamily: mono }}>
        {(value ?? 0).toLocaleString()}
      </span>
    </div>
  );
};

export const ProgressBar = ({ value = 0, max = 100, tone = "blue" }) => {
  const c = COLORS[tone] || COLORS.blue;
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div style={{ height: 4, background: "#f3f4f6", borderRadius: 2, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${pct}%`, background: c.text, borderRadius: 2, transition: "width 0.6s ease" }} />
    </div>
  );
};

export const btnGhost = {
  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
  height: 32, padding: "0 14px", borderRadius: 8, fontSize: 12.5, fontWeight: 500,
  background: "#fff", border: "0.5px solid #e5e7eb", color: "#374151",
  cursor: "pointer", transition: "background 0.15s ease",
};

export const btnPrimary = {
  ...btnGhost,
  background: PRIMARY, color: "#fff", fontWeight: 600, border: "0.5px solid transparent",
};

export const inputStyle = {
  width: "100%", height: 36, padding: "0 12px", borderRadius: 8,
  border: "0.5px solid #e5e7eb", background: "#fff", color: "#1a1d29",
  fontSize: 13, fontFamily: font, transition: "border-color 0.15s ease",
};

export const selectStyle = {
  ...inputStyle, width: "auto", minWidth: 130, cursor: "pointer",
};

export const Skeleton = ({ width = "100%", height = 14, style }) => (
  <div style={{ width, height, background: "#f3f4f6", borderRadius: 6, animation: "shimmer 1.4s ease infinite", ...style }} />
);

export const Spinner = ({ size = 16, color = "#e5e7eb", accent = PRIMARY }) => (
  <div style={{
    width: size, height: size, borderRadius: "50%",
    border: `2px solid ${color}`, borderTopColor: accent,
    animation: "spin 0.8s linear infinite",
  }} />
);

/* ============================================================
   NEW ADDITIVE API — dark-mode aware (V2 variants)
   Uses existing COLORS/PRIMARY/etc. Nothing above was changed.
   ============================================================ */

// Dark counterparts for the semantic palette
export const DARK_COLORS = {
  blue:   { bg: "rgba(59,130,246,0.18)", text: "#93c5fd", border: "rgba(59,130,246,0.5)" },
  green:  { bg: "rgba(16,185,129,0.18)", text: "#34d399", border: "rgba(16,185,129,0.5)" },
  amber:  { bg: "rgba(245,158,11,0.18)", text: "#fbbf24", border: "rgba(245,158,11,0.5)" },
  red:    { bg: "rgba(239,68,68,0.18)",  text: "#f87171", border: "rgba(239,68,68,0.5)", dot: "#ef4444" },
  purple: { bg: "rgba(139,92,246,0.18)", text: "#c4b5fd", border: "rgba(139,92,246,0.5)" },
  slate:  { bg: "#374151", text: "#9ca3af", border: "#4b5563" },
};

/**
 * Returns all theme tokens for the current mode.
 * Falls back to your original light constants when isDark = false.
 */
export const getTheme = (isDark = false) => ({
  // surfaces
  pageBg:        isDark ? "#0f172a" : PAGE_BG,
  cardBg:        isDark ? "#1f2937" : CARD_BG,
  // text
  textPrimary:   isDark ? "#f3f4f6" : "#1a1d29",
  textSecondary: isDark ? "#9ca3af" : "#6b7280",
  textMuted:     isDark ? "#6b7280" : "#9ca3af",
  // lines & fields
  border:        isDark ? "#374151" : "#e5e7eb",
  borderLight:   isDark ? "#334155" : "#f3f4f6",
  inputBg:       isDark ? "#374151" : "#f9fafb",
  hoverBg:       isDark ? "#374151" : "#f3f4f6",
  // brand
  primary:       PRIMARY,
  primaryHover:  PRIMARY_HOVER,
  // semantic palette
  colors:        isDark ? DARK_COLORS : COLORS,
  isDark,
});

/**
 * Extra keyframes the ChatPage needs that the original GlobalStyles
 * doesn't ship. Safe to render alongside GlobalStyles().
 */
export const GlobalStylesV2 = () => (
  <style>{`
    @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes ping { 75%, 100% { transform: scale(2); opacity: 0; } }
    @keyframes typing { 0%, 60%, 100% { transform: translateY(0); opacity: 0.4; } 30% { transform: translateY(-4px); opacity: 1; } }
    .ds-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
    .ds-scroll::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 3px; }
    .ds-scroll::-webkit-scrollbar-thumb:hover { background: #9ca3af; }
    .ds-scroll-dark::-webkit-scrollbar { width: 6px; height: 6px; }
    .ds-scroll-dark::-webkit-scrollbar-thumb { background: #4b5563; border-radius: 3px; }
  `}</style>
);

// ---- V2 component variants (theme-aware) ----

export const CardV2 = ({ children, style, delay = 0, isDark = false, ...rest }) => {
  const t = getTheme(isDark);
  return (
    <div
      className="ds-metric"
      style={{
        background: t.cardBg,
        border: `0.5px solid ${t.borderLight}`,
        borderRadius: 12,
        animation: `fadeUp 0.25s ease ${delay}ms both`,
        transition: "border-color 0.15s ease",
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
};

export const SectionLabelV2 = ({ children, style, isDark = false }) => {
  const t = getTheme(isDark);
  return (
    <div style={{ marginBottom: 14, ...style }}>
      <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: t.textMuted, marginBottom: 8 }}>
        {children}
      </div>
      <div style={{ borderBottom: `0.5px solid ${t.borderLight}` }} />
    </div>
  );
};

export const BadgeV2 = ({ tone = "slate", dot, children, isDark = false }) => {
  const t = getTheme(isDark);
  const c = t.colors[tone] || t.colors.slate;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 9px", borderRadius: 6, fontSize: 10, fontWeight: 500,
      background: c.bg, color: c.text, border: `0.5px solid ${c.border}`, whiteSpace: "nowrap",
    }}>
      {dot && <span style={{ width: 5, height: 5, borderRadius: "50%", background: c.dot || c.text, flexShrink: 0 }} />}
      {children}
    </span>
  );
};

export const IconChipV2 = ({ tone = "blue", size = 28, children, isDark = false }) => {
  const t = getTheme(isDark);
  const c = t.colors[tone] || t.colors.blue;
  return (
    <div style={{
      width: size, height: size, borderRadius: size >= 40 ? 11 : 8,
      background: c.bg, display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.5, flexShrink: 0, color: c.text,
    }}>
      {children}
    </div>
  );
};

export const InfoRowV2 = ({ label, value, isMono, valueColor, isDark = false }) => {
  const t = getTheme(isDark);
  return (
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "center",
      padding: "9px 0", borderBottom: `0.5px solid ${t.borderLight}`,
    }}>
      <span style={{ fontSize: 11, color: t.textMuted, fontWeight: 500 }}>{label}</span>
      <span style={{ fontSize: 12, color: valueColor || t.textPrimary, fontWeight: 500, fontFamily: isMono ? mono : font }}>{value}</span>
    </div>
  );
};

export const StatRowV2 = ({ label, value, tone = "blue", isDark = false }) => {
  const t = getTheme(isDark);
  const c = t.colors[tone] || t.colors.blue;
  return (
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "center",
      padding: "9px 0", borderBottom: `0.5px solid ${t.borderLight}`,
    }}>
      <span style={{ fontSize: 12, color: t.textSecondary, fontWeight: 500, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.text, flexShrink: 0 }} />
        {label}
      </span>
      <span style={{ fontSize: 13, color: c.text, fontWeight: 600, fontFamily: mono }}>
        {(value ?? 0).toLocaleString()}
      </span>
    </div>
  );
};

export const ProgressBarV2 = ({ value = 0, max = 100, tone = "blue", isDark = false }) => {
  const t = getTheme(isDark);
  const c = t.colors[tone] || t.colors.blue;
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div style={{ height: 4, background: t.borderLight, borderRadius: 2, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${pct}%`, background: c.text, borderRadius: 2, transition: "width 0.6s ease" }} />
    </div>
  );
};

export const SkeletonV2 = ({ width = "100%", height = 14, style, isDark = false }) => {
  const t = getTheme(isDark);
  return <div style={{ width, height, background: t.borderLight, borderRadius: 6, animation: "shimmer 1.4s ease infinite", ...style }} />;
};

export const SpinnerV2 = ({ size = 16, color, accent, isDark = false }) => {
  const t = getTheme(isDark);
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      border: `2px solid ${color || t.border}`, borderTopColor: accent || PRIMARY,
      animation: "spin 0.8s linear infinite",
    }} />
  );
};

// ---- V2 style builders (functions, theme-aware) ----

export const btnGhostV2 = (isDark = false) => {
  const t = getTheme(isDark);
  return {
    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
    height: 32, padding: "0 14px", borderRadius: 8, fontSize: 12.5, fontWeight: 500,
    background: t.cardBg, border: `0.5px solid ${t.border}`, color: t.textPrimary,
    cursor: "pointer", transition: "background 0.15s ease",
  };
};

export const btnPrimaryV2 = (isDark = false) => ({
  ...btnGhostV2(isDark),
  background: PRIMARY, color: "#fff", fontWeight: 600, border: "0.5px solid transparent",
});

export const inputStyleV2 = (isDark = false) => {
  const t = getTheme(isDark);
  return {
    width: "100%", height: 36, padding: "0 12px", borderRadius: 8,
    border: `0.5px solid ${t.border}`, background: t.inputBg, color: t.textPrimary,
    fontSize: 13, fontFamily: font, transition: "border-color 0.15s ease",
  };
};

export const selectStyleV2 = (isDark = false) => ({
  ...inputStyleV2(isDark), width: "auto", minWidth: 130, cursor: "pointer",
});