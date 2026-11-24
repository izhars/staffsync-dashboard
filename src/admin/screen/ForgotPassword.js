import React, { useState, useContext } from "react";
import MailLockIcon from "@mui/icons-material/MailLock";
import { AdminContext } from "../context/AdminContext";
import { getTheme, btnPrimaryV2, inputStyleV2, SpinnerV2 } from "../designSystem";
import AuthShell, { AuthLink, Field, FormAlert } from "../component/AuthShell";

export default function ForgotPassword({ isDark = false }) {
  const { forgotPassword } = useContext(AdminContext);

  const [email, setEmail] = useState("");
  const [resp, setResp] = useState(null);
  const [loading, setLoading] = useState(false);

  const t = getTheme(isDark);
  const primaryBtn = btnPrimaryV2(isDark);
  const inputStyle = inputStyleV2(isDark);

  const submit = async (e) => {
    e.preventDefault();
    setResp(null);
    setLoading(true);
    try {
      const data = await forgotPassword(email.trim());
      setResp(data);
    } catch (err) {
      setResp({
        success: false,
        message: err?.message || "Something went wrong. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      isDark={isDark}
      tone="blue"
      icon={<MailLockIcon fontSize="inherit" />}
      title="Forgot password?"
      subtitle="No worries — enter your email and we'll send a reset link."
      footer={
        <>
          <span style={{ fontSize: 12, color: t.textMuted }}>
            Remembered it?{" "}
          </span>
          <AuthLink to="/login" isDark={isDark}>
            Back to login
          </AuthLink>
        </>
      }
    >
      {resp && (
        <FormAlert tone={resp.success ? "green" : "red"}>{resp.message}</FormAlert>
      )}

      <form onSubmit={submit} noValidate>
        <Field label="Email address">
          <input
            className="ds-input"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            required
            style={inputStyle}
          />
        </Field>

        <button
          type="submit"
          className="ds-btn-primary"
          disabled={loading || !email}
          style={{
            ...primaryBtn,
            width: "100%",
            height: 40,
            fontSize: 13.5,
            marginTop: 4,
            gap: 8,
          }}
        >
          {loading && <SpinnerV2 size={14} color="rgba(255,255,255,0.35)" accent="#fff" />}
          {loading ? "Sending reset link…" : "Send reset link"}
        </button>
      </form>

      {resp?.success && (
        <div
          style={{
            marginTop: 14,
            fontSize: 12,
            color: t.textMuted,
            textAlign: "center",
            lineHeight: 1.5,
          }}
        >
          Didn't receive it? Check spam, or{" "}
          <span
            onClick={() => {
              setResp(null);
              setEmail("");
            }}
            style={{ color: "#185FA5", fontWeight: 600, cursor: "pointer" }}
          >
            try again
          </span>
          .
        </div>
      )}
    </AuthShell>
  );
}