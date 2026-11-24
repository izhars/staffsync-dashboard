import React from "react";
import { Link } from "react-router-dom";
import { font, mono, PRIMARY } from "../designSystem";
import { GlobalStyles, GlobalStylesV2, getTheme } from "../designSystem";

export default function AuthShell({
  title,
  subtitle,
  icon,
  tone = "blue",
  isDark = false,
  children,
  footer,
}) {
  const t = getTheme(isDark);
  const c = t.colors[tone] || t.colors.blue;

  return (
    <div
      className="ds-root"
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        background: isDark
          ? "radial-gradient(1200px 600px at 20% -10%, #1e293b 0%, #0f172a 60%)"
          : "linear-gradient(135deg, #eef2ff 0%, #f9fafb 45%, #eff6ff 100%)",
        color: t.textPrimary,
      }}
    >
      <GlobalStyles />
      <GlobalStylesV2 />

      <div
        style={{
          width: "100%",
          maxWidth: 420,
          background: t.cardBg,
          border: `0.5px solid ${t.borderLight}`,
          borderRadius: 16,
          boxShadow: isDark
            ? "0 20px 60px rgba(0,0,0,0.55)"
            : "0 20px 60px rgba(15,23,42,0.10)",
          padding: 32,
          animation: "fadeUp 0.3s ease both",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <div
            style={{
              width: 64,
              height: 64,
              margin: "0 auto 14px",
              borderRadius: 16,
              background: c.bg,
              border: `0.5px solid ${c.border}`,
              color: c.text,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
            }}
          >
            {icon}
          </div>

          <div
            style={{
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: "-0.01em",
              marginBottom: 6,
            }}
          >
            {title}
          </div>

          {subtitle && (
            <div
              style={{
                fontSize: 13,
                color: t.textSecondary,
                lineHeight: 1.5,
                maxWidth: 320,
                margin: "0 auto",
              }}
            >
              {subtitle}
            </div>
          )}
        </div>

        {children}

        {footer && (
          <div
            style={{
              marginTop: 18,
              paddingTop: 16,
              borderTop: `0.5px solid ${t.borderLight}`,
              textAlign: "center",
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function AuthLink({ to, children, isDark = false }) {
  const t = getTheme(isDark);
  return (
    <Link
      to={to}
      style={{
        color: PRIMARY,
        fontWeight: 600,
        fontSize: 12.5,
        textDecoration: "none",
        fontFamily: font,
      }}
      onMouseEnter={(e) => (e.currentTarget.style.textDecoration = "underline")}
      onMouseLeave={(e) => (e.currentTarget.style.textDecoration = "none")}
    >
      {children}
    </Link>
  );
}

export function Field({ label, hint, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label
        style={{
          display: "block",
          fontSize: 11,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          color: "#9ca3af",
          marginBottom: 6,
        }}
      >
        {label}
      </label>
      {children}
      {hint && (
        <div
          style={{
            fontSize: 11,
            color: "#9ca3af",
            marginTop: 6,
            fontFamily: mono,
          }}
        >
          {hint}
        </div>
      )}
    </div>
  );
}

export function FormAlert({ tone = "red", children, style }) {
  const map = {
    red: { bg: "#FCEBEB", text: "#A32D2D", border: "#F7C1C1" },
    green: { bg: "#E1F5EE", text: "#0F6E56", border: "#A8E3D0" },
    blue: { bg: "#E6F1FB", text: "#185FA5", border: "#85B7EB" },
    amber: { bg: "#FAEEDA", text: "#854F0B", border: "#FAC775" },
  };
  const c = map[tone] || map.red;
  return (
    <div
      style={{
        background: c.bg,
        color: c.text,
        border: `0.5px solid ${c.border}`,
        borderRadius: 10,
        padding: "10px 12px",
        fontSize: 12.5,
        fontWeight: 500,
        lineHeight: 1.45,
        marginBottom: 14,
        animation: "fadeIn 0.2s ease both",
        ...style,
      }}
    >
      {children}
    </div>
  );
}