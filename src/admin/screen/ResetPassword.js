import React, { useState, useEffect, useContext } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import LockResetIcon from "@mui/icons-material/LockReset";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import { AdminContext } from "../context/AdminContext";
import { getTheme, btnPrimaryV2, btnGhostV2, inputStyleV2, SpinnerV2 } from "../designSystem";
import AuthShell, { AuthLink, Field, FormAlert } from "../component/AuthShell";

function PasswordInput({ value, onChange, placeholder, disabled, isDark, autoComplete }) {
  const [show, setShow] = useState(false);
  const inputStyle = inputStyleV2(isDark);
  const t = getTheme(isDark);

  return (
    <div style={{ position: "relative" }}>
      <input
        className="ds-input"
        type={show ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        autoComplete={autoComplete || "new-password"}
        required
        style={{ ...inputStyle, paddingRight: 38 }}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        disabled={disabled}
        aria-label={show ? "Hide password" : "Show password"}
        style={{
          position: "absolute",
          right: 6,
          top: "50%",
          transform: "translateY(-50%)",
          width: 26,
          height: 26,
          borderRadius: 6,
          border: "none",
          background: "transparent",
          color: t.textSecondary,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {show ? <VisibilityOffIcon fontSize="inherit" /> : <VisibilityIcon fontSize="inherit" />}
      </button>
    </div>
  );
}

export default function ResetPassword({ isDark = false }) {
  const { resetPassword } = useContext(AdminContext);
  const navigate = useNavigate();

  const { token: pathToken } = useParams();
  const [searchParams] = useSearchParams();
  const queryToken = searchParams.get("token");
  const token = pathToken || queryToken;

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resp, setResp] = useState(null);
  const [loading, setLoading] = useState(false);

  const t = getTheme(isDark);
  const primaryBtn = btnPrimaryV2(isDark);
  const ghostBtn = btnGhostV2(isDark);

  useEffect(() => {
    if (!token) {
      setResp({
        success: false,
        message:
          "Invalid or missing reset token. Please request a new reset link.",
      });
    }
  }, [token]);

  const isSuccess = resp?.success === true;

  const submit = async (e) => {
    e.preventDefault();
    setResp(null);

    if (!token) return setResp({ success: false, message: "Missing reset token." });
    if (password.length < 6)
      return setResp({
        success: false,
        message: "Password must be at least 6 characters.",
      });
    if (password !== confirmPassword)
      return setResp({ success: false, message: "Passwords do not match." });

    setLoading(true);
    try {
      const data = await resetPassword(token, password);
      setResp(data);
      if (data?.success) {
        setTimeout(() => navigate("/login", { replace: true }), 2500);
      }
    } catch (err) {
      setResp({
        success: false,
        message: err?.message || "Unexpected error. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      isDark={isDark}
      tone={isSuccess ? "green" : "purple"}
      icon={<LockResetIcon fontSize="inherit" />}
      title={isSuccess ? "Password reset" : "Set a new password"}
      subtitle={
        isSuccess
          ? "You're all set. Redirecting you to login…"
          : "Choose a strong password you haven't used before."
      }
      footer={
        <AuthLink to="/login" isDark={isDark}>
          ← Back to login
        </AuthLink>
      }
    >
      {resp && (
        <FormAlert tone={resp.success ? "green" : "red"}>{resp.message}</FormAlert>
      )}

      {!isSuccess && token && (
        <form onSubmit={submit} noValidate>
          <Field label="New password" hint="Minimum 6 characters">
            <PasswordInput
              value={password}
              onChange={setPassword}
              placeholder="••••••••"
              disabled={loading}
              isDark={isDark}
            />
          </Field>

          <Field label="Confirm password">
            <PasswordInput
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="••••••••"
              disabled={loading}
              isDark={isDark}
            />
          </Field>

          <button
            type="submit"
            className="ds-btn-primary"
            disabled={
              loading ||
              !password ||
              !confirmPassword ||
              password !== confirmPassword
            }
            style={{
              ...primaryBtn,
              width: "100%",
              height: 40,
              fontSize: 13.5,
              marginTop: 4,
              gap: 8,
            }}
          >
            {loading && (
              <SpinnerV2 size={14} color="rgba(255,255,255,0.35)" accent="#fff" />
            )}
            {loading ? "Resetting…" : "Reset password"}
          </button>

          {isSuccess === false && password && confirmPassword && password !== confirmPassword && (
            <div
              style={{
                fontSize: 11,
                color: "#A32D2D",
                marginTop: 8,
                textAlign: "center",
              }}
            >
              Passwords do not match
            </div>
          )}
        </form>
      )}

      {!token && (
        <button
          type="button"
          onClick={() => navigate("/login", { replace: true })}
          className="ds-btn-ghost"
          style={{ ...ghostBtn, width: "100%", height: 40, marginTop: 4 }}
        >
          Go to login
        </button>
      )}
    </AuthShell>
  );
}