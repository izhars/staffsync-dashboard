// src/pages/EmailManagement.jsx
import React, { useState, useEffect, useCallback, useRef, useMemo, useContext } from "react";
import emailApi from "../api/EmailServiceApi";
import { AdminContext } from "../context/AdminContext";
import {
  GlobalStyles,
  Card,
  SectionLabel,
  Badge,
  IconChip,
  StatRow,
  Spinner,
  PAGE_BG,
  CARD_BG,
  PRIMARY,
  COLORS,
  font,
  mono,
  btnGhost,
  btnPrimary,
  inputStyle,
  selectStyle,
} from "../designSystem";

/* ============================================================
 * HOOKS
 * ============================================================ */
function useToast() {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const show = useCallback((message, type = "info", duration = 4000) => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), duration);
  }, []);

  const remove = useCallback(
    (id) => setToasts((prev) => prev.filter((t) => t.id !== id)),
    []
  );

  return useMemo(
    () => ({
      toasts,
      remove,
      success: (m) => show(m, "success"),
      error: (m) => show(m, "error"),
      info: (m) => show(m, "info"),
    }),
    [toasts, remove, show]
  );
}

/* ============================================================
 * SHARED UI (tokens from designSystem)
 * ============================================================ */
const ToastList = ({ toasts, onClose }) => {
  const toneMap = {
    success: COLORS.green,
    error: COLORS.red,
    info: COLORS.blue,
  };
  const iconMap = { success: "✅", error: "❌", info: "ℹ️" };

  if (!toasts.length) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 20,
        right: 20,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        maxWidth: 380,
        fontFamily: font,
      }}
    >
      {toasts.map((t) => {
        const c = toneMap[t.type] || toneMap.info;
        return (
          <div
            key={t.id}
            onClick={() => onClose(t.id)}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              padding: "12px 14px",
              borderRadius: 10,
              background: CARD_BG,
              border: `0.5px solid ${c.border}`,
              borderLeft: `3px solid ${c.text}`,
              boxShadow: "0 8px 24px rgba(15,23,42,0.10)",
              fontSize: 13,
              cursor: "pointer",
              animation: "fadeUp 0.2s ease",
            }}
          >
            <span style={{ fontSize: 15, lineHeight: 1 }}>{iconMap[t.type]}</span>
            <span style={{ flex: 1, color: "#374151", fontWeight: 500 }}>{t.message}</span>
            <span style={{ color: "#9ca3af", fontSize: 15, lineHeight: 1 }}>×</span>
          </div>
        );
      })}
    </div>
  );
};

/** Page-level sub-section header used inside each tab */
const SubHeading = ({ children, style }) => (
  <div
    style={{
      fontSize: 11,
      fontWeight: 600,
      textTransform: "uppercase",
      letterSpacing: "0.08em",
      color: "#9ca3af",
      marginBottom: 10,
      ...style,
    }}
  >
    {children}
  </div>
);

const ResultBox = ({ result }) => {
  if (!result) return null;
  const ok = result.type === "success";
  const c = ok ? COLORS.green : COLORS.red;
  return (
    <div
      style={{
        marginTop: 14,
        padding: "12px 14px",
        borderRadius: 10,
        background: c.bg,
        border: `0.5px solid ${c.border}`,
        color: c.text,
        fontSize: 12.5,
        lineHeight: 1.55,
        animation: "fadeUp 0.2s ease",
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 4 }}>
        {ok ? "✅ Success" : "❌ Error"}
      </div>
      <div>{result.message}</div>
      {result.details && (
        <pre
          style={{
            background: "rgba(0,0,0,0.04)",
            padding: 8,
            borderRadius: 6,
            overflowX: "auto",
            fontSize: 11.5,
            margin: "8px 0 0",
            fontFamily: mono,
          }}
        >
          {JSON.stringify(result.details, null, 2)}
        </pre>
      )}
    </div>
  );
};

/** Chips input used by Announcement + Bulk tabs */
const EmailChips = ({
  values,
  draft,
  setDraft,
  onAdd,
  onRemove,
  onBackspace,
  onPaste,
  placeholder,
  help,
}) => {
  const handleKey = (e) => {
    if (e.key === "Enter" || e.key === "," || e.key === " ") {
      e.preventDefault();
      onAdd();
    } else if (e.key === "Backspace" && !draft && values.length) {
      onBackspace();
    }
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 6,
          padding: 8,
          border: "0.5px solid #e5e7eb",
          borderRadius: 8,
          background: "#f9fafb",
          minHeight: 42,
          alignItems: "center",
        }}
      >
        {values.map((r) => (
          <span
            key={r}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: COLORS.blue.bg,
              color: COLORS.blue.text,
              border: `0.5px solid ${COLORS.blue.border}`,
              padding: "3px 9px",
              borderRadius: 20,
              fontSize: 11.5,
              fontWeight: 500,
              fontFamily: mono,
            }}
          >
            {r}
            <button
              type="button"
              onClick={() => onRemove(r)}
              style={{
                background: "none",
                border: "none",
                color: COLORS.blue.text,
                cursor: "pointer",
                fontSize: 14,
                lineHeight: 1,
                padding: 0,
              }}
            >
              ×
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKey}
          onBlur={onAdd}
          onPaste={onPaste}
          placeholder={placeholder}
          type="email"
          style={{
            flex: 1,
            minWidth: 140,
            border: "none",
            background: "transparent",
            outline: "none",
            fontSize: 12.5,
            fontFamily: font,
            padding: 4,
            color: "#1a1d29",
          }}
        />
      </div>
      <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 5 }}>{help}</div>
    </div>
  );
};

/** Quick recipient picker for Office / Site / Department / Individual Employees */
function RecipientQuickPicker({ recipientData, selectedEmails, onAddEmails, onClear }) {
  const { employees = [], departments = [] } = recipientData || {};
  const [selectedDept, setSelectedDept] = useState("");
  const [empSearch, setEmpSearch] = useState("");

  if (!employees.length) return null;

  const addGroup = (filterFn) => {
    const matched = employees.filter(filterFn).map((e) => e.email);
    onAddEmails(matched);
  };

  const filteredEmps = empSearch.trim()
    ? employees.filter((e) => {
        const q = empSearch.trim().toLowerCase();
        return (
          e.name.toLowerCase().includes(q) ||
          e.employeeId.toLowerCase().includes(q) ||
          e.email.toLowerCase().includes(q)
        );
      })
    : [];

  return (
    <div
      style={{
        marginBottom: 10,
        padding: 10,
        borderRadius: 10,
        background: "#f8fafc",
        border: "0.5px solid #e2e8f0",
        display: "grid",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: "#64748b", marginRight: 4 }}>
          Quick Add:
        </span>
        <button
          type="button"
          className="ds-btn-ghost"
          style={{ ...btnGhost, height: 28, padding: "0 10px", fontSize: 11.5 }}
          onClick={() => addGroup((e) => e.employeeType === "office")}
        >
          + All Office ({employees.filter((e) => e.employeeType === "office").length})
        </button>
        <button
          type="button"
          className="ds-btn-ghost"
          style={{ ...btnGhost, height: 28, padding: "0 10px", fontSize: 11.5 }}
          onClick={() => addGroup((e) => e.employeeType === "site")}
        >
          + All Site ({employees.filter((e) => e.employeeType === "site").length})
        </button>
        <button
          type="button"
          className="ds-btn-ghost"
          style={{ ...btnGhost, height: 28, padding: "0 10px", fontSize: 11.5 }}
          onClick={() => addGroup(() => true)}
        >
          + All Employees ({employees.length})
        </button>

        {departments.length > 0 && (
          <select
            value={selectedDept}
            onChange={(e) => {
              const deptId = e.target.value;
              setSelectedDept("");
              if (deptId) addGroup((emp) => emp.departmentId === deptId);
            }}
            style={{ ...selectStyle, height: 28, fontSize: 11.5, padding: "0 8px", width: "auto" }}
          >
            <option value="">+ Add Department...</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        )}

        {selectedEmails.length > 0 && (
          <button
            type="button"
            className="ds-btn-ghost"
            style={{
              ...btnGhost,
              height: 28,
              padding: "0 10px",
              fontSize: 11.5,
              color: COLORS.red.text,
              marginLeft: "auto",
            }}
            onClick={onClear}
          >
            Clear ({selectedEmails.length})
          </button>
        )}
      </div>

      <div>
        <input
          type="text"
          value={empSearch}
          onChange={(e) => setEmpSearch(e.target.value)}
          placeholder="Search employee by name, ID, or email to add..."
          style={{ ...inputStyle, height: 32, fontSize: 12 }}
        />
        {filteredEmps.length > 0 && (
          <div
            style={{
              marginTop: 4,
              maxHeight: 140,
              overflowY: "auto",
              background: "#fff",
              border: "0.5px solid #e2e8f0",
              borderRadius: 8,
            }}
          >
            {filteredEmps.slice(0, 12).map((emp) => (
              <button
                key={emp._id}
                type="button"
                onClick={() => {
                  onAddEmails([emp.email]);
                  setEmpSearch("");
                }}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: "6px 10px",
                  border: "none",
                  borderBottom: "0.5px solid #f1f5f9",
                  background: selectedEmails.includes(emp.email) ? "#f0fdf4" : "#fff",
                  cursor: "pointer",
                  fontSize: 12,
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>
                  <strong>{emp.name}</strong> ({emp.employeeId})
                </span>
                <span style={{ color: "#64748b", fontFamily: mono }}>{emp.email}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
 * TAB COMPONENTS
 * ============================================================ */

/* ---- Stats ---- */
function StatsTab({ toast }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await emailApi.getStats();
      setStats(data.data || data);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleVerify = async () => {
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await emailApi.verifyConfig();
      setVerifyResult({
        type: "success",
        message: res.message || "Email service is configured correctly",
      });
      toast.success("Configuration verified");
      load();
    } catch (e) {
      setVerifyResult({ type: "error", message: e.message });
      toast.error(e.message);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Card style={{ padding: 20 }}>
      <SubHeading>Service health</SubHeading>

      {loading ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            padding: 40,
            color: "#6b7280",
            fontSize: 13,
          }}
        >
          <Spinner size={16} /> Loading stats…
        </div>
      ) : stats ? (
        <>
          {/* Pills row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 12,
              marginBottom: 18,
            }}
          >
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                background: "#fafbfc",
                border: "0.5px solid #f3f4f6",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#9ca3af",
                  marginBottom: 8,
                }}
              >
                Connection
              </div>
              <Badge tone={stats.isConnected ? "green" : "red"} dot>
                {stats.isConnected ? "Connected" : "Disconnected"}
              </Badge>
            </div>
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                background: "#fafbfc",
                border: "0.5px solid #f3f4f6",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#9ca3af",
                  marginBottom: 8,
                }}
              >
                Cached templates
              </div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 700,
                  color: COLORS.green.text,
                  fontFamily: mono,
                  lineHeight: 1,
                }}
              >
                {stats.cachedTemplates ?? 0}
              </div>
            </div>
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                background: "#fafbfc",
                border: "0.5px solid #f3f4f6",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#9ca3af",
                  marginBottom: 8,
                }}
              >
                Partials loaded
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: "#1a1d29",
                }}
              >
                {stats.partialsLoaded ? "Yes" : "No"}
              </div>
            </div>
          </div>

          {/* Detail rows */}
          <SubHeading>Configuration</SubHeading>
          <StatRow label="Email host" value={stats.emailHost || "—"} tone="blue" />
          <StatRow label="Email user" value={stats.emailUser || "—"} tone="blue" />
          {stats.error && (
            <div
              style={{
                marginTop: 12,
                padding: "10px 12px",
                background: COLORS.red.bg,
                border: `0.5px solid ${COLORS.red.border}`,
                color: COLORS.red.text,
                borderRadius: 8,
                fontSize: 12,
              }}
            >
              <strong>Error:</strong> {stats.error}
            </div>
          )}

          <div style={{ display: "flex", gap: 8, marginTop: 18, flexWrap: "wrap" }}>
            <button
              className="ds-btn-primary"
              style={btnPrimary}
              onClick={handleVerify}
              disabled={verifying}
            >
              {verifying ? (
                <>
                  <Spinner size={12} color="rgba(255,255,255,0.4)" accent="#fff" />{" "}
                  Verifying…
                </>
              ) : (
                <>🔍 Verify configuration</>
              )}
            </button>
            <button
              className="ds-btn-ghost"
              style={btnGhost}
              onClick={load}
              disabled={loading}
            >
              🔄 Refresh
            </button>
          </div>

          <ResultBox result={verifyResult} />
        </>
      ) : (
        <div style={{ padding: 40, textAlign: "center", color: "#9ca3af", fontSize: 13 }}>
          No stats available.
        </div>
      )}
    </Card>
  );
}

/* ---- Test Email ---- */
function TestTab({ toast }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!email) return toast.error("Email is required");
    setLoading(true);
    setResult(null);
    try {
      const res = await emailApi.sendTestEmail(email);
      setResult({
        type: "success",
        message: res.message || "Test email sent!",
        details: res.messageId ? { messageId: res.messageId } : null,
      });
      toast.success("Test email sent");
    } catch (e) {
      setResult({ type: "error", message: e.message });
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card style={{ padding: 20 }}>
      <SubHeading>Recipient</SubHeading>
      <form onSubmit={submit}>
        <div style={{ marginBottom: 14 }}>
          <label
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 600,
              color: "#374151",
              marginBottom: 6,
            }}
          >
            Email address <span style={{ color: COLORS.red.text }}>*</span>
          </label>
          <input
            className="ds-input"
            style={inputStyle}
            type="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 5 }}>
            A test template will be rendered and sent via your configured SMTP.
          </div>
        </div>

        <button
          className="ds-btn-primary"
          style={btnPrimary}
          disabled={loading}
        >
          {loading ? (
            <>
              <Spinner size={12} color="rgba(255,255,255,0.4)" accent="#fff" />{" "}
              Sending…
            </>
          ) : (
            <>✉️ Send test email</>
          )}
        </button>
      </form>

      <ResultBox result={result} />
    </Card>
  );
}

/* ---- Announcement ---- */
function AnnouncementTab({ toast, recipientData }) {
  const [recipients, setRecipients] = useState([]);
  const [draft, setDraft] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState("normal");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const addRecipient = () => {
    const val = draft.trim().replace(/,$/, "");
    if (!val) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val))
      return toast.error(`Invalid email: ${val}`);
    if (recipients.includes(val)) return toast.info("Already added");
    setRecipients((r) => [...r, val]);
    setDraft("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!recipients.length) return toast.error("Add at least one recipient");
    if (!title.trim()) return toast.error("Title is required");
    if (!message.trim()) return toast.error("Message is required");
    setLoading(true);
    setResult(null);
    try {
      const res = await emailApi.sendAnnouncement({
        recipients,
        title: title.trim(),
        message: message.trim(),
        priority,
      });
      setResult({
        type: "success",
        message: res.message || "Announcement sent",
        details: res.stats,
      });
      toast.success("Announcement dispatched");
      setTitle("");
      setMessage("");
      setRecipients([]);
      setDraft("");
    } catch (e) {
      setResult({ type: "error", message: e.message });
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const priorityTone =
    priority === "high" ? COLORS.red : priority === "low" ? COLORS.slate : COLORS.blue;

  return (
    <Card style={{ padding: 20 }}>
      <form onSubmit={submit}>
        <SubHeading>Recipients</SubHeading>
        <RecipientQuickPicker
          recipientData={recipientData}
          selectedEmails={recipients}
          onAddEmails={(list) =>
            setRecipients((prev) => Array.from(new Set([...prev, ...list])))
          }
          onClear={() => setRecipients([])}
        />
        <EmailChips
          values={recipients}
          draft={draft}
          setDraft={setDraft}
          onAdd={addRecipient}
          onRemove={(r) => setRecipients((x) => x.filter((i) => i !== r))}
          onBackspace={() => setRecipients((r) => r.slice(0, -1))}
          placeholder="Type email and press Enter"
          help={`${recipients.length} recipient(s) added`}
        />

        <div style={{ height: 16 }} />

        <SubHeading>Content</SubHeading>
        <div style={{ marginBottom: 12 }}>
          <label
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 600,
              color: "#374151",
              marginBottom: 6,
            }}
          >
            Title <span style={{ color: COLORS.red.text }}>*</span>
          </label>
          <input
            className="ds-input"
            style={inputStyle}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Important update"
            required
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 600,
              color: "#374151",
              marginBottom: 6,
            }}
          >
            Message <span style={{ color: COLORS.red.text }}>*</span>
          </label>
          <textarea
            className="ds-input"
            style={{
              ...inputStyle,
              height: 110,
              resize: "vertical",
              padding: "8px 12px",
              fontFamily: mono,
              fontSize: 12.5,
            }}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write the announcement…"
            required
          />
        </div>

        <SubHeading>Priority</SubHeading>
        <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
          {["low", "normal", "high"].map((p) => {
            const c =
              p === "high"
                ? COLORS.red
                : p === "low"
                ? COLORS.slate
                : COLORS.blue;
            const active = priority === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                style={{
                  flex: 1,
                  padding: "9px 10px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  textTransform: "capitalize",
                  background: active ? c.bg : "#fff",
                  color: active ? c.text : "#6b7280",
                  border: `0.5px solid ${active ? c.border : "#e5e7eb"}`,
                  transition: "all 0.15s ease",
                }}
              >
                {p}
              </button>
            );
          })}
        </div>

        <button
          className="ds-btn-primary"
          style={btnPrimary}
          disabled={loading}
        >
          {loading ? (
            <>
              <Spinner size={12} color="rgba(255,255,255,0.4)" accent="#fff" />{" "}
              Sending…
            </>
          ) : (
            <>📤 Send announcement</>
          )}
        </button>
      </form>

      <ResultBox result={result} />
    </Card>
  );
}

/* ---- Bulk Email ---- */
function BulkTab({ toast, recipientData }) {
  const [emails, setEmails] = useState([]);
  const [draft, setDraft] = useState("");
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [opts, setOpts] = useState({
    batchSize: 10,
    delay: 1000,
    maxRetries: 3,
    retryDelay: 2000,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const addEmail = () => {
    const val = draft.trim().replace(/,$/, "");
    if (!val) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val))
      return toast.error(`Invalid email: ${val}`);
    if (emails.includes(val)) return toast.info("Already added");
    setEmails((r) => [...r, val]);
    setDraft("");
  };

  const pasteBulk = (e) => {
    const text = e.clipboardData.getData("text");
    if (!text) return;
    const parts = text.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
    if (parts.length > 1) {
      e.preventDefault();
      const valid = parts.filter((p) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p));
      const merged = Array.from(new Set([...emails, ...valid]));
      setEmails(merged);
      if (valid.length < parts.length)
        toast.info(
          `Added ${valid.length}, skipped ${parts.length - valid.length} invalid`
        );
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!emails.length) return toast.error("Add at least one recipient");
    if (!subject.trim()) return toast.error("Subject is required");
    if (!html.trim()) return toast.error("HTML content is required");
    setLoading(true);
    setResult(null);
    try {
      const res = await emailApi.sendBulkEmail({
        emails,
        subject: subject.trim(),
        html,
        options: opts,
      });
      setResult({
        type: "success",
        message: res.message || "Bulk email sent",
        details: res.stats,
      });
      toast.success("Bulk email dispatched");
    } catch (e) {
      setResult({ type: "error", message: e.message });
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const stats = result?.details;
  const pct = stats ? parseFloat(stats.percentage) : 0;
  const barTone = pct >= 90 ? COLORS.green : pct >= 50 ? COLORS.blue : COLORS.amber;

  return (
    <Card style={{ padding: 20 }}>
      <form onSubmit={submit}>
        <SubHeading>Recipients</SubHeading>
        <RecipientQuickPicker
          recipientData={recipientData}
          selectedEmails={emails}
          onAddEmails={(list) =>
            setEmails((prev) => Array.from(new Set([...prev, ...list])))
          }
          onClear={() => setEmails([])}
        />
        <EmailChips
          values={emails}
          draft={draft}
          setDraft={setDraft}
          onAdd={addEmail}
          onRemove={(r) => setEmails((x) => x.filter((i) => i !== r))}
          onBackspace={() => setEmails((r) => r.slice(0, -1))}
          onPaste={pasteBulk}
          placeholder="Type or paste emails, press Enter"
          help={`${emails.length} recipient(s) · paste comma/space separated to add many`}
        />

        <div style={{ height: 16 }} />

        <SubHeading>Message</SubHeading>
        <div style={{ marginBottom: 12 }}>
          <label
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 600,
              color: "#374151",
              marginBottom: 6,
            }}
          >
            Subject <span style={{ color: COLORS.red.text }}>*</span>
          </label>
          <input
            className="ds-input"
            style={inputStyle}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Email subject"
            required
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 600,
              color: "#374151",
              marginBottom: 6,
            }}
          >
            HTML content <span style={{ color: COLORS.red.text }}>*</span>
          </label>
          <textarea
            className="ds-input"
            style={{
              ...inputStyle,
              height: 130,
              resize: "vertical",
              padding: "8px 12px",
              fontFamily: mono,
              fontSize: 12.5,
            }}
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            placeholder="<h1>Hello</h1><p>...</p>"
            required
          />
        </div>

        <button
          type="button"
          className="ds-btn-ghost"
          style={{ ...btnGhost, marginBottom: 14 }}
          onClick={() => setShowAdvanced((s) => !s)}
        >
          {showAdvanced ? "− Hide advanced" : "+ Advanced options"}
        </button>

        {showAdvanced && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
              marginBottom: 14,
            }}
          >
            {[
              { k: "batchSize", label: "Batch size", min: 1 },
              { k: "delay", label: "Delay (ms)", min: 0 },
              { k: "maxRetries", label: "Max retries", min: 0 },
              { k: "retryDelay", label: "Retry delay (ms)", min: 0 },
            ].map(({ k, label, min }) => (
              <div key={k}>
                <label
                  style={{
                    display: "block",
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: "#374151",
                    marginBottom: 5,
                  }}
                >
                  {label}
                </label>
                <input
                  className="ds-input"
                  style={inputStyle}
                  type="number"
                  min={min}
                  value={opts[k]}
                  onChange={(e) => setOpts({ ...opts, [k]: +e.target.value })}
                />
              </div>
            ))}
          </div>
        )}

        <button
          className="ds-btn-primary"
          style={btnPrimary}
          disabled={loading}
        >
          {loading ? (
            <>
              <Spinner size={12} color="rgba(255,255,255,0.4)" accent="#fff" />{" "}
              Sending…
            </>
          ) : (
            <>🚀 Send bulk email</>
          )}
        </button>
      </form>

      {stats && (
        <div style={{ marginTop: 20 }}>
          <SectionLabel>Delivery report</SectionLabel>
          <StatRow label="Total" value={stats.total} tone="blue" />
          <StatRow label="Success" value={stats.success} tone="green" />
          <StatRow label="Failed" value={stats.failed} tone="red" />
          <StatRow label="Success rate" value={`${stats.percentage}%`} tone="purple" />

          <div
            style={{
              height: 6,
              background: "#f3f4f6",
              borderRadius: 4,
              overflow: "hidden",
              marginTop: 12,
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${pct}%`,
                background: barTone.text,
                borderRadius: 4,
                transition: "width 0.4s ease",
              }}
            />
          </div>

          {stats.failedEmails?.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <SubHeading>Failed recipients</SubHeading>
              {stats.failedEmails.map((f, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "8px 10px",
                    background: "#fafbfc",
                    border: "0.5px solid #f3f4f6",
                    borderRadius: 6,
                    fontSize: 11.5,
                    fontFamily: mono,
                    marginBottom: 6,
                  }}
                >
                  <span style={{ color: "#374151" }}>{f.email}</span>
                  <span style={{ color: COLORS.red.text }}>{f.error}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ResultBox result={result && !stats ? result : null} />
    </Card>
  );
}

/* ---- Custom Email ---- */
function CustomTab({ toast }) {
  const [form, setForm] = useState({ to: "", subject: "", html: "", text: "" });
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState("html");

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const addAttachment = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("File too large (max 5MB)");
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result).split(",")[1];
      setAttachments((a) => [
        ...a,
        {
          filename: file.name,
          content: base64,
          contentType: file.type || "application/octet-stream",
        },
      ]);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.to.trim()) return toast.error("Recipient is required");
    if (!form.subject.trim()) return toast.error("Subject is required");
    if (mode === "html" && !form.html.trim())
      return toast.error("HTML content is required");
    if (mode === "text" && !form.text.trim())
      return toast.error("Text content is required");
    setLoading(true);
    setResult(null);
    try {
      const res = await emailApi.sendCustomEmail({
        to: form.to.trim(),
        subject: form.subject.trim(),
        html: mode === "html" ? form.html : undefined,
        text: form.text || undefined,
        attachments,
      });
      setResult({
        type: "success",
        message: res.message || "Email sent",
        details: res.messageId ? { messageId: res.messageId } : null,
      });
      toast.success("Email sent");
    } catch (e) {
      setResult({ type: "error", message: e.message });
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card style={{ padding: 20 }}>
      <form onSubmit={submit}>
        <SubHeading>Recipient</SubHeading>
        <div style={{ marginBottom: 12 }}>
          <label
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 600,
              color: "#374151",
              marginBottom: 6,
            }}
          >
            To <span style={{ color: COLORS.red.text }}>*</span>
          </label>
          <input
            className="ds-input"
            style={inputStyle}
            type="email"
            value={form.to}
            onChange={update("to")}
            placeholder="recipient@company.com"
            required
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 600,
              color: "#374151",
              marginBottom: 6,
            }}
          >
            Subject <span style={{ color: COLORS.red.text }}>*</span>
          </label>
          <input
            className="ds-input"
            style={inputStyle}
            value={form.subject}
            onChange={update("subject")}
            placeholder="Email subject"
            required
          />
        </div>

        <SubHeading>Body</SubHeading>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          {["html", "text"].map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                style={{
                  flex: 1,
                  padding: "9px 10px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  background: active ? COLORS.blue.bg : "#fff",
                  color: active ? COLORS.blue.text : "#6b7280",
                  border: `0.5px solid ${active ? COLORS.blue.border : "#e5e7eb"}`,
                  transition: "all 0.15s ease",
                }}
              >
                {m === "html" ? "HTML" : "Plain text"}
              </button>
            );
          })}
        </div>

        {mode === "html" ? (
          <div style={{ marginBottom: 12 }}>
            <label
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 600,
                color: "#374151",
                marginBottom: 6,
              }}
            >
              HTML body <span style={{ color: COLORS.red.text }}>*</span>
            </label>
            <textarea
              className="ds-input"
              style={{
                ...inputStyle,
                height: 130,
                resize: "vertical",
                padding: "8px 12px",
                fontFamily: mono,
                fontSize: 12.5,
              }}
              value={form.html}
              onChange={update("html")}
              placeholder="<p>Hello world</p>"
            />
          </div>
        ) : (
          <div style={{ marginBottom: 12 }}>
            <label
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 600,
                color: "#374151",
                marginBottom: 6,
              }}
            >
              Text body <span style={{ color: COLORS.red.text }}>*</span>
            </label>
            <textarea
              className="ds-input"
              style={{
                ...inputStyle,
                height: 130,
                resize: "vertical",
                padding: "8px 12px",
                fontFamily: mono,
                fontSize: 12.5,
              }}
              value={form.text}
              onChange={update("text")}
              placeholder="Plain text fallback…"
            />
          </div>
        )}

        {mode === "html" && (
          <div style={{ marginBottom: 12 }}>
            <label
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 600,
                color: "#374151",
                marginBottom: 6,
              }}
            >
              Fallback text (optional)
            </label>
            <textarea
              className="ds-input"
              style={{
                ...inputStyle,
                height: 80,
                resize: "vertical",
                padding: "8px 12px",
                fontFamily: mono,
                fontSize: 12.5,
              }}
              value={form.text}
              onChange={update("text")}
              placeholder="Plain text version for clients that don't render HTML"
            />
          </div>
        )}

        <SubHeading>Attachments</SubHeading>
        <input
          type="file"
          onChange={addAttachment}
          style={{
            ...inputStyle,
            height: "auto",
            padding: 8,
            marginBottom: 8,
            cursor: "pointer",
          }}
        />
        {attachments.map((a, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "8px 12px",
              background: "#fafbfc",
              border: "0.5px solid #f3f4f6",
              borderRadius: 6,
              fontSize: 12,
              marginTop: 6,
            }}
          >
            <span style={{ color: "#374151" }}>
              📎 {a.filename}{" "}
              <span style={{ color: "#9ca3af" }}>
                ({Math.round((a.content.length * 0.75) / 1024)} KB)
              </span>
            </span>
            <button
              type="button"
              onClick={() =>
                setAttachments((x) => x.filter((_, j) => j !== i))
              }
              style={{
                background: "none",
                border: "none",
                color: COLORS.red.text,
                cursor: "pointer",
                fontSize: 15,
              }}
            >
              ×
            </button>
          </div>
        ))}

        <div style={{ height: 16 }} />

        <button
          className="ds-btn-primary"
          style={btnPrimary}
          disabled={loading}
        >
          {loading ? (
            <>
              <Spinner size={12} color="rgba(255,255,255,0.4)" accent="#fff" />{" "}
              Sending…
            </>
          ) : (
            <>✉️ Send email</>
          )}
        </button>
      </form>

      <ResultBox result={result} />
    </Card>
  );
}

/* ---- Clear Cache ---- */
function CacheTab({ toast }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const doClear = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await emailApi.clearTemplateCache();
      setResult({ type: "success", message: res.message || "Template cache cleared" });
      toast.success("Template cache cleared");
    } catch (e) {
      setResult({ type: "error", message: e.message });
      toast.error(e.message);
    } finally {
      setLoading(false);
      setConfirming(false);
    }
  };

  return (
    <Card style={{ padding: 20 }}>
      <SubHeading>Cache management</SubHeading>
      <p
        style={{
          fontSize: 13,
          color: "#6b7280",
          lineHeight: 1.6,
          marginTop: 0,
          marginBottom: 16,
        }}
      >
        Templates are cached in memory after first load. Clear this if you've edited
        template files and want changes to apply immediately.
      </p>

      {!confirming ? (
        <button
          onClick={() => setConfirming(true)}
          style={{
            ...btnGhost,
            color: COLORS.red.text,
            border: `0.5px solid ${COLORS.red.border}`,
            background: COLORS.red.bg,
          }}
        >
          🗑️ Clear cache
        </button>
      ) : (
        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            flexWrap: "wrap",
            padding: "10px 12px",
            background: COLORS.red.bg,
            border: `0.5px solid ${COLORS.red.border}`,
            borderRadius: 8,
          }}
        >
          <span
            style={{
              fontSize: 12.5,
              color: COLORS.red.text,
              fontWeight: 600,
              flex: 1,
            }}
          >
            Are you sure? This will force re-read of all templates.
          </span>
          <button
            onClick={doClear}
            disabled={loading}
            style={{
              ...btnPrimary,
              background: COLORS.red.text,
              minWidth: 100,
            }}
          >
            {loading ? (
              <Spinner size={12} color="rgba(255,255,255,0.4)" accent="#fff" />
            ) : (
              "✓ Yes, clear"
            )}
          </button>
          <button
            onClick={() => setConfirming(false)}
            disabled={loading}
            style={btnGhost}
          >
            Cancel
          </button>
        </div>
      )}

      <ResultBox result={result} />
    </Card>
  );
}

/* ============================================================
 * MAIN PAGE
 * ============================================================ */
const TABS = [
  { id: "stats", label: "Stats", icon: "📊", superAdminOnly: true },
  { id: "test", label: "Test", icon: "🧪", superAdminOnly: true },
  { id: "announcement", label: "Announcement", icon: "📢", superAdminOnly: false },
  { id: "bulk", label: "Bulk", icon: "📨", superAdminOnly: false },
  { id: "custom", label: "Custom", icon: "✉️", superAdminOnly: false },
  { id: "cache", label: "Cache", icon: "🧹", superAdminOnly: true },
];

export default function EmailManagement() {
  const { admin } = useContext(AdminContext) || {};
  const isSuperAdmin = admin?.role === "superadmin";
  const visibleTabs = useMemo(
    () => TABS.filter((t) => !t.superAdminOnly || isSuperAdmin),
    [isSuperAdmin]
  );
  const [tab, setTab] = useState(isSuperAdmin ? "stats" : "announcement");
  const [recipientData, setRecipientData] = useState({ employees: [], departments: [] });
  const toast = useToast();

  useEffect(() => {
    if (!visibleTabs.some((t) => t.id === tab)) {
      setTab(visibleTabs[0]?.id || "announcement");
    }
  }, [visibleTabs, tab]);

  useEffect(() => {
    emailApi
      .getRecipients()
      .then((res) => {
        setRecipientData({
          employees: res?.employees || [],
          departments: res?.departments || [],
        });
      })
      .catch(() => {});
  }, []);

  return (
    <div
      className="ds-root"
      style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}
    >
      <GlobalStyles />
      <ToastList toasts={toast.toasts} onClose={toast.remove} />

      {/* Sticky header card (matches Dashboard) */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          background: PAGE_BG,
          padding: "12px 12px 0",
        }}
      >
        <div
          style={{
            background: CARD_BG,
            border: "0.5px solid #f3f4f6",
            borderRadius: 14,
            boxShadow:
              "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)",
          }}
        >
          <div
            style={{
              padding: "12px 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <IconChip tone="blue" size={28}>
                ✉️
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1d29" }}>
                  Email Management
                </div>
                <div style={{ fontSize: 12, color: "#9ca3af" }}>
                  Send test, announcements, bulk campaigns and monitor your service
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ padding: "16px 12px 0" }}>
        <div
          style={{
            display: "flex",
            gap: 6,
            background: CARD_BG,
            padding: 6,
            borderRadius: 12,
            border: "0.5px solid #f3f4f6",
            overflowX: "auto",
          }}
        >
          {visibleTabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                style={{
                  flex: 1,
                  minWidth: "max-content",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  padding: "9px 14px",
                  border: "none",
                  borderRadius: 8,
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  background: active ? PRIMARY : "transparent",
                  color: active ? "#fff" : "#6b7280",
                  transition: "all 0.15s ease",
                }}
              >
                <span>{t.icon}</span> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      <main style={{ padding: "16px 12px 48px", maxWidth: 1000, margin: "0 auto" }}>
        <SectionLabel>{visibleTabs.find((t) => t.id === tab)?.label} settings</SectionLabel>

        {isSuperAdmin && tab === "stats" && <StatsTab toast={toast} />}
        {isSuperAdmin && tab === "test" && <TestTab toast={toast} />}
        {tab === "announcement" && <AnnouncementTab toast={toast} recipientData={recipientData} />}
        {tab === "bulk" && <BulkTab toast={toast} recipientData={recipientData} />}
        {tab === "custom" && <CustomTab toast={toast} />}
        {isSuperAdmin && tab === "cache" && <CacheTab toast={toast} />}
      </main>
    </div>
  );
}