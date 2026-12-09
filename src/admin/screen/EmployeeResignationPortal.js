import React, { useCallback, useEffect, useState } from "react";
import { LogOut, Upload, Clock, Download, FileText, AlertCircle } from "lucide-react";
import { BASE_URL } from "../api/config";
import {
  GlobalStyles,
  GlobalStylesV2,
  Card,
  Spinner,
  PAGE_BG,
  PRIMARY,
  font,
  btnPrimary,
  btnGhost,
} from "../designSystem";

const TOKEN_KEY = process.env.REACT_APP_TOKEN_KEY || "token";

const REASONS = [
  "Better Opportunity",
  "Career Growth",
  "Personal Reasons",
  "Relocation",
  "Higher Studies",
  "Health Reasons",
  "Compensation",
  "Other",
];

const fmtDate = (raw) => {
  if (!raw) return "—";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export default function EmployeeResignationPortal() {
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState([]);
  const [policyDays, setPolicyDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [resignationDate, setResignationDate] = useState(todayStr);
  const [proposedLwd, setProposedLwd] = useState(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 30);
    return dt.toISOString().slice(0, 10);
  });
  const [reason, setReason] = useState(REASONS[0]);
  const [remarks, setRemarks] = useState("");
  const [files, setFiles] = useState([]);

  const authHeaderOnly = useCallback(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadMine = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/resignations/me`, { headers: authHeaderOnly() });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to load resignation status");
      setCurrent(json.data || null);
      setHistory(json.history || []);
      setPolicyDays(json.noticePolicyDays ?? 30);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [authHeaderOnly]);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("resignationDate", resignationDate);
      fd.append("proposedLastWorkingDate", proposedLwd);
      fd.append("reason", reason);
      fd.append("remarks", remarks);
      Array.from(files || []).forEach((f) => fd.append("documents", f));

      const res = await fetch(`${BASE_URL}/resignations`, {
        method: "POST",
        headers: authHeaderOnly(),
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to submit resignation");
      showToast("Resignation request submitted");
      setRemarks("");
      setFiles([]);
      loadMine();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    if (!current) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${BASE_URL}/resignations/${current._id}/withdraw`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaderOnly() },
        body: JSON.stringify({ remarks: "Withdrawn by employee" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Unable to withdraw");
      showToast("Resignation withdrawn");
      loadMine();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async (docType) => {
    if (!current) return;
    try {
      const res = await fetch(`${BASE_URL}/resignations/${current._id}/documents/${docType}`, {
        headers: authHeaderOnly(),
      });
      if (!res.ok) throw new Error("Document not available");
      const html = await res.text();
      const win = window.open("", "_blank");
      if (win) {
        win.document.open();
        win.document.write(html);
        win.document.close();
      }
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const hasActive = current && ["Pending Approval", "Approved", "Notice Period"].includes(current.status);

  return (
    <div style={{ minHeight: "100vh", background: PAGE_BG, padding: "24px 28px", fontFamily: font }}>
      <GlobalStyles />
      <GlobalStylesV2 />

      {toast && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 24,
            zIndex: 9999,
            background: toast.type === "error" ? "#DC2626" : "#059669",
            color: "#fff",
            padding: "12px 18px",
            borderRadius: 10,
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          {toast.msg}
        </div>
      )}

      <div style={{ marginBottom: 22 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#0F172A" }}>My Resignation &amp; Exit</h1>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748B" }}>
          Submit a resignation request, monitor notice period &amp; clearances, and download exit documents.
        </p>
      </div>

      {loading ? (
        <div style={{ padding: 60, display: "flex", justifyContent: "center" }}>
          <Spinner />
        </div>
      ) : (
        <div style={{ display: "grid", gap: 20 }}>
          {current && (
            <Card style={{ padding: 22 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <LogOut size={20} color={PRIMARY} />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>Current Resignation Status: {current.status}</div>
                    <div style={{ fontSize: 12, color: "#64748B" }}>
                      Submitted on {fmtDate(current.resignationDate)} · Policy Notice: {current.noticePeriod?.policyDays ?? policyDays} days
                    </div>
                  </div>
                </div>
                {current.status === "Pending Approval" && (
                  <button disabled={submitting} onClick={handleWithdraw} style={{ ...btnGhost, borderColor: "#DC2626", color: "#DC2626" }}>
                    Withdraw Request
                  </button>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12, marginBottom: 16 }}>
                <div style={{ padding: 12, background: "#F8FAFC", borderRadius: 10 }}>
                  <div style={{ fontSize: 11, color: "#64748B" }}>Proposed LWD</div>
                  <div style={{ fontWeight: 700 }}>{fmtDate(current.proposedLastWorkingDate)}</div>
                </div>
                <div style={{ padding: 12, background: "#F8FAFC", borderRadius: 10 }}>
                  <div style={{ fontSize: 11, color: "#64748B" }}>Approved LWD</div>
                  <div style={{ fontWeight: 700 }}>{fmtDate(current.approvedLastWorkingDate)}</div>
                </div>
                <div style={{ padding: 12, background: "#EFF6FF", borderRadius: 10 }}>
                  <div style={{ fontSize: 11, color: "#1D4ED8" }}>Remaining Notice Days</div>
                  <div style={{ fontWeight: 800, color: "#1D4ED8" }}>{current.remainingNoticeDays} days</div>
                </div>
                <div style={{ padding: 12, background: "#F8FAFC", borderRadius: 10 }}>
                  <div style={{ fontSize: 11, color: "#64748B" }}>F&amp;F Settlement</div>
                  <div style={{ fontWeight: 700 }}>{current.settlement?.status || "Draft"}</div>
                </div>
              </div>

              {current.hrRemarks && (
                <div style={{ padding: 12, borderRadius: 10, background: "#FEFCE8", border: "1px solid #FDE047", marginBottom: 16, fontSize: 13 }}>
                  <strong>HR Remarks:</strong> {current.hrRemarks}
                </div>
              )}

              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Department Exit Clearances</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginBottom: 16 }}>
                {(current.clearances || []).map((c) => (
                  <div key={c.department} style={{ padding: 10, borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 12 }}>
                    <div style={{ fontWeight: 700 }}>{c.department}</div>
                    <div style={{ color: c.status === "Cleared" ? "#059669" : "#64748B", fontWeight: 600 }}>{c.status}</div>
                    {c.remarks && <div style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>{c.remarks}</div>}
                  </div>
                ))}
              </div>

              {["Notice Period", "Approved", "Completed"].includes(current.status) && (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button onClick={() => handleDownload("clearance")} style={{ ...btnGhost, fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Download size={13} /> Clearance Report
                  </button>
                  <button onClick={() => handleDownload("fnf")} style={{ ...btnGhost, fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Download size={13} /> F&amp;F Statement
                  </button>
                  {current.status === "Completed" && (
                    <>
                      <button onClick={() => handleDownload("relieving")} style={{ ...btnPrimary, fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <Download size={13} /> Relieving Letter
                      </button>
                      <button onClick={() => handleDownload("experience")} style={{ ...btnPrimary, fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <Download size={13} /> Experience Letter
                      </button>
                    </>
                  )}
                </div>
              )}
            </Card>
          )}

          {!hasActive && (
            <Card style={{ padding: 22 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: 16, marginBottom: 14 }}>
                <FileText size={18} color={PRIMARY} /> Submit Resignation Request
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: "#EFF6FF", color: "#1E40AF", fontSize: 12, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
                <AlertCircle size={15} /> Your company policy notice period is <strong>{policyDays} days</strong>.
              </div>
              <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600 }}>Resignation Date</label>
                    <input
                      type="date"
                      required
                      value={resignationDate}
                      onChange={(e) => setResignationDate(e.target.value)}
                      style={{ width: "100%", padding: 9, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600 }}>Proposed Last Working Date</label>
                    <input
                      type="date"
                      required
                      value={proposedLwd}
                      onChange={(e) => setProposedLwd(e.target.value)}
                      style={{ width: "100%", padding: 9, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600 }}>Reason for Leaving</label>
                    <select
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      style={{ width: "100%", padding: 9, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                    >
                      {REASONS.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Remarks / Handover Notes</label>
                  <textarea
                    rows={3}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Share additional context or handover plan..."
                    style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                    <Upload size={14} /> Supporting Documents (Optional)
                  </label>
                  <input
                    type="file"
                    multiple
                    onChange={(e) => setFiles(e.target.files)}
                    style={{ marginTop: 6, fontSize: 12 }}
                  />
                </div>

                <div>
                  <button disabled={submitting} type="submit" style={btnPrimary}>
                    {submitting ? "Submitting..." : "Submit Resignation Request"}
                  </button>
                </div>
              </form>
            </Card>
          )}

          {history.length > 1 && (
            <Card style={{ padding: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                <Clock size={15} /> Past Resignation Requests
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                {history.slice(1).map((h) => (
                  <div key={h._id} style={{ padding: 10, borderRadius: 8, background: "#F8FAFC", border: "1px solid #E2E8F0", fontSize: 12, display: "flex", justifyContent: "space-between" }}>
                    <span>{fmtDate(h.resignationDate)} — {h.reason}</span>
                    <strong>{h.status}</strong>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
