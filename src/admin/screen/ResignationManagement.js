import React, { useCallback, useEffect, useState } from "react";
import {
  LogOut,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  FileText,
  ShieldAlert,
  Calculator,
  Download,
  History,
  UserX,
  Calendar,
  Building2,
} from "lucide-react";
import { BASE_URL } from "../api/config";
import {
  GlobalStyles,
  GlobalStylesV2,
  Card,
  Badge,
  Spinner,
  PAGE_BG,
  CARD_BG,
  PRIMARY,
  COLORS,
  font,
  btnPrimary,
  btnGhost,
} from "../designSystem";

const TOKEN_KEY = process.env.REACT_APP_TOKEN_KEY || "token";

const STATUS_TABS = [
  "All",
  "Pending Approval",
  "Notice Period",
  "Completed",
  "Rejected",
  "Withdrawn",
];

const CLEARANCE_OPTIONS = ["Pending", "Cleared", "Not Applicable"];

const fmtDate = (raw) => {
  if (!raw) return "—";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const toInputDate = (raw) => {
  if (!raw) return "";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toISOString().slice(0, 10);
};

const fmtCurrency = (v) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(v || 0));

const statusColor = (status) => {
  switch (status) {
    case "Pending Approval":
      return { bg: "#FEF3C7", text: "#92400E" };
    case "Approved":
    case "Notice Period":
      return { bg: "#DBEAFE", text: "#1D4ED8" };
    case "Completed":
      return { bg: "#DCFCE7", text: "#166534" };
    case "Rejected":
      return { bg: "#FEE2E2", text: "#991B1B" };
    default:
      return { bg: "#F1F5F9", text: "#475569" };
  }
};

export default function ResignationManagement() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ total: 0, pendingApproval: 0, noticePeriod: 0, completedExits: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);

  const [selected, setSelected] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [busy, setBusy] = useState(false);

  // Decision form
  const [decisionLwd, setDecisionLwd] = useState("");
  const [hrRemarks, setHrRemarks] = useState("");

  // Notice period form
  const [noticeMode, setNoticeMode] = useState("standard");
  const [noticeLwd, setNoticeLwd] = useState("");
  const [waivedDays, setWaivedDays] = useState(0);
  const [buyoutDays, setBuyoutDays] = useState(0);
  const [buyoutAmount, setBuyoutAmount] = useState(0);
  const [noticeRemarks, setNoticeRemarks] = useState("");

  // Clearance state map
  const [clearanceDraft, setClearanceDraft] = useState({});

  // Settlement form
  const [settlementForm, setSettlementForm] = useState({});
  const [payRef, setPayRef] = useState("");

  // Deactivation
  const [forceDeactivate, setForceDeactivate] = useState(false);

  const authHeaders = useCallback(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "All") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());
      const res = await fetch(`${BASE_URL}/resignations?${params.toString()}`, {
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to load resignations");
      setItems(json.data || []);
      setStats(json.stats || { total: 0, pendingApproval: 0, noticePeriod: 0, completedExits: 0 });
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [authHeaders, statusFilter, search]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const syncSelected = (rec) => {
    setSelected(rec);
    setDecisionLwd(toInputDate(rec.approvedLastWorkingDate || rec.proposedLastWorkingDate));
    setHrRemarks(rec.hrRemarks || "");
    setNoticeMode(rec.noticePeriod?.mode || "standard");
    setNoticeLwd(toInputDate(rec.effectiveLastWorkingDate || rec.approvedLastWorkingDate || rec.proposedLastWorkingDate));
    setWaivedDays(rec.noticePeriod?.waivedDays || 0);
    setBuyoutDays(rec.noticePeriod?.buyoutDays || 0);
    setBuyoutAmount(rec.noticePeriod?.buyoutAmount || 0);
    setNoticeRemarks(rec.noticePeriod?.remarks || "");

    const cDraft = {};
    (rec.clearances || []).forEach((c) => {
      cDraft[c.department] = { status: c.status, remarks: c.remarks || "" };
    });
    setClearanceDraft(cDraft);

    const s = rec.settlement || {};
    setSettlementForm({
      pendingSalary: s.pendingSalary || 0,
      leaveEncashmentDays: s.leaveEncashmentDays || 0,
      leaveEncashmentAmount: s.leaveEncashmentAmount || 0,
      reimbursements: s.reimbursements || 0,
      bonusOrIncentives: s.bonusOrIncentives || 0,
      advances: s.advances || 0,
      deductions: s.deductions || 0,
      noticePeriodRecovery: s.noticePeriodRecovery || 0,
      taxDeduction: s.taxDeduction || 0,
      notes: s.notes || "",
    });
    setPayRef(s.paymentReference || "");
    setForceDeactivate(false);
  };

  const openDetail = async (id) => {
    setActiveTab("overview");
    try {
      const res = await fetch(`${BASE_URL}/resignations/${id}`, { headers: authHeaders() });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to load resignation");
      syncSelected(json.data);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDecision = async (action) => {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await fetch(`${BASE_URL}/resignations/${selected._id}/decision`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          action,
          approvedLastWorkingDate: decisionLwd,
          hrRemarks,
          rejectionReason: action === "reject" ? hrRemarks : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Action failed");
      syncSelected(json.data);
      fetchList();
      showToast(json.message || "Updated");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateNotice = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await fetch(`${BASE_URL}/resignations/${selected._id}/notice-period`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          mode: noticeMode,
          newLastWorkingDate: noticeLwd,
          waivedDays: Number(waivedDays || 0),
          buyoutDays: Number(buyoutDays || 0),
          buyoutAmount: Number(buyoutAmount || 0),
          remarks: noticeRemarks,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to update notice period");
      syncSelected(json.data);
      fetchList();
      showToast("Notice period updated");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveClearance = async (dept) => {
    if (!selected) return;
    const draft = clearanceDraft[dept] || { status: "Pending", remarks: "" };
    setBusy(true);
    try {
      const res = await fetch(
        `${BASE_URL}/resignations/${selected._id}/clearance/${encodeURIComponent(dept)}`,
        {
          method: "PATCH",
          headers: authHeaders(),
          body: JSON.stringify(draft),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Clearance update failed");
      syncSelected(json.data);
      fetchList();
      showToast(`${dept} clearance updated`);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleCalculateSettlement = async (autoOnly = false) => {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await fetch(`${BASE_URL}/resignations/${selected._id}/settlement/calculate`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(autoOnly ? {} : settlementForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Calculation failed");
      syncSelected(json.data);
      fetchList();
      showToast("Full & Final settlement calculated");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleApproveSettlement = async (status) => {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await fetch(`${BASE_URL}/resignations/${selected._id}/settlement/approve`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status, paymentReference: payRef, notes: settlementForm.notes }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Approval failed");
      syncSelected(json.data);
      fetchList();
      showToast(`Settlement marked ${status}`);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadDocument = async (docType) => {
    if (!selected) return;
    try {
      const res = await fetch(`${BASE_URL}/resignations/${selected._id}/documents/${docType}`, {
        headers: authHeaders(),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to generate document");
      }
      const html = await res.text();
      const win = window.open("", "_blank");
      if (win) {
        win.document.open();
        win.document.write(html);
        win.document.close();
      } else {
        const blob = new Blob([html], { type: "text/html" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${docType}-${selected.employeeCode || "exit"}.html`;
        a.click();
        URL.revokeObjectURL(url);
      }
      fetchList();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDeactivate = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await fetch(`${BASE_URL}/resignations/${selected._id}/deactivate`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ force: forceDeactivate }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Deactivation failed");
      syncSelected(json.data);
      fetchList();
      showToast("Employee login deactivated; historical records preserved");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const grossPreview =
    Number(settlementForm.pendingSalary || 0) +
    Number(settlementForm.leaveEncashmentAmount || 0) +
    Number(settlementForm.reimbursements || 0) +
    Number(settlementForm.bonusOrIncentives || 0);
  const deductionsPreview =
    Number(settlementForm.advances || 0) +
    Number(settlementForm.deductions || 0) +
    Number(settlementForm.noticePeriodRecovery || 0) +
    Number(settlementForm.taxDeduction || 0);
  const netPreview = grossPreview - deductionsPreview;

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
            boxShadow: "0 10px 25px rgba(0,0,0,0.16)",
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: COLORS.ink || "#0F172A" }}>
            Resignation &amp; Exit Management
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: COLORS.muted || "#64748B" }}>
            Review resignations, manage notice periods, coordinate exit clearances, settle F&amp;F, and deactivate access.
          </p>
        </div>
        <button onClick={fetchList} style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 8 }}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* KPI Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14, marginBottom: 20 }}>
        {[
          { label: "Total Resignations", value: stats.total, color: PRIMARY, bg: "#EFF6FF", icon: LogOut },
          { label: "Pending Approval", value: stats.pendingApproval, color: "#D97706", bg: "#FEF3C7", icon: Clock },
          { label: "Notice Period", value: stats.noticePeriod, color: "#2563EB", bg: "#DBEAFE", icon: Calendar },
          { label: "Completed Exits", value: stats.completedExits, color: "#059669", bg: "#DCFCE7", icon: CheckCircle2 },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} style={{ padding: 18, background: CARD_BG }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#64748B" }}>{kpi.label}</div>
                  <div style={{ fontSize: 26, fontWeight: 800, color: "#0F172A", marginTop: 4 }}>{kpi.value}</div>
                </div>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: kpi.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icon size={20} color={kpi.color} />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Filters */}
      <Card style={{ padding: 16, marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setStatusFilter(tab)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: 999,
                    border: active ? `1px solid ${PRIMARY}` : "1px solid #E2E8F0",
                    background: active ? PRIMARY : "#fff",
                    color: active ? "#fff" : "#475569",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {tab}
                </button>
              );
            })}
          </div>
          <div style={{ position: "relative", minWidth: 260 }}>
            <Search size={15} color="#94A3B8" style={{ position: "absolute", left: 11, top: 10 }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employee, ID, department..."
              style={{
                width: "100%",
                padding: "8px 12px 8px 34px",
                borderRadius: 8,
                border: "1px solid #E2E8F0",
                fontSize: 13,
              }}
            />
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 48, display: "flex", justifyContent: "center" }}>
            <Spinner />
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center", color: "#64748B", fontSize: 14 }}>
            No resignation records found for this filter.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid #E2E8F0", textAlign: "left" }}>
                  <th style={{ padding: "12px 16px" }}>Employee</th>
                  <th style={{ padding: "12px 16px" }}>Resigned On</th>
                  <th style={{ padding: "12px 16px" }}>Effective LWD</th>
                  <th style={{ padding: "12px 16px" }}>Notice Remaining</th>
                  <th style={{ padding: "12px 16px" }}>Clearance</th>
                  <th style={{ padding: "12px 16px" }}>F&amp;F Status</th>
                  <th style={{ padding: "12px 16px" }}>Status</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => {
                  const sc = statusColor(row.status);
                  const clearedCount = (row.clearances || []).filter((c) => c.status !== "Pending").length;
                  const totalClearance = (row.clearances || []).length || 5;
                  return (
                    <tr key={row._id} style={{ borderBottom: "1px solid #F1F5F9" }}>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontWeight: 700, color: "#0F172A" }}>{row.employeeName}</div>
                        <div style={{ fontSize: 12, color: "#64748B" }}>
                          {row.employeeCode} · {row.departmentName || row.designation || "—"}
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px" }}>{fmtDate(row.resignationDate)}</td>
                      <td style={{ padding: "12px 16px" }}>
                        {fmtDate(row.effectiveLastWorkingDate || row.approvedLastWorkingDate || row.proposedLastWorkingDate)}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        {row.remainingNoticeDays > 0 ? `${row.remainingNoticeDays} days` : "—"}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <span style={{ fontWeight: 600, color: clearedCount === totalClearance ? "#059669" : "#475569" }}>
                          {clearedCount}/{totalClearance}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <Badge text={row.settlement?.status || "Draft"} />
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <span
                          style={{
                            padding: "4px 10px",
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            background: sc.bg,
                            color: sc.text,
                          }}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <button onClick={() => openDetail(row._id)} style={{ ...btnPrimary, padding: "6px 12px", fontSize: 12 }}>
                          Manage Exit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Detail Modal */}
      {selected && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            zIndex: 1000,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              width: "100%",
              maxWidth: 960,
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              boxShadow: "0 25px 60px rgba(15, 23, 42, 0.28)",
            }}
          >
            {/* Modal Header */}
            <div style={{ padding: "18px 24px", borderBottom: "1px solid #E2E8F0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                  {selected.employeeName} ({selected.employeeCode})
                </h2>
                <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>
                  {selected.designation} · {selected.departmentName || "—"} · Status: <strong>{selected.status}</strong>
                </div>
              </div>
              <button onClick={() => setSelected(null)} style={{ ...btnGhost, padding: "6px 12px" }}>
                Close
              </button>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 6, padding: "10px 24px", borderBottom: "1px solid #E2E8F0", background: "#F8FAFC", overflowX: "auto" }}>
              {[
                { id: "overview", label: "Overview & Decision", icon: FileText },
                { id: "notice", label: "Notice Period", icon: Clock },
                { id: "clearance", label: "Exit Clearance", icon: Building2 },
                { id: "settlement", label: "F&F Settlement", icon: Calculator },
                { id: "documents", label: "Documents & Deactivation", icon: ShieldAlert },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "8px 14px",
                      borderRadius: 8,
                      border: "none",
                      background: active ? PRIMARY : "transparent",
                      color: active ? "#fff" : "#475569",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Icon size={14} /> {t.label}
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            <div style={{ padding: 24, overflowY: "auto", flex: 1 }}>
              {activeTab === "overview" && (
                <div style={{ display: "grid", gap: 18 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                    <div style={{ padding: 12, background: "#F8FAFC", borderRadius: 10 }}>
                      <div style={{ fontSize: 11, color: "#64748B" }}>Resignation Date</div>
                      <div style={{ fontWeight: 700 }}>{fmtDate(selected.resignationDate)}</div>
                    </div>
                    <div style={{ padding: 12, background: "#F8FAFC", borderRadius: 10 }}>
                      <div style={{ fontSize: 11, color: "#64748B" }}>Proposed LWD</div>
                      <div style={{ fontWeight: 700 }}>{fmtDate(selected.proposedLastWorkingDate)}</div>
                    </div>
                    <div style={{ padding: 12, background: "#F8FAFC", borderRadius: 10 }}>
                      <div style={{ fontSize: 11, color: "#64748B" }}>Approved LWD</div>
                      <div style={{ fontWeight: 700 }}>{fmtDate(selected.approvedLastWorkingDate)}</div>
                    </div>
                    <div style={{ padding: 12, background: "#F8FAFC", borderRadius: 10 }}>
                      <div style={{ fontSize: 11, color: "#64748B" }}>Reason</div>
                      <div style={{ fontWeight: 700 }}>{selected.reason}</div>
                    </div>
                  </div>

                  {selected.remarks && (
                    <div style={{ padding: 14, borderRadius: 10, border: "1px solid #E2E8F0" }}>
                      <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Employee Remarks</div>
                      <div style={{ fontSize: 13, color: "#334155" }}>{selected.remarks}</div>
                    </div>
                  )}

                  {(selected.supportingDocuments || []).length > 0 && (
                    <div style={{ padding: 14, borderRadius: 10, border: "1px solid #E2E8F0" }}>
                      <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Supporting Documents</div>
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        {selected.supportingDocuments.map((doc) => (
                          <a
                            key={doc._id || doc.fileName}
                            href={doc.signedUrl || "#"}
                            target="_blank"
                            rel="noreferrer"
                            style={{ ...btnGhost, fontSize: 12, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
                          >
                            <Download size={13} /> {doc.fileName}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <div style={{ padding: 16, borderRadius: 12, border: "1px solid #E2E8F0", background: "#F8FAFC" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>HR Decision &amp; LWD Negotiation</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 12, marginBottom: 12 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>
                          Approved Last Working Date
                        </label>
                        <input
                          type="date"
                          value={decisionLwd}
                          onChange={(e) => setDecisionLwd(e.target.value)}
                          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #CBD5E1" }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>HR Remarks</label>
                        <input
                          value={hrRemarks}
                          onChange={(e) => setHrRemarks(e.target.value)}
                          placeholder="Add approval, LWD negotiation, or rejection remarks..."
                          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #CBD5E1" }}
                        />
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <button disabled={busy} onClick={() => handleDecision("approve")} style={{ ...btnPrimary, display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <CheckCircle2 size={14} /> Approve Resignation
                      </button>
                      <button disabled={busy} onClick={() => handleDecision("negotiate")} style={{ ...btnGhost, borderColor: PRIMARY, color: PRIMARY }}>
                        Negotiate &amp; Update LWD
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => handleDecision("reject")}
                        style={{ ...btnGhost, borderColor: "#DC2626", color: "#DC2626", display: "inline-flex", alignItems: "center", gap: 6 }}
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "notice" && (
                <div style={{ display: "grid", gap: 18 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
                    <div style={{ padding: 12, background: "#F8FAFC", borderRadius: 10 }}>
                      <div style={{ fontSize: 11, color: "#64748B" }}>Policy Notice Days</div>
                      <div style={{ fontWeight: 800, fontSize: 18 }}>{selected.noticePeriod?.policyDays ?? 30} days</div>
                    </div>
                    <div style={{ padding: 12, background: "#F8FAFC", borderRadius: 10 }}>
                      <div style={{ fontSize: 11, color: "#64748B" }}>Expected Policy End</div>
                      <div style={{ fontWeight: 700 }}>{fmtDate(selected.noticePeriod?.expectedEndDate)}</div>
                    </div>
                    <div style={{ padding: 12, background: "#EFF6FF", borderRadius: 10 }}>
                      <div style={{ fontSize: 11, color: "#1D4ED8" }}>Remaining Days</div>
                      <div style={{ fontWeight: 800, fontSize: 18, color: "#1D4ED8" }}>{selected.remainingNoticeDays} days</div>
                    </div>
                  </div>

                  <div style={{ padding: 16, borderRadius: 12, border: "1px solid #E2E8F0" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>
                      Early Release, Waiver &amp; Buyout Controls
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 600 }}>Mode</label>
                        <select
                          value={noticeMode}
                          onChange={(e) => setNoticeMode(e.target.value)}
                          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                        >
                          <option value="standard">Standard Notice</option>
                          <option value="early_release">Early Release</option>
                          <option value="waiver">Notice Period Waiver</option>
                          <option value="buyout">Notice Period Buyout</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 600 }}>Effective LWD</label>
                        <input
                          type="date"
                          value={noticeLwd}
                          onChange={(e) => setNoticeLwd(e.target.value)}
                          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 600 }}>Waived Days</label>
                        <input
                          type="number"
                          min="0"
                          value={waivedDays}
                          onChange={(e) => setWaivedDays(e.target.value)}
                          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 600 }}>Buyout Days</label>
                        <input
                          type="number"
                          min="0"
                          value={buyoutDays}
                          onChange={(e) => setBuyoutDays(e.target.value)}
                          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 600 }}>Buyout Amount (INR)</label>
                        <input
                          type="number"
                          min="0"
                          value={buyoutAmount}
                          onChange={(e) => setBuyoutAmount(e.target.value)}
                          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 600 }}>Remarks</label>
                        <input
                          value={noticeRemarks}
                          onChange={(e) => setNoticeRemarks(e.target.value)}
                          placeholder="Reason for waiver / early release / buyout"
                          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                        />
                      </div>
                    </div>
                    <button disabled={busy} onClick={handleUpdateNotice} style={{ ...btnPrimary, marginTop: 14 }}>
                      Save Notice Policy
                    </button>
                  </div>

                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                      <History size={15} /> Notice Action History
                    </div>
                    <div style={{ display: "grid", gap: 8 }}>
                      {(selected.noticePeriod?.history || []).map((h, i) => (
                        <div key={h._id || i} style={{ padding: 10, borderRadius: 8, background: "#F8FAFC", border: "1px solid #E2E8F0", fontSize: 12 }}>
                          <strong>{h.action}</strong> · {fmtDate(h.performedAt)} by {h.performedByName || "System"}
                          {h.newLwd && <span> · LWD: {fmtDate(h.newLwd)}</span>}
                          {h.remarks && <div style={{ color: "#475569", marginTop: 2 }}>{h.remarks}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "clearance" && (
                <div style={{ display: "grid", gap: 12 }}>
                  {(selected.clearances || []).map((c) => {
                    const draft = clearanceDraft[c.department] || { status: c.status, remarks: c.remarks || "" };
                    return (
                      <div key={c.department} style={{ padding: 14, borderRadius: 10, border: "1px solid #E2E8F0", display: "grid", gridTemplateColumns: "180px 160px 1fr auto", gap: 12, alignItems: "center" }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{c.department}</div>
                          <div style={{ fontSize: 11, color: "#64748B" }}>
                            {c.updatedByName ? `Updated by ${c.updatedByName}` : "Awaiting update"}
                          </div>
                        </div>
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setClearanceDraft((prev) => ({
                              ...prev,
                              [c.department]: { ...draft, status: e.target.value },
                            }))
                          }
                          style={{ padding: 8, borderRadius: 8, border: "1px solid #CBD5E1", fontSize: 12 }}
                        >
                          {CLEARANCE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                        <input
                          value={draft.remarks}
                          onChange={(e) =>
                            setClearanceDraft((prev) => ({
                              ...prev,
                              [c.department]: { ...draft, remarks: e.target.value },
                            }))
                          }
                          placeholder={`${c.department} clearance remarks / asset handover notes`}
                          style={{ padding: 8, borderRadius: 8, border: "1px solid #CBD5E1", fontSize: 12 }}
                        />
                        <button disabled={busy} onClick={() => handleSaveClearance(c.department)} style={{ ...btnPrimary, padding: "7px 14px", fontSize: 12 }}>
                          Save
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === "settlement" && (
                <div style={{ display: "grid", gap: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                    <div>
                      <strong>Status:</strong> {selected.settlement?.status || "Draft"} · Exit Month Payable Days:{" "}
                      <strong>{selected.settlement?.payableDaysInExitMonth || 0}</strong> /{" "}
                      {selected.settlement?.workingDaysInExitMonth || 0}
                    </div>
                    <button disabled={busy} onClick={() => handleCalculateSettlement(true)} style={{ ...btnGhost, borderColor: PRIMARY, color: PRIMARY }}>
                      Auto-Calculate from Attendance &amp; Leave
                    </button>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
                    {[
                      { key: "pendingSalary", label: "Pending Salary (INR)" },
                      { key: "leaveEncashmentDays", label: "Leave Encashment Days" },
                      { key: "leaveEncashmentAmount", label: "Leave Encashment (INR)" },
                      { key: "reimbursements", label: "Reimbursements (INR)" },
                      { key: "bonusOrIncentives", label: "Bonus / Incentives (INR)" },
                      { key: "advances", label: "Advances Recovery (INR)" },
                      { key: "deductions", label: "Other Deductions (INR)" },
                      { key: "noticePeriodRecovery", label: "Notice Recovery (INR)" },
                      { key: "taxDeduction", label: "Tax / TDS (INR)" },
                    ].map((f) => (
                      <div key={f.key}>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "#475569" }}>{f.label}</label>
                        <input
                          type="number"
                          value={settlementForm[f.key] ?? 0}
                          onChange={(e) => setSettlementForm((p) => ({ ...p, [f.key]: Number(e.target.value || 0) }))}
                          style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600 }}>Settlement Notes</label>
                    <input
                      value={settlementForm.notes || ""}
                      onChange={(e) => setSettlementForm((p) => ({ ...p, notes: e.target.value }))}
                      placeholder="Notes for F&F statement"
                      style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #CBD5E1", marginTop: 4 }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, padding: 14, background: "#F8FAFC", borderRadius: 10 }}>
                    <div><span style={{ fontSize: 11, color: "#64748B" }}>Gross Earnings</span><div style={{ fontWeight: 800, fontSize: 16 }}>{fmtCurrency(grossPreview)}</div></div>
                    <div><span style={{ fontSize: 11, color: "#64748B" }}>Total Deductions</span><div style={{ fontWeight: 800, fontSize: 16, color: "#DC2626" }}>{fmtCurrency(deductionsPreview)}</div></div>
                    <div><span style={{ fontSize: 11, color: "#64748B" }}>Net Payable</span><div style={{ fontWeight: 800, fontSize: 18, color: PRIMARY }}>{fmtCurrency(netPreview)}</div></div>
                  </div>

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <button disabled={busy} onClick={() => handleCalculateSettlement(false)} style={btnPrimary}>
                      Save &amp; Submit F&amp;F
                    </button>
                    <button disabled={busy} onClick={() => handleApproveSettlement("Approved")} style={{ ...btnGhost, borderColor: "#059669", color: "#059669" }}>
                      Approve F&amp;F
                    </button>
                    <input
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="Payment Ref / UTR"
                      style={{ padding: 8, borderRadius: 8, border: "1px solid #CBD5E1", fontSize: 12 }}
                    />
                    <button disabled={busy} onClick={() => handleApproveSettlement("Paid")} style={{ ...btnGhost }}>
                      Mark Paid
                    </button>
                  </div>
                </div>
              )}

              {activeTab === "documents" && (
                <div style={{ display: "grid", gap: 18 }}>
                  <div style={{ padding: 16, borderRadius: 12, border: "1px solid #E2E8F0" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>Downloadable Exit Documents</div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <button onClick={() => handleDownloadDocument("relieving")} style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <Download size={14} /> Relieving Letter
                      </button>
                      <button onClick={() => handleDownloadDocument("experience")} style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <Download size={14} /> Experience Letter
                      </button>
                      <button onClick={() => handleDownloadDocument("fnf")} style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <Download size={14} /> F&amp;F Settlement Statement
                      </button>
                      <button onClick={() => handleDownloadDocument("clearance")} style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <Download size={14} /> Exit Clearance Report
                      </button>
                    </div>
                  </div>

                  <div style={{ padding: 16, borderRadius: 12, border: "1px solid #FECACA", background: "#FEF2F2" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, color: "#991B1B", marginBottom: 6 }}>
                      <UserX size={16} /> Employee Account Deactivation
                    </div>
                    <p style={{ fontSize: 12, color: "#7F1D1D", margin: "0 0 12px" }}>
                      Deactivates employee login (`isActive = false`), revokes all active sessions &amp; tokens, and marks exit as Completed. All historical employee, attendance, payroll, and leave data is preserved.
                    </p>
                    {selected.deactivation?.isDeactivated ? (
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#166534" }}>
                        Account deactivated on {fmtDate(selected.deactivation.deactivatedAt)} ({selected.deactivation.sessionsRevoked} session(s) revoked).
                      </div>
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                        <label style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <input
                            type="checkbox"
                            checked={forceDeactivate}
                            onChange={(e) => setForceDeactivate(e.target.checked)}
                          />
                          Confirm early deactivation if LWD has not passed
                        </label>
                        <button
                          disabled={busy}
                          onClick={handleDeactivate}
                          style={{ background: "#DC2626", color: "#fff", border: "none", padding: "8px 14px", borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: "pointer" }}
                        >
                          Deactivate Employee Access &amp; Complete Exit
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Complete Audit Trail</div>
                    <div style={{ display: "grid", gap: 8, maxHeight: 220, overflowY: "auto" }}>
                      {[...(selected.auditTrail || [])].reverse().map((a, idx) => (
                        <div key={a._id || idx} style={{ padding: 10, borderRadius: 8, background: "#F8FAFC", border: "1px solid #E2E8F0", fontSize: 12 }}>
                          <strong>{a.action}</strong> ({a.category}) · {fmtDate(a.performedAt)} by {a.performedByName}
                          {a.details && <div style={{ color: "#475569", marginTop: 2 }}>{a.details}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
