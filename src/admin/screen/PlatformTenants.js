// src/admin/screen/PlatformTenants.js
import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import PlatformApi from "../api/PlatformApi";
import {
  GlobalStyles,
  GlobalStylesV2,
  CardV2,
  Badge,
  PRIMARY,
  COLORS,
  font,
  mono,
} from "../designSystem";

export default function PlatformTenants() {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";

  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Modals state
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState(false);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [limitForm, setLimitForm] = useState({
    maxEmployees: 50,
    storageGb: 5,
    maxAdmins: 5,
  });

  useEffect(() => {
    fetchTenants();
  }, [statusFilter]);

  const fetchTenants = async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (statusFilter !== "all") params.status = statusFilter;
      const res = await PlatformApi.getOrganizations(params);
      if (res.success && res.organizations) {
        setOrganizations(res.organizations);
      }
    } catch (err) {
      console.error("Error fetching tenants:", err);
      setErrorMessage("Failed to load organizations");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orgId, newStatus, reason = "") => {
    try {
      const res = await PlatformApi.updateOrganizationStatus(orgId, newStatus, reason);
      if (res.success) {
        setMessage(`Organization status updated to "${newStatus}".`);
        setShowSuspendModal(false);
        setSuspendReason("");
        fetchTenants();
      } else {
        setErrorMessage(res.message || "Failed to update status");
      }
    } catch (err) {
      setErrorMessage("Error updating tenant status");
    }
    setTimeout(() => { setMessage(""); setErrorMessage(""); }, 4500);
  };

  const handleExtendTrial = async (orgId, days = 14) => {
    try {
      const res = await PlatformApi.extendTrial(orgId, days);
      if (res.success) {
        setMessage(`Free trial extended by ${days} days.`);
        fetchTenants();
      } else {
        setErrorMessage(res.message || "Failed to extend trial");
      }
    } catch (err) {
      setErrorMessage("Error extending trial");
    }
    setTimeout(() => { setMessage(""); setErrorMessage(""); }, 4500);
  };

  const handleSaveLimits = async (e) => {
    e.preventDefault();
    if (!selectedOrg) return;
    try {
      const res = await PlatformApi.overrideLimits(selectedOrg._id, {
        maxEmployees: Number(limitForm.maxEmployees),
        storageGb: Number(limitForm.storageGb),
        maxAdmins: Number(limitForm.maxAdmins),
      });
      if (res.success) {
        setMessage(`Limits updated for ${selectedOrg.name}.`);
        setShowLimitModal(false);
        fetchTenants();
      } else {
        setErrorMessage(res.message || "Failed to update limits");
      }
    } catch (err) {
      setErrorMessage("Error saving limits");
    }
    setTimeout(() => { setMessage(""); setErrorMessage(""); }, 4500);
  };

  const openLimitsModal = (org) => {
    setSelectedOrg(org);
    setLimitForm({
      maxEmployees: org.limits?.maxEmployees || 50,
      storageGb: org.limits?.storageGb || 5,
      maxAdmins: org.limits?.maxAdmins || 5,
    });
    setShowLimitModal(true);
  };

  const openSuspendModal = (org) => {
    setSelectedOrg(org);
    setSuspendReason("");
    setShowSuspendModal(true);
  };

  const openDetailModal = (org) => {
    setSelectedOrg(org);
    setShowDetailModal(true);
  };

  const filtered = organizations.filter((org) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !search ||
      org.name?.toLowerCase().includes(q) ||
      org.companyCode?.toLowerCase().includes(q) ||
      org.slug?.toLowerCase().includes(q) ||
      org.contactEmail?.toLowerCase().includes(q) ||
      org.adminName?.toLowerCase().includes(q);

    return matchesSearch;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case "active":
        return <Badge tone="green" dot>Active</Badge>;
      case "trialing":
        return <Badge tone="blue" dot>Trialing</Badge>;
      case "suspended":
        return <Badge tone="red" dot>Suspended</Badge>;
      case "expired":
        return <Badge tone="amber" dot>Expired</Badge>;
      default:
        return <Badge tone="slate">{status || "Unknown"}</Badge>;
    }
  };

  return (
    <>
      <GlobalStyles />
      <GlobalStylesV2 />

      <div
        className="ds-root"
        style={{
          padding: "28px 36px 60px",
          fontFamily: font,
          maxWidth: 1440,
          margin: "0 auto",
          color: "#1a1d29",
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h1 style={{ fontSize: 24, fontWeight: 700, color: "#111827", margin: 0 }}>
                  Customer Organizations Directory
                </h1>
                <Badge tone="purple">Multi-Tenant Management</Badge>
              </div>
              <p style={{ fontSize: 13.5, color: "#6b7280", margin: "4px 0 0" }}>
                Oversee customer companies, license status, employee capacity limits, and operational lifecycle.
              </p>
            </div>

            <button
              onClick={fetchTenants}
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "8px 16px",
                borderRadius: 8,
                background: "#f3f4f6",
                color: "#374151",
                border: "1px solid #e5e7eb",
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              ↻ Refresh
            </button>
          </div>
        </div>

        {/* Alerts */}
        {message && (
          <div style={{ padding: "12px 18px", borderRadius: 8, background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", fontSize: 13.5, marginBottom: 18, fontWeight: 500 }}>
            ✓ {message}
          </div>
        )}
        {errorMessage && (
          <div style={{ padding: "12px 18px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13.5, marginBottom: 18, fontWeight: 500 }}>
            ✕ {errorMessage}
          </div>
        )}

        {/* Filter & Search Bar */}
        <CardV2 style={{ padding: "18px 22px", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: 12, flex: "1 1 340px", alignItems: "center" }}>
              <input
                type="text"
                placeholder="Search by company name, code, slug, or contact email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 14px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  fontSize: 13.5,
                  outline: "none",
                }}
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#9ca3af",
                    cursor: "pointer",
                    fontSize: 14,
                    padding: "0 6px",
                  }}
                >
                  ✕
                </button>
              )}
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <label style={{ fontSize: 13, fontWeight: 600, color: "#4b5563" }}>Status:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  fontSize: 13,
                  outline: "none",
                  background: "#fff",
                }}
              >
                <option value="all">All Statuses ({organizations.length})</option>
                <option value="active">Active Only</option>
                <option value="trialing">Free Trialing</option>
                <option value="suspended">Suspended</option>
                <option value="expired">Expired</option>
              </select>
            </div>
          </div>
        </CardV2>

        {/* Organizations Table */}
        <CardV2 style={{ padding: "20px 24px" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Organization</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Permanent Code</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Plan Tier</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Status</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Capacity Utilization</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Admin Contact</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Created</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ padding: "40px", textAlign: "center", color: "#9ca3af", fontSize: 13.5 }}>
                      {loading ? "Loading organizations..." : "No organizations matching your search criteria."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((org) => {
                    const empCount = org.employeeCount || 0;
                    const maxEmp = org.limits?.maxEmployees || 50;
                    const utilPercent = Math.min(100, Math.round((empCount / maxEmp) * 100));
                    const isNearLimit = utilPercent >= 80;

                    return (
                      <tr key={org._id} style={{ borderBottom: "1px solid #f9fafb" }}>
                        <td style={{ padding: "14px" }}>
                          <div style={{ fontWeight: 600, color: "#111827", fontSize: 14 }}>
                            {org.name}
                          </div>
                          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>
                            <code>{org.slug}.staffsync.com</code>
                          </div>
                        </td>
                        <td style={{ padding: "14px", fontFamily: mono, fontSize: 13, color: PRIMARY, fontWeight: 700 }}>
                          {org.companyCode}
                        </td>
                        <td style={{ padding: "14px", fontSize: 12.5 }}>
                          <span
                            style={{
                              padding: "3px 8px",
                              borderRadius: 6,
                              background: "#eef2ff",
                              color: "#4f46e5",
                              fontWeight: 600,
                              fontSize: 11.5,
                            }}
                          >
                            {org.plan?.name || "Standard"}
                          </span>
                        </td>
                        <td style={{ padding: "14px" }}>
                          {getStatusBadge(org.status)}
                        </td>
                        <td style={{ padding: "14px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                            <span style={{ fontWeight: 600, color: isNearLimit ? "#b45309" : "#374151" }}>
                              {empCount} / {maxEmp} staff
                            </span>
                            <span style={{ color: "#6b7280" }}>{utilPercent}%</span>
                          </div>
                          <div style={{ width: 120, height: 6, background: "#f3f4f6", borderRadius: 3, overflow: "hidden" }}>
                            <div
                              style={{
                                width: `${utilPercent}%`,
                                height: "100%",
                                background: isNearLimit ? "#f59e0b" : "#10b981",
                                borderRadius: 3,
                              }}
                            />
                          </div>
                        </td>
                        <td style={{ padding: "14px", fontSize: 12.5, color: "#4b5563" }}>
                          <div>{org.adminName || "Tenant Admin"}</div>
                          <div style={{ fontSize: 11.5, color: "#9ca3af" }}>{org.contactEmail}</div>
                        </td>
                        <td style={{ padding: "14px", fontSize: 12.5, color: "#6b7280" }}>
                          {new Date(org.createdAt).toLocaleDateString()}
                        </td>
                        <td style={{ padding: "14px", textAlign: "right" }}>
                          <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                            <button
                              onClick={() => openDetailModal(org)}
                              title="View Full Profile"
                              style={{
                                padding: "5px 10px",
                                borderRadius: 6,
                                background: "#f3f4f6",
                                border: "1px solid #e5e7eb",
                                fontSize: 12,
                                fontWeight: 600,
                                color: "#374151",
                                cursor: "pointer",
                              }}
                            >
                              Inspect
                            </button>

                            <button
                              onClick={() => openLimitsModal(org)}
                              title="Override Limits"
                              style={{
                                padding: "5px 10px",
                                borderRadius: 6,
                                background: "#eef2ff",
                                border: "1px solid #c7d2fe",
                                fontSize: 12,
                                fontWeight: 600,
                                color: PRIMARY,
                                cursor: "pointer",
                              }}
                            >
                              Limits
                            </button>

                            {org.status === "suspended" ? (
                              <button
                                onClick={() => handleStatusChange(org._id, "active")}
                                style={{
                                  padding: "5px 10px",
                                  borderRadius: 6,
                                  background: "#ecfdf5",
                                  border: "1px solid #a7f3d0",
                                  fontSize: 12,
                                  fontWeight: 600,
                                  color: "#059669",
                                  cursor: "pointer",
                                }}
                              >
                                Activate
                              </button>
                            ) : (
                              <button
                                onClick={() => openSuspendModal(org)}
                                style={{
                                  padding: "5px 10px",
                                  borderRadius: 6,
                                  background: "#fef2f2",
                                  border: "1px solid #fecaca",
                                  fontSize: 12,
                                  fontWeight: 600,
                                  color: "#dc2626",
                                  cursor: "pointer",
                                }}
                              >
                                Suspend
                              </button>
                            )}

                            {org.status === "trialing" && (
                              <button
                                onClick={() => handleExtendTrial(org._id, 14)}
                                title="Add 14 Days to Free Trial"
                                style={{
                                  padding: "5px 10px",
                                  borderRadius: 6,
                                  background: "#fffbeb",
                                  border: "1px solid #fde68a",
                                  fontSize: 12,
                                  fontWeight: 600,
                                  color: "#b45309",
                                  cursor: "pointer",
                                }}
                              >
                                +14d
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardV2>

        {/* Modal 1: Organization Detail Profile Modal */}
        {showDetailModal && selectedOrg && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(17, 24, 39, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: 20,
            }}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: 14,
                maxWidth: 640,
                width: "100%",
                maxHeight: "90vh",
                overflowY: "auto",
                padding: "28px 32px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                <div>
                  <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: "#111827" }}>
                    {selectedOrg.name}
                  </h2>
                  <div style={{ fontSize: 13, color: "#6b7280", marginTop: 4 }}>
                    Permanent Company Code: <strong style={{ color: PRIMARY, fontFamily: mono }}>{selectedOrg.companyCode}</strong>
                  </div>
                </div>
                <button
                  onClick={() => setShowDetailModal(false)}
                  style={{
                    background: "none",
                    border: "none",
                    fontSize: 20,
                    color: "#9ca3af",
                    cursor: "pointer",
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20, padding: 16, background: "#f9fafb", borderRadius: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Subdomain</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#1f2937", marginTop: 2 }}>
                    {selectedOrg.slug}.staffsync.com
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Status</div>
                  <div style={{ marginTop: 2 }}>{getStatusBadge(selectedOrg.status)}</div>
                </div>

                <div>
                  <div style={{ fontSize: 11, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Plan Tier</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#1f2937", marginTop: 2 }}>
                    {selectedOrg.plan?.name || "Standard Plan"}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Registered Date</div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: "#1f2937", marginTop: 2 }}>
                    {new Date(selectedOrg.createdAt).toLocaleDateString()}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Admin Name</div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: "#1f2937", marginTop: 2 }}>
                    {selectedOrg.adminName || "Primary Administrator"}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Contact Email</div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: "#1f2937", marginTop: 2 }}>
                    {selectedOrg.contactEmail}
                  </div>
                </div>
              </div>

              {/* License & Quota limits */}
              <div style={{ marginBottom: 22 }}>
                <h4 style={{ fontSize: 14, fontWeight: 700, margin: "0 0 10px", color: "#111827" }}>
                  Provisioned Capacity & Limits
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <div style={{ padding: 12, border: "1px solid #e5e7eb", borderRadius: 8 }}>
                    <div style={{ fontSize: 11.5, color: "#6b7280" }}>Max Employees</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "#111827", marginTop: 4 }}>
                      {selectedOrg.limits?.maxEmployees || 50}
                    </div>
                    <div style={{ fontSize: 11, color: "#059669", marginTop: 2 }}>
                      {selectedOrg.employeeCount || 0} active in system
                    </div>
                  </div>

                  <div style={{ padding: 12, border: "1px solid #e5e7eb", borderRadius: 8 }}>
                    <div style={{ fontSize: 11.5, color: "#6b7280" }}>Cloud Storage</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "#111827", marginTop: 4 }}>
                      {selectedOrg.limits?.storageGb || 5} GB
                    </div>
                    <div style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}>Document & APK storage</div>
                  </div>

                  <div style={{ padding: 12, border: "1px solid #e5e7eb", borderRadius: 8 }}>
                    <div style={{ fontSize: 11.5, color: "#6b7280" }}>Admin Seats</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: "#111827", marginTop: 4 }}>
                      {selectedOrg.limits?.maxAdmins || 5}
                    </div>
                    <div style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}>HR & Superadmin seats</div>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  onClick={() => setShowDetailModal(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    background: "#f3f4f6",
                    border: "1px solid #e5e7eb",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#374151",
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    openLimitsModal(selectedOrg);
                  }}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    background: PRIMARY,
                    border: "none",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#fff",
                    cursor: "pointer",
                  }}
                >
                  Edit Capacity Limits
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal 2: Quota & Limit Override Modal */}
        {showLimitModal && selectedOrg && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(17, 24, 39, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: 20,
            }}
          >
            <form
              onSubmit={handleSaveLimits}
              style={{
                background: "#fff",
                borderRadius: 14,
                maxWidth: 480,
                width: "100%",
                padding: "28px 30px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              }}
            >
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 6px", color: "#111827" }}>
                Override Limits for {selectedOrg.name}
              </h3>
              <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 20px" }}>
                Adjust capacity quotas independently of the standard plan limits.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 24 }}>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                    Max Allowed Employees:
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={limitForm.maxEmployees}
                    onChange={(e) => setLimitForm({ ...limitForm, maxEmployees: e.target.value })}
                    required
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #d1d5db",
                      fontSize: 13.5,
                      outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                    Storage Limit (GB):
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={limitForm.storageGb}
                    onChange={(e) => setLimitForm({ ...limitForm, storageGb: e.target.value })}
                    required
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #d1d5db",
                      fontSize: 13.5,
                      outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                    Max Administrator Seats:
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={limitForm.maxAdmins}
                    onChange={(e) => setLimitForm({ ...limitForm, maxAdmins: e.target.value })}
                    required
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #d1d5db",
                      fontSize: 13.5,
                      outline: "none",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowLimitModal(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    background: "#f3f4f6",
                    border: "1px solid #e5e7eb",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#374151",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 8,
                    background: PRIMARY,
                    border: "none",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#fff",
                    cursor: "pointer",
                  }}
                >
                  Save Limits
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Modal 3: Suspend Organization Confirmation Modal */}
        {showSuspendModal && selectedOrg && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(17, 24, 39, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: 20,
            }}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: 14,
                maxWidth: 460,
                width: "100%",
                padding: "28px 30px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              }}
            >
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 8px", color: "#b91c1c" }}>
                Suspend {selectedOrg.name}?
              </h3>
              <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 16px" }}>
                Suspending this organization will block employee and admin logins for this company code. Existing data will remain securely preserved.
              </p>

              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                  Suspension Reason (Optional audit note):
                </label>
                <textarea
                  rows="3"
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="e.g. Non-payment, violation of terms, or customer requested pause..."
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid #d1d5db",
                    fontSize: 13,
                    outline: "none",
                    fontFamily: font,
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowSuspendModal(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    background: "#f3f4f6",
                    border: "1px solid #e5e7eb",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#374151",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleStatusChange(selectedOrg._id, "suspended", suspendReason)}
                  style={{
                    padding: "8px 18px",
                    borderRadius: 8,
                    background: "#dc2626",
                    border: "none",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#fff",
                    cursor: "pointer",
                  }}
                >
                  Confirm Suspension
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
