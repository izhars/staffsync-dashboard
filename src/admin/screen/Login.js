import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AdminContext } from "../context/AdminContext";
import {
  GlobalStyles,
  GlobalStylesV2,
  Badge,
  btnPrimary,
  btnGhost,
  inputStyle,
  Spinner,
  PRIMARY,
  COLORS,
  font,
} from "../designSystem";

// ----- Inline SVG icons -----
const AdminIcon = ({ size = 28, color = PRIMARY }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z" />
    <circle cx="12" cy="11" r="3" />
    <path d="M9 20.5V19a3 3 0 013-3h0a3 3 0 013 3v1.5" />
  </svg>
);

const LoginIcon = ({ size = 18, color = "#fff" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4" />
    <polyline points="10 17 15 12 10 7" />
    <line x1="15" y1="12" x2="3" y2="12" />
  </svg>
);

const ResetIcon = ({ size = 16, color = PRIMARY }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a9 9 0 11-3-6.7" />
    <polyline points="21 3 21 9 15 9" />
  </svg>
);

const AlertIcon = ({ size = 16, color = COLORS.red.text }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

const CheckIcon = ({ size = 16, color = "#fff" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const InputField = ({ label, type = "text", value, onChange, disabled, placeholder }) => {
  const [focused, setFocused] = useState(false);

  return (
    <div style={{ marginBottom: 14 }}>
      <label
        style={{
          display: "block",
          fontSize: 10.5,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          color: focused ? PRIMARY : "#9ca3af",
          marginBottom: 6,
          transition: "color 0.15s ease",
        }}
      >
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="ds-input"
        style={{
          ...inputStyle,
          height: 40,
          fontSize: 13,
          background: disabled ? "#f9fafb" : "#fff",
          borderColor: focused ? PRIMARY : "#e5e7eb",
          boxShadow: focused ? `0 0 0 3px ${COLORS.blue.bg}` : "none",
          transition: "border-color 0.15s ease, box-shadow 0.15s ease",
        }}
      />
    </div>
  );
};

// ----- Left branding panel (compact) -----
const BrandPanel = () => {
  const features = [
    "Employees, roles & permissions",
    "Real-time attendance tracking",
    "HR analytics & reporting",
  ];

  return (
    <div
      className="login-brand-panel"
      style={{
        flex: "0 0 44%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "40px 34px",
        background: "linear-gradient(145deg, #1e3a8a 0%, #2563eb 55%, #3b82f6 100%)",
        color: "#fff",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div style={{ position: "absolute", top: -70, right: -70, width: 220, height: 220, borderRadius: "50%", background: "rgba(255,255,255,0.06)" }} />
      <div style={{ position: "absolute", bottom: -90, left: -50, width: 240, height: 240, borderRadius: "50%", background: "rgba(255,255,255,0.05)" }} />

      <div style={{ position: "relative", zIndex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 28 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 11,
              background: "rgba(255,255,255,0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <AdminIcon size={22} color="#fff" />
          </div>
          <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.01em" }}>StaffSync</span>
        </div>

        <h1 style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3, letterSpacing: "-0.02em", margin: 0, marginBottom: 12 }}>
          Your workforce,
          <br />
          beautifully in sync.
        </h1>

        <p style={{ fontSize: 13, lineHeight: 1.6, color: "rgba(255,255,255,0.82)", maxWidth: 300, margin: 0, marginBottom: 26 }}>
          One secure platform for admins, HR, and employees.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
          {features.map((text) => (
            <div key={text} style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <div
                style={{
                  width: 19,
                  height: 19,
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.16)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <CheckIcon size={10} color="#fff" />
              </div>
              <span style={{ fontSize: 12.5, color: "rgba(255,255,255,0.9)" }}>{text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const Login = () => {
  const [identifier, setIdentifier] = useState(
    () => localStorage.getItem("lastLoginIdentifier") || localStorage.getItem("lastLoginEmail") || ""
  );
  const [password, setPassword] = useState("");
  const [organizationCode, setOrganizationCode] = useState(() => localStorage.getItem("organizationCode") || "");
  const { login, error: contextError, loading } = useContext(AdminContext);
  const [localError, setLocalError] = useState("");

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    const trimmedId = identifier.trim();
    if (!trimmedId || !password) {
      setLocalError("Please enter your Email / Employee ID and password.");
      return;
    }

    localStorage.setItem("lastLoginIdentifier", trimmedId);
    if (organizationCode) localStorage.setItem("organizationCode", organizationCode.trim().toUpperCase());

    await login(trimmedId, password, organizationCode);
  };

  const error = localError || contextError;

  return (
    <>
      <GlobalStyles />
      <GlobalStylesV2 />

      <style>{`
        .login-split {
          display: flex;
          width: 100%;
          max-width: 720px;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 20px 45px -14px rgba(0,0,0,0.15), 0 0 0 0.5px rgba(0,0,0,0.03);
          background: #fff;
        }
        .login-form-panel {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 34px 32px;
        }
        @media (max-width: 720px) {
          .login-split {
            flex-direction: column;
            max-width: 400px;
          }
          .login-brand-panel {
            display: none !important;
          }
          .login-form-panel {
            padding: 28px 24px;
          }
        }
      `}</style>

      <div
        className="ds-root"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16,
          background: "radial-gradient(circle at 20% 20%, #eef2ff 0%, #f9fafb 65%)",
        }}
      >
        <div className="login-split">
          {/* LEFT — Branding */}
          <BrandPanel />

          {/* RIGHT — Login form */}
          <div className="login-form-panel">
            <div style={{ marginBottom: 20 }}>
              <h2 style={{ fontSize: 19, fontWeight: 600, color: "#1a1d29", letterSpacing: "-0.01em", margin: 0, marginBottom: 5 }}>
                Welcome back
              </h2>
              <p style={{ fontSize: 12.5, color: "#6b7280", margin: 0, lineHeight: 1.5 }}>
                Admins &amp; HR use Email · Employees use Employee ID.
              </p>
              <div style={{ marginTop: 12 }}>
                <Badge tone="blue" dot>
                  Secure access
                </Badge>
              </div>
            </div>

            {error && (
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 9,
                  padding: "10px 12px",
                  borderRadius: 9,
                  background: COLORS.red.bg,
                  border: `0.5px solid ${COLORS.red.border}`,
                  color: COLORS.red.text,
                  fontSize: 12,
                  fontWeight: 500,
                  marginBottom: 16,
                }}
              >
                <div style={{ marginTop: 1, flexShrink: 0 }}>
                  <AlertIcon size={14} color={COLORS.red.text} />
                </div>
                <span style={{ lineHeight: 1.45 }}>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <InputField
                label="Company Code (Optional)"
                type="text"
                value={organizationCode}
                onChange={(e) => setOrganizationCode(e.target.value.toUpperCase())}
                disabled={loading}
                placeholder="e.g. STAFFSYNC"
              />

              <InputField
                label="Email or Employee ID"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                disabled={loading}
                placeholder="admin@staffsync.com or EMP001"
              />

              <InputField
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                placeholder="••••••••"
              />

              <button
                type="submit"
                disabled={loading}
                className="ds-btn-primary"
                style={{
                  ...btnPrimary,
                  width: "100%",
                  height: 42,
                  fontSize: 13,
                  marginTop: 4,
                  borderRadius: 9,
                  gap: 8,
                }}
              >
                {loading ? (
                  <>
                    <Spinner size={15} color="rgba(255,255,255,0.35)" accent="#fff" />
                    Signing in…
                  </>
                ) : (
                  <>
                    <LoginIcon size={15} color="#fff" />
                    Sign in
                  </>
                )}
              </button>

              <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "18px 0 4px" }}>
                <div style={{ flex: 1, height: 0.5, background: "#f3f4f6" }} />
                <span style={{ fontSize: 10, color: "#9ca3af", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  or
                </span>
                <div style={{ flex: 1, height: 0.5, background: "#f3f4f6" }} />
              </div>

              <button
                type="button"
                onClick={() => navigate("/forgot-password")}
                disabled={loading}
                className="ds-btn-ghost"
                style={{
                  ...btnGhost,
                  width: "100%",
                  height: 38,
                  fontSize: 12.5,
                  marginTop: 6,
                  borderRadius: 9,
                  gap: 6,
                  color: PRIMARY,
                  border: "0.5px solid transparent",
                  background: "transparent",
                }}
              >
                <ResetIcon size={14} color={PRIMARY} />
                Forgot password?
              </button>
            </form>

            <p style={{ textAlign: "center", fontSize: 11, color: "#9ca3af", marginTop: 18, fontFamily: font }}>
              Protected by StaffSync · v2.4.1
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default Login;