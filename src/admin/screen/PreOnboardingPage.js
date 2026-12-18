import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  UserPlus,
  Link2,
  Copy,
  CheckCircle2,
  XCircle,
  FileText,
  RefreshCw,
  Search,
  ExternalLink,
  ShieldCheck,
  RotateCcw,
  Trash2,
  Mail,
  Download,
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
  "Invited",
  "In Progress",
  "Submitted",
  "Under Review",
  "Rejected",
  "Approved",
];

const DOC_OPTIONS = [
  { key: "aadhar", label: "Aadhaar Card" },
  { key: "pan", label: "PAN Card" },
  { key: "resume", label: "Resume / CV" },
  { key: "bank-proof", label: "Bank Proof" },
  { key: "photo-id", label: "Passport Photo" },
  { key: "education", label: "Education Certificate" },
  { key: "experience", label: "Experience Letter" },
  { key: "offer-letter", label: "Signed Offer Letter" },
];

const statusTone = (status, activated) => {
  if (activated) return "green";
  if (status === "Approved") return "green";
  if (status === "Rejected") return "red";
  if (status === "Submitted" || status === "Under Review") return "amber";
  return "blue";
};

const formatDate = (raw) => {
  if (!raw) return "—";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const PreOnboardingPage = () => {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  // Create Candidate Modal
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newForm, setNewForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    candidateCategory: "office",
    designation: "",
    expectedJoiningDate: "",
    requiredDocuments: ["aadhar", "pan", "resume", "bank-proof", "photo-id"],
  });

  // Review Drawer/Modal
  const [reviewCandidate, setReviewCandidate] = useState(null);
  const [rejectDoc, setRejectDoc] = useState(null);
  const [rejectRemarks, setRejectRemarks] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);

  // Create Employee Confirmation Modal
  const [activateCandidate, setActivateCandidate] = useState(null);
  const [activateForm, setActivateForm] = useState({
    employeeId: "",
    password: "",
    role: "employee",
    weekendType: "sunday",
    probationPeriodMonths: 6,
  });
  const [activating, setActivating] = useState(false);

  // Offer Letter Modal
  const [offerCandidate, setOfferCandidate] = useState(null);
  const [offerForm, setOfferForm] = useState({
    offeredSalary: "",
    joiningDate: "",
    workLocation: "",
    remarks: "",
  });
  const [offerBusy, setOfferBusy] = useState(false);

  const openOfferModal = (c) => {
    setOfferCandidate(c);
    const jd = c.offerLetter?.joiningDate || c.expectedJoiningDate;
    setOfferForm({
      offeredSalary: c.offerLetter?.offeredSalary || "",
      joiningDate: jd ? new Date(jd).toISOString().slice(0, 10) : "",
      workLocation: c.offerLetter?.workLocation || "",
      remarks: c.offerLetter?.remarks || "",
    });
  };

  const handlePreviewOfferLetter = async () => {
    if (!offerCandidate) return;
    setOfferBusy(true);
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const params = new URLSearchParams();
      if (offerForm.offeredSalary !== "") params.set("offeredSalary", offerForm.offeredSalary);
      if (offerForm.joiningDate) params.set("joiningDate", offerForm.joiningDate);
      if (offerForm.workLocation) params.set("workLocation", offerForm.workLocation);
      if (offerForm.remarks) params.set("remarks", offerForm.remarks);

      const res = await fetch(
        `${BASE_URL}/pre-onboarding/${offerCandidate._id}/offer-letter?${params.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to generate offer letter");
      }
      const html = await res.text();
      const win = window.open("", "_blank");
      if (win) {
        win.document.open();
        win.document.write(html);
        win.document.close();
      }
      fetchCandidates();
    } catch (err) {
      setError(err.message || "Failed to preview offer letter");
    } finally {
      setOfferBusy(false);
    }
  };

  const handleSendOfferLetter = async (e) => {
    e.preventDefault();
    if (!offerCandidate) return;
    setOfferBusy(true);
    setError("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(
        `${BASE_URL}/pre-onboarding/${offerCandidate._id}/offer-letter/send`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            offeredSalary: offerForm.offeredSalary ? Number(offerForm.offeredSalary) : 0,
            joiningDate: offerForm.joiningDate || undefined,
            workLocation: offerForm.workLocation,
            remarks: offerForm.remarks,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Failed to send offer letter");
      setOfferCandidate(json.data);
      fetchCandidates();
      showToast(json.message || `Offer letter sent to ${offerCandidate.email}`);
    } catch (err) {
      setError(err.message || "Failed to send offer letter");
    } finally {
      setOfferBusy(false);
    }
  };

  const showToast = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4500);
  };

  const fetchCandidates = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(`${BASE_URL}/pre-onboarding`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load candidates");
      }
      setCandidates(Array.isArray(json.data) ? json.data : []);
    } catch (err) {
      setError(err.message || "Failed to load pre-onboarding candidates");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  const copyInviteLink = async (c) => {
    if (!c?.portalPath) return;
    const url = `${window.location.origin}${c.portalPath}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Copied onboarding link for ${c.firstName} ${c.lastName}`);
    } catch (_) {
      showToast(url);
    }
  };

  const handleCreateCandidate = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(`${BASE_URL}/pre-onboarding`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newForm),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Failed to create candidate");
      setShowCreate(false);
      setNewForm({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        candidateCategory: "office",
        designation: "",
        expectedJoiningDate: "",
        requiredDocuments: ["aadhar", "pan", "resume", "bank-proof", "photo-id"],
      });
      showToast("Candidate profile created & secure link generated.");
      await fetchCandidates();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleRegenerateLink = async (c) => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(`${BASE_URL}/pre-onboarding/${c._id}/regenerate-link`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Failed to regenerate link");
      showToast("New onboarding link generated.");
      await fetchCandidates();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReviewDoc = async (candidateId, docId, decision, remarks = "") => {
    setReviewBusy(true);
    setError("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(
        `${BASE_URL}/pre-onboarding/${candidateId}/documents/${docId}/review`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ decision, remarks }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Review failed");
      setReviewCandidate(json.data);
      setRejectDoc(null);
      setRejectRemarks("");
      showToast(`Document ${decision === "approve" ? "approved" : "rejected"}.`);
      await fetchCandidates();
    } catch (err) {
      setError(err.message);
    } finally {
      setReviewBusy(false);
    }
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    if (!activateCandidate) return;
    setActivating(true);
    setError("");
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const payload = {
        ...activateForm,
        employeeId: activateForm.employeeId.trim() || undefined,
      };
      const res = await fetch(
        `${BASE_URL}/pre-onboarding/${activateCandidate._id}/create-employee`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Activation failed");
      setActivateCandidate(null);
      setReviewCandidate(null);
      showToast(json.message || "Employee created and activated!");
      await fetchCandidates();
    } catch (err) {
      setError(err.message);
    } finally {
      setActivating(false);
    }
  };

  const handleDeleteCandidate = async (c) => {
    if (!window.confirm(`Delete pre-onboarding record for ${c.firstName} ${c.lastName}?`)) return;
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(`${BASE_URL}/pre-onboarding/${c._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Delete failed");
      showToast("Candidate deleted.");
      await fetchCandidates();
    } catch (err) {
      setError(err.message);
    }
  };

  const stats = useMemo(() => ({
    invited: candidates.filter((c) => c.status === "Invited").length,
    inProgress: candidates.filter((c) => c.status === "In Progress" || c.status === "Submitted" || c.status === "Under Review").length,
    rejected: candidates.filter((c) => c.status === "Rejected").length,
    approved: candidates.filter((c) => c.status === "Approved" && !c.activated).length,
    activated: candidates.filter((c) => c.activated).length,
  }), [candidates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates.filter((c) => {
      if (statusFilter !== "All" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.designation || "").toLowerCase().includes(q) ||
        (c.activatedEmployeeId || "").toLowerCase().includes(q)
      );
    });
  }, [candidates, statusFilter, search]);

  return (
    <>
      <GlobalStyles />
      <GlobalStylesV2 />

      <div style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font, color: "#1a1d29" }}>
        {/* Header */}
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
              <IconChip tone="blue" size={30}>
                <ShieldCheck size={16} />
              </IconChip>
              <div>
                <h1 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: "#1a1d29" }}>
                  Pre-Onboarding
                </h1>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#6b7280" }}>
                  Verify candidate details & documents before creating SCAIL HRMS employee accounts
                </p>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button className="ds-btn-ghost" onClick={fetchCandidates} disabled={loading} style={btnGhost}>
                <RefreshCw size={13} style={{ animation: loading ? "spin 0.8s linear infinite" : "none" }} />
                Refresh
              </button>
              <button
                onClick={() => setShowCreate(true)}
                style={{
                  padding: "8px 14px",
                  borderRadius: 9,
                  border: "none",
                  background: PRIMARY,
                  color: "#fff",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <UserPlus size={14} />
                New Candidate
              </button>
            </div>
          </div>
        </div>

        <main style={{ padding: "20px 12px 48px" }}>
          {notice && (
            <div style={{ marginBottom: 14, padding: "10px 14px", borderRadius: 10, background: COLORS.green.bg, border: `1px solid ${COLORS.green.border}`, color: COLORS.green.text, fontSize: 13, fontWeight: 600 }}>
              {notice}
            </div>
          )}
          {error && (
            <div style={{ marginBottom: 14, padding: "10px 14px", borderRadius: 10, background: COLORS.red.bg, border: `1px solid ${COLORS.red.border}`, color: COLORS.red.text, fontSize: 13, fontWeight: 600 }}>
              {error}
            </div>
          )}

          {/* KPI Strip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))", gap: 12, marginBottom: 18 }}>
            {[
              { label: "Invited", value: stats.invited, tone: "blue" },
              { label: "In Review / Progress", value: stats.inProgress, tone: "amber" },
              { label: "Docs Rejected", value: stats.rejected, tone: "red" },
              { label: "Ready to Activate", value: stats.approved, tone: "green" },
              { label: "Activated Employees", value: stats.activated, tone: "green" },
            ].map((k) => (
              <Card key={k.label} style={{ padding: "14px 16px" }}>
                <div style={{ fontSize: 11.5, color: "#6b7280", fontWeight: 600 }}>{k.label}</div>
                <div style={{ marginTop: 6, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 22, fontWeight: 700 }}>{k.value}</span>
                  <Badge tone={k.tone}>{k.label.split(" ")[0]}</Badge>
                </div>
              </Card>
            ))}
          </div>

          {/* Filters */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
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
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "0 12px", height: 36, minWidth: 250, border: "0.5px solid #e5e7eb", borderRadius: 8, background: CARD_BG }}>
              <Search size={14} color="#9ca3af" />
              <input
                type="text"
                placeholder="Search candidate, email, role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ border: "none", outline: "none", background: "transparent", width: "100%", fontSize: 12.5 }}
              />
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <Card style={{ padding: 40, textAlign: "center" }}>
              <Spinner size={26} color="#e5e7eb" accent={PRIMARY} />
              <p style={{ margin: "10px 0 0", fontSize: 13, color: "#6b7280" }}>Loading candidates…</p>
            </Card>
          ) : filtered.length === 0 ? (
            <Card style={{ padding: 40, textAlign: "center", color: "#6b7280" }}>
              No pre-onboarding candidates found. Click <strong>New Candidate</strong> to invite one.
            </Card>
          ) : (
            <Card style={{ padding: 0, overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 920 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #f1f5f9", background: "#f8fafc", textAlign: "left" }}>
                    {["Candidate", "Category", "Designation", "Documents", "Status", "Link / Activation", "Actions"].map((col) => (
                      <th key={col} style={{ padding: "12px 14px", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#64748b" }}>
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => {
                    const reqCount = (c.requiredDocuments || []).length;
                    const approvedCount = (c.requiredDocuments || []).filter((rt) =>
                      (c.documents || []).some((d) => d.type === rt && d.status === "approved")
                    ).length;

                    return (
                      <tr key={c._id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "12px 14px" }}>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{c.firstName} {c.lastName}</div>
                          <div style={{ fontSize: 11.5, color: "#64748b" }}>{c.email}</div>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <Badge tone={c.candidateCategory === "site" ? "amber" : "blue"}>
                            {c.candidateCategory === "site" ? "Site (SCAIPLS)" : "Office (SCAIPLH)"}
                          </Badge>
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: 12.5, color: "#475569" }}>
                          {c.designation || "—"}
                          {c.expectedJoiningDate && (
                            <div style={{ fontSize: 11, color: "#94a3b8" }}>Join: {formatDate(c.expectedJoiningDate)}</div>
                          )}
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: 12.5, fontWeight: 600 }}>
                          {approvedCount} / {reqCount} approved
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <Badge tone={statusTone(c.status, c.activated)} dot>
                            {c.activated ? `Activated (${c.activatedEmployeeId})` : c.status}
                          </Badge>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          {c.activated ? (
                            <span style={{ fontSize: 12, fontWeight: 600, color: "#15803d" }}>
                              ID: {c.activatedEmployeeId}
                            </span>
                          ) : (
                            <div style={{ display: "flex", gap: 6 }}>
                              <button onClick={() => copyInviteLink(c)} title="Copy Onboarding Link" style={{ padding: "4px 9px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", fontSize: 11.5, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}>
                                <Copy size={12} /> Copy Link
                              </button>
                              <button onClick={() => handleRegenerateLink(c)} title="Regenerate Token" style={{ padding: "4px 7px", borderRadius: 6, border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer" }}>
                                <RotateCcw size={12} />
                              </button>
                            </div>
                          )}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <button
                              onClick={() => setReviewCandidate(c)}
                              style={{ padding: "5px 10px", borderRadius: 7, border: "1px solid #cbd5e1", background: "#fff", fontSize: 11.5, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                            >
                              <FileText size={13} /> Review
                            </button>
                            {c.allRequiredApproved && (
                              <button
                                onClick={() => openOfferModal(c)}
                                style={{ padding: "5px 10px", borderRadius: 7, border: "1px solid #bfdbfe", background: "#eff6ff", color: "#1d4ed8", fontSize: 11.5, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                              >
                                <Mail size={13} /> Offer Letter
                              </button>
                            )}
                            {c.allRequiredApproved && !c.activated && (
                              <button
                                onClick={() => {
                                  setActivateCandidate(c);
                                  setActivateForm({
                                    employeeId: "",
                                    password: "",
                                    role: "employee",
                                    weekendType: c.candidateCategory === "site" ? "none" : "sunday",
                                    probationPeriodMonths: 6,
                                  });
                                }}
                                style={{ padding: "5px 10px", borderRadius: 7, border: "none", background: "#16a34a", color: "#fff", fontSize: 11.5, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                              >
                                <UserPlus size={13} /> Create Employee
                              </button>
                            )}
                            {!c.activated && (
                              <button onClick={() => handleDeleteCandidate(c)} title="Delete" style={{ padding: "5px 7px", borderRadius: 7, border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", cursor: "pointer" }}>
                                <Trash2 size={13} />
                              </button>
                            )}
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

        {/* Create Candidate Modal */}
        {showCreate && (
          <div onClick={() => !creating && setShowCreate(false)} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: 16 }}>
            <form onSubmit={handleCreateCandidate} onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 520, background: "#fff", borderRadius: 16, padding: 22, maxHeight: "90vh", overflowY: "auto" }}>
              <h3 style={{ margin: "0 0 14px", fontSize: 17, fontWeight: 700 }}>New Pre-Onboarding Candidate</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>First Name *</label>
                  <input required value={newForm.firstName} onChange={(e) => setNewForm({ ...newForm, firstName: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Last Name *</label>
                  <input required value={newForm.lastName} onChange={(e) => setNewForm({ ...newForm, lastName: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Email *</label>
                  <input type="email" required value={newForm.email} onChange={(e) => setNewForm({ ...newForm, email: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Phone</label>
                  <input value={newForm.phone} onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Employee Category</label>
                  <select value={newForm.candidateCategory} onChange={(e) => setNewForm({ ...newForm, candidateCategory: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}>
                    <option value="office">Office (SCAIPLH)</option>
                    <option value="site">Site (SCAIPLS)</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Designation</label>
                  <input value={newForm.designation} onChange={(e) => setNewForm({ ...newForm, designation: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }} />
                </div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Expected Joining Date</label>
                <input type="date" value={newForm.expectedJoiningDate} onChange={(e) => setNewForm({ ...newForm, expectedJoiningDate: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }} />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 6 }}>Required Documents</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {DOC_OPTIONS.map((d) => {
                    const checked = newForm.requiredDocuments.includes(d.key);
                    return (
                      <label key={d.key} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewForm((prev) => ({
                              ...prev,
                              requiredDocuments: checked
                                ? prev.requiredDocuments.filter((x) => x !== d.key)
                                : [...prev.requiredDocuments, d.key],
                            }))
                          }
                        />
                        {d.label}
                      </label>
                    );
                  })}
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" onClick={() => setShowCreate(false)} style={btnGhost}>Cancel</button>
                <button type="submit" disabled={creating} style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: PRIMARY, color: "#fff", fontWeight: 600, cursor: "pointer" }}>
                  {creating ? "Creating..." : "Create & Generate Link"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Review Candidate Modal */}
        {reviewCandidate && (
          <div onClick={() => setReviewCandidate(null)} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: 16 }}>
            <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 640, background: "#fff", borderRadius: 16, padding: 22, maxHeight: "88vh", overflowY: "auto" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
                    {reviewCandidate.firstName} {reviewCandidate.lastName}
                  </h3>
                  <div style={{ fontSize: 12, color: "#64748b" }}>{reviewCandidate.email} • {reviewCandidate.phone || "No phone"}</div>
                </div>
                <Badge tone={statusTone(reviewCandidate.status, reviewCandidate.activated)} dot>
                  {reviewCandidate.activated ? `Activated (${reviewCandidate.activatedEmployeeId})` : reviewCandidate.status}
                </Badge>
              </div>

              {!reviewCandidate.activated && reviewCandidate.portalPath && (
                <div style={{ padding: "10px 12px", borderRadius: 10, background: "#f8fafc", border: "1px solid #e2e8f0", marginBottom: 14, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ fontSize: 12, color: "#334155", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    <Link2 size={13} style={{ verticalAlign: "middle", marginRight: 6 }} />
                    {`${window.location.origin}${reviewCandidate.portalPath}`}
                  </div>
                  <button onClick={() => copyInviteLink(reviewCandidate)} style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}>
                    Copy
                  </button>
                </div>
              )}

              {/* Personal Details */}
              <div style={{ padding: 12, borderRadius: 10, background: "#f8fafc", border: "1px solid #e2e8f0", marginBottom: 14 }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "#64748b", marginBottom: 8 }}>Personal Details</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12.5 }}>
                  <div><strong>Address:</strong> {reviewCandidate.personalDetails?.address || "—"}</div>
                  <div><strong>DOB / Gender:</strong> {reviewCandidate.personalDetails?.dateOfBirth || "—"} / {reviewCandidate.personalDetails?.gender || "—"}</div>
                  <div><strong>PAN:</strong> {reviewCandidate.personalDetails?.panNumber || "—"}</div>
                  <div><strong>Aadhaar:</strong> {reviewCandidate.personalDetails?.aadhaarNumber || "—"}</div>
                  <div><strong>Bank:</strong> {reviewCandidate.personalDetails?.bankName || "—"} ({reviewCandidate.personalDetails?.ifscCode || "—"})</div>
                  <div><strong>Account #:</strong> {reviewCandidate.personalDetails?.bankAccountNumber || "—"}</div>
                </div>
              </div>

              {/* Documents */}
              <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", color: "#64748b", marginBottom: 8 }}>
                Uploaded Documents ({(reviewCandidate.documents || []).length} / {(reviewCandidate.requiredDocuments || []).length} required)
              </div>

              {(reviewCandidate.documents || []).length === 0 ? (
                <div style={{ padding: 16, borderRadius: 10, border: "1px dashed #cbd5e1", textAlign: "center", fontSize: 12.5, color: "#64748b", marginBottom: 14 }}>
                  Candidate has not uploaded any documents yet.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
                  {reviewCandidate.documents.map((doc) => (
                    <div key={doc._id} style={{ padding: 12, borderRadius: 10, border: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{doc.label || doc.type}</div>
                        <div style={{ fontSize: 11.5, color: "#64748b" }}>{doc.fileName}</div>
                        {doc.remarks && (
                          <div style={{ fontSize: 11.5, color: doc.status === "rejected" ? "#dc2626" : "#475569", marginTop: 3 }}>
                            Remarks: {doc.remarks}
                          </div>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Badge tone={doc.status === "approved" ? "green" : doc.status === "rejected" ? "red" : "amber"}>
                          {doc.status}
                        </Badge>
                        {doc.signedUrl && (
                          <a href={doc.signedUrl} target="_blank" rel="noopener noreferrer" style={{ padding: "5px 8px", borderRadius: 6, border: "1px solid #cbd5e1", color: "#334155", textDecoration: "none", fontSize: 11.5, display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <ExternalLink size={12} /> View
                          </a>
                        )}
                        {!reviewCandidate.activated && doc.status !== "approved" && (
                          <button disabled={reviewBusy} onClick={() => handleReviewDoc(reviewCandidate._id, doc._id, "approve")} style={{ padding: "5px 9px", borderRadius: 6, border: "none", background: "#16a34a", color: "#fff", fontSize: 11.5, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <CheckCircle2 size={12} /> Approve
                          </button>
                        )}
                        {!reviewCandidate.activated && doc.status !== "rejected" && (
                          <button disabled={reviewBusy} onClick={() => { setRejectDoc(doc); setRejectRemarks(""); }} style={{ padding: "5px 9px", borderRadius: 6, border: "1px solid #fecaca", background: "#fef2f2", color: "#dc2626", fontSize: 11.5, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <XCircle size={12} /> Reject
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {rejectDoc && (
                <div style={{ padding: 12, borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", marginBottom: 14 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: "#b91c1c", marginBottom: 6 }}>
                    Reject {rejectDoc.label || rejectDoc.type}
                  </div>
                  <input
                    value={rejectRemarks}
                    onChange={(e) => setRejectRemarks(e.target.value)}
                    placeholder="Enter reason for rejection (shown to candidate)..."
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #fca5a5", marginBottom: 8, boxSizing: "border-box" }}
                  />
                  <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                    <button onClick={() => setRejectDoc(null)} style={btnGhost}>Cancel</button>
                    <button
                      disabled={reviewBusy || !rejectRemarks.trim()}
                      onClick={() => handleReviewDoc(reviewCandidate._id, rejectDoc._id, "reject", rejectRemarks)}
                      style={{ padding: "6px 12px", borderRadius: 7, border: "none", background: "#dc2626", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
                    >
                      Confirm Reject
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                {reviewCandidate.allRequiredApproved && !reviewCandidate.activated && (
                  <button
                    onClick={() => {
                      setActivateCandidate(reviewCandidate);
                      setActivateForm({
                        employeeId: "",
                        password: "",
                        role: "employee",
                        weekendType: reviewCandidate.candidateCategory === "site" ? "none" : "sunday",
                        probationPeriodMonths: 6,
                      });
                    }}
                    style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: "#16a34a", color: "#fff", fontWeight: 700, cursor: "pointer" }}
                  >
                    Create Employee
                  </button>
                )}
                <button onClick={() => setReviewCandidate(null)} style={btnGhost}>Close</button>
              </div>
            </div>
          </div>
        )}

        {/* Create Employee Confirmation Modal */}
        {activateCandidate && (
          <div onClick={() => !activating && setActivateCandidate(null)} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1200, padding: 16 }}>
            <form onSubmit={handleCreateEmployee} onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 440, background: "#fff", borderRadius: 16, padding: 22 }}>
              <h3 style={{ margin: "0 0 6px", fontSize: 16.5, fontWeight: 700 }}>Create Official Employee Account</h3>
              <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "#64748b" }}>
                All required documents are approved for {activateCandidate.firstName} {activateCandidate.lastName}. Confirm below to generate their SCAIL HRMS account.
              </p>

              <div style={{ marginBottom: 10 }}>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Official Employee ID (leave blank to auto-generate)</label>
                <input
                  value={activateForm.employeeId}
                  onChange={(e) => setActivateForm({ ...activateForm, employeeId: e.target.value })}
                  placeholder={activateCandidate.candidateCategory === "site" ? "Auto: SCAIPLS..." : "Auto: SCAIPLH..."}
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }}
                />
              </div>
              <div style={{ marginBottom: 10 }}>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Temporary Login Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={activateForm.password}
                  onChange={(e) => setActivateForm({ ...activateForm, password: e.target.value })}
                  placeholder="Minimum 6 characters"
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Weekend Type</label>
                  <select
                    disabled={activateCandidate.candidateCategory === "site"}
                    value={activateCandidate.candidateCategory === "site" ? "none" : activateForm.weekendType}
                    onChange={(e) => setActivateForm({ ...activateForm, weekendType: e.target.value })}
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}
                  >
                    {activateCandidate.candidateCategory === "site" ? (
                      <option value="none">No Weekly Off (Site)</option>
                    ) : (
                      <>
                        <option value="sunday">Sunday Only</option>
                        <option value="saturday_sunday">Saturday Sunday</option>
                      </>
                    )}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Probation (Months)</label>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    value={activateForm.probationPeriodMonths}
                    onChange={(e) => setActivateForm({ ...activateForm, probationPeriodMonths: Number(e.target.value) })}
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }}
                  />
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" onClick={() => setActivateCandidate(null)} style={btnGhost}>Cancel</button>
                <button type="submit" disabled={activating} style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#16a34a", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
                  {activating ? "Creating..." : "Confirm & Activate"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Offer Letter Modal */}
        {offerCandidate && (
          <div onClick={() => !offerBusy && setOfferCandidate(null)} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: 16 }}>
            <form onSubmit={handleSendOfferLetter} onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 500, background: "#fff", borderRadius: 16, padding: 22 }}>
              <h3 style={{ margin: "0 0 4px", fontSize: 17, fontWeight: 700 }}>Generate &amp; Send Offer Letter</h3>
              <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "#64748b" }}>
                Candidate: <strong>{offerCandidate.fullName}</strong> ({offerCandidate.email})
              </p>

              {offerCandidate.offerLetter?.sentAt && (
                <div style={{ marginBottom: 12, padding: "8px 12px", borderRadius: 8, background: "#dcfce7", color: "#166534", fontSize: 12, fontWeight: 600 }}>
                  Offer letter last sent to {offerCandidate.offerLetter.sentTo} on {formatDate(offerCandidate.offerLetter.sentAt)}
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Offered CTC / Salary (INR)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 50000"
                    value={offerForm.offeredSalary}
                    onChange={(e) => setOfferForm({ ...offerForm, offeredSalary: e.target.value })}
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Joining Date</label>
                  <input
                    type="date"
                    value={offerForm.joiningDate}
                    onChange={(e) => setOfferForm({ ...offerForm, joiningDate: e.target.value })}
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Work Location</label>
                <input
                  placeholder="e.g. Noida Head Office / Site"
                  value={offerForm.workLocation}
                  onChange={(e) => setOfferForm({ ...offerForm, workLocation: e.target.value })}
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Additional Terms / Remarks</label>
                <textarea
                  rows={3}
                  placeholder="Optional probation terms, reporting time, or welcome note..."
                  value={offerForm.remarks}
                  onChange={(e) => setOfferForm({ ...offerForm, remarks: e.target.value })}
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4, boxSizing: "border-box" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <button
                  type="button"
                  disabled={offerBusy}
                  onClick={handlePreviewOfferLetter}
                  style={{ ...btnGhost, display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <Download size={14} /> Preview / Print
                </button>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" onClick={() => setOfferCandidate(null)} style={btnGhost}>Close</button>
                  <button
                    type="submit"
                    disabled={offerBusy}
                    style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: PRIMARY, color: "#fff", fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}
                  >
                    <Mail size={14} /> {offerBusy ? "Sending..." : "Send to Email"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </>
  );
};

export default PreOnboardingPage;
