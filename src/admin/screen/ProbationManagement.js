import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CalendarPlus,
  PauseCircle,
  Search,
  RefreshCw,
  History,
  Award,
} from "lucide-react";
import { BASE_URL } from "../api/config";
import {
  GlobalStyles,
  GlobalStylesV2,
  Card,
  Badge,
  IconChip,
  Spinner,
  PAGE_BG,
  CARD_BG,
  PRIMARY,
  COLORS,
  font,
  btnGhost,
} from "../designSystem";

const TOKEN_KEY = process.env.REACT_APP_TOKEN_KEY || "token";

const STATUS_FILTERS = [
  "All",
  "Pending Review",
  "Ending Soon",
  "In Probation",
  "Extended",
  "Confirmed",
];

const formatDate = (raw) => {
  if (!raw) return "—";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toDateInputValue = (raw) => {
  const dt = raw ? new Date(raw) : new Date();
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toISOString().slice(0, 10);
};

const statusTone = (status, isEndingSoon) => {
  if (status === "Confirmed") return "green";
  if (status === "Pending Review") return "red";
  if (isEndingSoon || status === "Extended") return "amber";
  return "blue";
};

const ProbationManagement = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  // Modal states: { type: 'confirm' | 'extend' | 'pending' | 'history', employee }
  const [modal, setModal] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [newEndDate, setNewEndDate] = useState("");

  const fetchProbations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(`${BASE_URL}/employees/probation`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to load probation records");
      }
      setRecords(Array.isArray(data.data) ? data.data : []);
    } catch (err) {
      setError(err.message || "Failed to load probation records");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProbations();
  }, [fetchProbations]);

  const showNotice = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 4000);
  };

  const openModal = (type, employee) => {
    setRemarks("");
    if (type === "extend") {
      const base = employee.probationEndDate
        ? new Date(employee.probationEndDate)
        : new Date();
      base.setMonth(base.getMonth() + 1);
      setNewEndDate(toDateInputValue(base));
    } else {
      setNewEndDate("");
    }
    setModal({ type, employee });
  };

  const handleActionSubmit = async () => {
    if (!modal?.employee || submitting) return;
    const { type, employee } = modal;
    const token = localStorage.getItem(TOKEN_KEY);

    if (type === "extend" && (!newEndDate || !remarks.trim())) {
      setError("Please select a new end date and enter a reason for extension.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      let endpoint = "";
      let body = {};
      if (type === "confirm") {
        endpoint = `${BASE_URL}/employees/${employee._id}/probation/confirm`;
        body = { remarks: remarks.trim() };
      } else if (type === "extend") {
        endpoint = `${BASE_URL}/employees/${employee._id}/probation/extend`;
        body = { newEndDate, reason: remarks.trim() };
      } else if (type === "pending") {
        endpoint = `${BASE_URL}/employees/${employee._id}/probation/pending-review`;
        body = { remarks: remarks.trim() };
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Action failed");
      }

      setModal(null);
      showNotice(json.message || "Probation updated successfully.");
      await fetchProbations();
    } catch (err) {
      setError(err.message || "Failed to update probation");
    } finally {
      setSubmitting(false);
    }
  };

  const stats = useMemo(() => {
    return {
      inProbation: records.filter((r) => r.probationStatus === "In Probation").length,
      endingSoon: records.filter((r) => r.isEndingSoon).length,
      pendingReview: records.filter((r) => r.probationStatus === "Pending Review").length,
      extended: records.filter((r) => r.probationStatus === "Extended").length,
      confirmed: records.filter((r) => r.probationStatus === "Confirmed").length,
    };
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter === "Ending Soon" && !r.isEndingSoon) return false;
      if (
        statusFilter !== "All" &&
        statusFilter !== "Ending Soon" &&
        r.probationStatus !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (r.fullName || "").toLowerCase().includes(q) ||
        (r.employeeId || "").toLowerCase().includes(q) ||
        (r.department || "").toLowerCase().includes(q) ||
        (r.email || "").toLowerCase().includes(q)
      );
    });
  }, [records, search, statusFilter]);

  return (
    <>
      <GlobalStyles />
      <GlobalStylesV2 />

      <div style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font, color: "#1a1d29" }}>
        {/* Sticky Header */}
        <div style={{ position: "sticky", top: 0, zIndex: 100, background: PAGE_BG, padding: "12px 12px 0" }}>
          <div
            style={{
              background: CARD_BG,
              border: "0.5px solid #f3f4f6",
              borderRadius: 14,
              boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)",
              padding: "12px 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <IconChip tone="amber" size={30}>
                <Award size={15} />
              </IconChip>
              <div>
                <h1 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: "#1a1d29" }}>
                  Probation Management
                </h1>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#6b7280" }}>
                  Review probation completion, confirm (+2 paid leaves), extend, or keep under review
                </p>
              </div>
            </div>

            <button
              className="ds-btn-ghost"
              onClick={fetchProbations}
              disabled={loading}
              style={{ ...btnGhost, opacity: loading ? 0.6 : 1 }}
            >
              <RefreshCw
                size={13}
                style={{ animation: loading ? "spin 0.8s linear infinite" : "none" }}
              />
              Refresh
            </button>
          </div>
        </div>

        <main style={{ padding: "20px 12px 48px" }}>
          {toastMsg && (
            <div
              style={{
                marginBottom: 14,
                padding: "10px 14px",
                borderRadius: 10,
                background: COLORS.green.bg,
                border: `1px solid ${COLORS.green.border}`,
                color: COLORS.green.text,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {toastMsg}
            </div>
          )}

          {error && (
            <div
              style={{
                marginBottom: 14,
                padding: "10px 14px",
                borderRadius: 10,
                background: COLORS.red.bg,
                border: `1px solid ${COLORS.red.border}`,
                color: COLORS.red.text,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          {/* KPI Strip */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: 12,
              marginBottom: 18,
            }}
          >
            {[
              { label: "Pending Review", value: stats.pendingReview, tone: "red" },
              { label: "Ending Soon (≤7d)", value: stats.endingSoon, tone: "amber" },
              { label: "In Probation", value: stats.inProbation, tone: "blue" },
              { label: "Extended", value: stats.extended, tone: "amber" },
              { label: "Confirmed", value: stats.confirmed, tone: "green" },
            ].map((kpi) => (
              <Card key={kpi.label} style={{ padding: "14px 16px" }}>
                <div style={{ fontSize: 11.5, color: "#6b7280", fontWeight: 600 }}>
                  {kpi.label}
                </div>
                <div style={{ marginTop: 6, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 22, fontWeight: 700, color: "#1a1d29" }}>
                    {kpi.value}
                  </span>
                  <Badge tone={kpi.tone}>{kpi.label.split(" ")[0]}</Badge>
                </div>
              </Card>
            ))}
          </div>

          {/* Toolbar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {STATUS_FILTERS.map((s) => {
                const active = statusFilter === s;
                return (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 999,
                      border: `1px solid ${active ? PRIMARY : "#e5e7eb"}`,
                      background: active ? PRIMARY : CARD_BG,
                      color: active ? "#fff" : "#4b5563",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {s}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "0 12px",
                height: 36,
                minWidth: 260,
                border: "0.5px solid #e5e7eb",
                borderRadius: 8,
                background: CARD_BG,
              }}
            >
              <Search size={14} color="#9ca3af" />
              <input
                type="text"
                placeholder="Search name, ID, department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  border: "none",
                  outline: "none",
                  background: "transparent",
                  width: "100%",
                  fontSize: 12.5,
                }}
              />
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <Card style={{ padding: 40, textAlign: "center" }}>
              <Spinner size={26} color="#e5e7eb" accent={PRIMARY} />
              <p style={{ margin: "10px 0 0", fontSize: 13, color: "#6b7280" }}>
                Loading probation employees…
              </p>
            </Card>
          ) : filtered.length === 0 ? (
            <Card style={{ padding: 40, textAlign: "center", color: "#6b7280" }}>
              No employees found matching the selected filter.
            </Card>
          ) : (
            <Card style={{ padding: 0, overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 920 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #f1f5f9", background: "#f8fafc", textAlign: "left" }}>
                    {[
                      "Employee",
                      "Type",
                      "Department",
                      "Start Date",
                      "Original End",
                      "Current End",
                      "Remaining",
                      "Status",
                      "Actions",
                    ].map((col) => (
                      <th
                        key={col}
                        style={{
                          padding: "12px 14px",
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                          color: "#64748b",
                        }}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((emp) => {
                    const rem = emp.remainingDays;
                    const remText = emp.isProbationCompleted
                      ? "Completed"
                      : rem === null
                        ? "—"
                        : rem > 0
                          ? `${rem} day${rem === 1 ? "" : "s"} left`
                          : rem === 0
                            ? "Ends today"
                            : `Ended ${Math.abs(rem)}d ago`;
                    return (
                      <tr key={emp._id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "12px 14px" }}>
                          <div style={{ fontWeight: 600, fontSize: 13, color: "#0f172a" }}>
                            {emp.fullName}
                          </div>
                          <div style={{ fontSize: 11.5, color: "#64748b" }}>
                            {emp.employeeId}
                          </div>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <Badge tone={emp.employeeType === "site" ? "amber" : "blue"}>
                            {emp.employeeType === "site" ? "Site" : "Office"}
                          </Badge>
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: 12.5, color: "#475569" }}>
                          {emp.department || "—"}
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: 12.5, color: "#475569" }}>
                          {formatDate(emp.probationStartDate)}
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: 12.5, color: "#475569" }}>
                          {formatDate(emp.originalProbationEndDate)}
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: 12.5, fontWeight: 600, color: "#0f172a" }}>
                          {formatDate(emp.probationEndDate)}
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: 12.5, fontWeight: 600, color: rem !== null && rem <= 0 && !emp.isProbationCompleted ? "#dc2626" : "#334155" }}>
                          {remText}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <Badge tone={statusTone(emp.probationStatus, emp.isEndingSoon)} dot>
                            {emp.probationStatus}
                          </Badge>
                          {emp.probationLeaveCredited && (
                            <div style={{ fontSize: 10.5, color: "#15803d", marginTop: 4, fontWeight: 600 }}>
                              +2 Leaves Credited
                            </div>
                          )}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {!emp.isProbationCompleted && (
                              <>
                                <button
                                  onClick={() => openModal("confirm", emp)}
                                  title="Confirm Probation (+2 paid leaves)"
                                  style={{
                                    padding: "5px 10px",
                                    borderRadius: 7,
                                    border: "none",
                                    background: "#16a34a",
                                    color: "#fff",
                                    fontSize: 11.5,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                  }}
                                >
                                  <CheckCircle2 size={13} />
                                  Confirm
                                </button>
                                <button
                                  onClick={() => openModal("extend", emp)}
                                  title="Extend Probation"
                                  style={{
                                    padding: "5px 10px",
                                    borderRadius: 7,
                                    border: "1px solid #d97706",
                                    background: "#fffbeb",
                                    color: "#b45309",
                                    fontSize: 11.5,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                  }}
                                >
                                  <CalendarPlus size={13} />
                                  Extend
                                </button>
                                <button
                                  onClick={() => openModal("pending", emp)}
                                  title="Keep Pending Review"
                                  style={{
                                    padding: "5px 10px",
                                    borderRadius: 7,
                                    border: "1px solid #cbd5e1",
                                    background: "#f8fafc",
                                    color: "#334155",
                                    fontSize: 11.5,
                                    fontWeight: 600,
                                    cursor: "pointer",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                  }}
                                >
                                  <PauseCircle size={13} />
                                  Pending
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => openModal("history", emp)}
                              title="View Probation Audit History"
                              style={{
                                padding: "5px 9px",
                                borderRadius: 7,
                                border: "1px solid #e2e8f0",
                                background: "#fff",
                                color: "#475569",
                                fontSize: 11.5,
                                fontWeight: 600,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <History size={13} />
                              History
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          )}
        </main>

        {/* Action / History Modal */}
        {modal && (
          <div
            onClick={() => !submitting && setModal(null)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15, 23, 42, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1100,
              padding: 16,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 460,
                background: "#fff",
                borderRadius: 16,
                padding: 20,
                boxShadow: "0 24px 48px rgba(15, 23, 42, 0.2)",
              }}
            >
              <h3 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 700 }}>
                {modal.type === "confirm" && "Confirm Probation"}
                {modal.type === "extend" && "Extend Probation"}
                {modal.type === "pending" && "Keep Pending Review"}
                {modal.type === "history" && "Probation Audit History"}
              </h3>
              <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "#64748b" }}>
                {modal.employee.fullName} ({modal.employee.employeeId})
              </p>

              {modal.type === "confirm" && (
                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: 10,
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    color: "#166534",
                    fontSize: 12.5,
                    marginBottom: 12,
                  }}
                >
                  Confirming probation will mark the employee as <strong>Confirmed</strong> and automatically credit <strong>2 paid leaves</strong> once.
                </div>
              )}

              {modal.type === "extend" && (
                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                    New Probation End Date *
                  </label>
                  <input
                    type="date"
                    value={newEndDate}
                    onChange={(e) => setNewEndDate(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                  <div style={{ fontSize: 11.5, color: "#b45309", marginTop: 6 }}>
                    Extending probation does not credit the 2 confirmation leaves until HR confirms.
                  </div>
                </div>
              )}

              {modal.type !== "history" ? (
                <>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                    {modal.type === "extend" ? "Reason for Extension *" : "HR Remarks (Optional)"}
                  </label>
                  <textarea
                    rows={3}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Enter remarks..."
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                      marginBottom: 14,
                    }}
                  />
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    <button
                      onClick={() => setModal(null)}
                      disabled={submitting}
                      style={{ ...btnGhost, border: "1px solid #cbd5e1" }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleActionSubmit}
                      disabled={submitting}
                      style={{
                        padding: "8px 16px",
                        borderRadius: 8,
                        border: "none",
                        background: PRIMARY,
                        color: "#fff",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: submitting ? "not-allowed" : "pointer",
                      }}
                    >
                      {submitting ? "Saving..." : "Submit"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ maxHeight: 280, overflowY: "auto", marginBottom: 14 }}>
                    {(!modal.employee.probationHistory || modal.employee.probationHistory.length === 0) ? (
                      <div style={{ fontSize: 12.5, color: "#64748b", padding: "12px 0" }}>
                        No probation actions recorded yet.
                      </div>
                    ) : (
                      modal.employee.probationHistory.map((h, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: "10px 12px",
                            borderRadius: 10,
                            border: "1px solid #e2e8f0",
                            marginBottom: 8,
                            fontSize: 12.5,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                            <span style={{ textTransform: "capitalize" }}>
                              {String(h.action || "").replace("_", " ")}
                            </span>
                            <span style={{ color: "#64748b", fontWeight: 500 }}>
                              {formatDate(h.performedAt)}
                            </span>
                          </div>
                          {h.remarks && (
                            <div style={{ marginTop: 4, color: "#334155" }}>{h.remarks}</div>
                          )}
                          {h.performedBy && (
                            <div style={{ marginTop: 4, fontSize: 11, color: "#64748b" }}>
                              By: {h.performedBy.firstName} {h.performedBy.lastName} ({h.performedBy.employeeId || ""})
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <button onClick={() => setModal(null)} style={btnGhost}>
                      Close
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default ProbationManagement;
