import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AdminContext } from "../context/AdminContext";
import {
  GlobalStyles,
  GlobalStylesV2,
  CardV2,
  Badge,
  IconChip,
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

const InputField = ({ label, type = "text", value, onChange, disabled, placeholder }) => {
  const [focused, setFocused] = useState(false);

  return (
    <div style={{ marginBottom: 18 }}>
      <label
        style={{
          display: "block",
          fontSize: 11,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          color: focused ? PRIMARY : "#9ca3af",
          marginBottom: 7,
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
          height: 42,
          fontSize: 13.5,
          background: disabled ? "#f9fafb" : "#fff",
          borderColor: focused ? PRIMARY : "#e5e7eb",
          boxShadow: focused ? `0 0 0 3px ${COLORS.blue.bg}` : "none",
          transition: "border-color 0.15s ease, box-shadow 0.15s ease",
        }}
      />
    </div>
  );
};

const Login = () => {
  const [email, setEmail] = useState(() => localStorage.getItem("lastLoginEmail") || "");
  const [password, setPassword] = useState("");
  const [organizationCode, setOrganizationCode] = useState(() => localStorage.getItem("organizationCode") || "");
  const { login, error: contextError, loading } = useContext(AdminContext);
  const [localError, setLocalError] = useState("");

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (!email || !password) {
      setLocalError("Please enter both email and password.");
      return;
    }

    if (email) localStorage.setItem("lastLoginEmail", email);
    if (organizationCode) localStorage.setItem("organizationCode", organizationCode.trim().toUpperCase());

    const success = await login(email, password, organizationCode);
    if (!success) {
      // Prefer server message from context, fallback to generic
      setLocalError(contextError || "Invalid credentials or not an admin");
    }
  };

  const error = localError || contextError;

  return (
    <>
      <GlobalStyles />
      <GlobalStylesV2 />

      <div
        className="ds-root"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
          background: "radial-gradient(circle at 20% 20%, #eef2ff 0%, #f9fafb 65%)",
        }}
      >
        <div style={{ width: "100%", maxWidth: 420 }}>
          <CardV2
            delay={50}
            style={{
              padding: "36px 32px 30px",
              borderRadius: 20,
              boxShadow:
                "0 18px 35px -12px rgba(0,0,0,0.10), 0 0 0 0.5px rgba(0,0,0,0.02)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                marginBottom: 30,
              }}
            >
              <IconChip tone="blue" size={72}>
                <AdminIcon size={34} color={COLORS.blue.text} />
              </IconChip>

              <h1
                style={{
                  fontSize: 22,
                  fontWeight: 600,
                  color: "#1a1d29",
                  letterSpacing: "-0.01em",
                  marginTop: 18,
                  marginBottom: 6,
                }}
              >
                Admin Login
              </h1>

              <p
                style={{
                  fontSize: 13,
                  color: "#6b7280",
                  fontWeight: 400,
                  lineHeight: 1.55,
                  maxWidth: 260,
                }}
              >
                Enter your credentials to access the StaffSync dashboard
              </p>

              <div style={{ marginTop: 14 }}>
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
                  gap: 10,
                  padding: "11px 14px",
                  borderRadius: 10,
                  background: COLORS.red.bg,
                  border: `0.5px solid ${COLORS.red.border}`,
                  color: COLORS.red.text,
                  fontSize: 12.5,
                  fontWeight: 500,
                  marginBottom: 20,
                  animation: "fadeUp 0.2s ease both",
                }}
              >
                <div style={{ marginTop: 1, flexShrink: 0 }}>
                  <AlertIcon size={15} color={COLORS.red.text} />
                </div>
                <span style={{ lineHeight: 1.45 }}>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <InputField
                label="Company Code (Optional for Platform Admins)"
                type="text"
                value={organizationCode}
                onChange={(e) => setOrganizationCode(e.target.value.toUpperCase())}
                disabled={loading}
                placeholder="e.g. STAFFSYNC"
              />

              <InputField
                label="Email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                placeholder="admin@staffsync.com"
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
                  height: 44,
                  fontSize: 13.5,
                  marginTop: 6,
                  borderRadius: 10,
                  gap: 8,
                }}
              >
                {loading ? (
                  <>
                    <Spinner size={16} color="rgba(255,255,255,0.35)" accent="#fff" />
                    Signing in…
                  </>
                ) : (
                  <>
                    <LoginIcon size={16} color="#fff" />
                    Sign in
                  </>
                )}
              </button>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  margin: "22px 0 6px",
                }}
              >
                <div style={{ flex: 1, height: 0.5, background: "#f3f4f6" }} />
                <span
                  style={{
                    fontSize: 10.5,
                    color: "#9ca3af",
                    fontWeight: 500,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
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
                  height: 40,
                  fontSize: 13,
                  marginTop: 8,
                  borderRadius: 10,
                  gap: 7,
                  color: PRIMARY,
                  border: "0.5px solid transparent",
                  background: "transparent",
                }}
              >
                <ResetIcon size={15} color={PRIMARY} />
                Forgot password?
              </button>
            </form>
          </CardV2>

          <p
            style={{
              textAlign: "center",
              fontSize: 11.5,
              color: "#9ca3af",
              marginTop: 20,
              fontFamily: font,
            }}
          >
            Protected by StaffSync · v2.4.1
          </p>
        </div>
      </div>
    </>
  );
};

export default Login;