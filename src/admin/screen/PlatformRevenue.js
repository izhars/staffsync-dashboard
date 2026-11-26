// src/admin/screen/PlatformRevenue.js
import React, { useState, useEffect } from "react";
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

export default function PlatformRevenue() {
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState({
    mrr: 0,
    arr: 0,
    totalRevenue: 0,
    paidInvoicesCount: 0,
    pendingInvoicesCount: 0,
    pendingAmount: 0,
    failedInvoicesCount: 0,
    monthlyTrend: [],
  });
  const [invoices, setInvoices] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Record Offline Payment Modal
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [offlineForm, setOfflineForm] = useState({
    organizationId: "",
    amount: 4999,
    currency: "INR",
    billingCycle: "monthly",
    referenceId: "",
    notes: "",
  });

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [revRes, invRes, orgRes] = await Promise.all([
        PlatformApi.getRevenueAnalytics(),
        PlatformApi.getInvoices(statusFilter !== "all" ? { status: statusFilter } : {}),
        PlatformApi.getOrganizations({ limit: 100 }),
      ]);

      if (revRes.success) {
        setAnalytics(revRes.analytics || {});
      }
      if (invRes.success && invRes.invoices) {
        setInvoices(invRes.invoices);
      }
      if (orgRes.success && orgRes.organizations) {
        setOrganizations(orgRes.organizations);
      }
    } catch (err) {
      console.error("Error fetching revenue data:", err);
      setErrorMessage("Failed to load revenue and invoice data");
    } finally {
      setLoading(false);
    }
  };

  const handleRecordOfflinePayment = async (e) => {
    e.preventDefault();
    if (!offlineForm.organizationId || !offlineForm.amount) return;

    try {
      const res = await PlatformApi.recordOfflinePayment({
        organizationId: offlineForm.organizationId,
        amount: Number(offlineForm.amount),
        currency: offlineForm.currency,
        billingCycle: offlineForm.billingCycle,
        referenceId: offlineForm.referenceId,
        notes: offlineForm.notes,
      });

      if (res.success) {
        setMessage("Offline payment successfully recorded and invoice created.");
        setShowOfflineModal(false);
        setOfflineForm({
          organizationId: "",
          amount: 4999,
          currency: "INR",
          billingCycle: "monthly",
          referenceId: "",
          notes: "",
        });
        fetchData();
      } else {
        setErrorMessage(res.message || "Failed to record payment");
      }
    } catch (err) {
      setErrorMessage("Error recording payment");
    }
    setTimeout(() => { setMessage(""); setErrorMessage(""); }, 4500);
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const getInvoiceBadge = (status) => {
    switch (status) {
      case "paid":
        return <Badge tone="green" dot>Paid</Badge>;
      case "pending":
        return <Badge tone="amber" dot>Pending</Badge>;
      case "failed":
        return <Badge tone="red" dot>Failed</Badge>;
      case "refunded":
        return <Badge tone="slate" dot>Refunded</Badge>;
      default:
        return <Badge tone="slate">{status || "Unknown"}</Badge>;
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    const q = search.toLowerCase();
    const invNum = inv.invoiceNumber?.toLowerCase() || "";
    const orgName = inv.organization?.name?.toLowerCase() || "";
    const orgCode = inv.organization?.companyCode?.toLowerCase() || "";

    return !search || invNum.includes(q) || orgName.includes(q) || orgCode.includes(q);
  });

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
        <div style={{ marginBottom: 26 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h1 style={{ fontSize: 24, fontWeight: 700, color: "#111827", margin: 0 }}>
                  Revenue & Payment Management
                </h1>
                <Badge tone="purple">Financial Ledger</Badge>
              </div>
              <p style={{ fontSize: 13.5, color: "#6b7280", margin: "4px 0 0" }}>
                Multi-tenant revenue analytics, monthly run-rate metrics, customer invoice logs, and offline payment recording.
              </p>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={fetchData}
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
              <button
                onClick={() => setShowOfflineModal(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "8px 16px",
                  borderRadius: 8,
                  background: PRIMARY,
                  color: "#fff",
                  border: "none",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                + Record Offline Payment
              </button>
            </div>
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

        {/* 4 Revenue Metric Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 16,
            marginBottom: 28,
          }}
        >
          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Monthly Run-Rate (MRR)
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#059669", marginTop: 6 }}>
              {loading ? "..." : formatCurrency(analytics.mrr)}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              Annualized ARR: <strong style={{ color: "#111827" }}>{loading ? "..." : formatCurrency(analytics.arr)}</strong>
            </div>
          </CardV2>

          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Total Realized Revenue
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#7c3aed", marginTop: 6 }}>
              {loading ? "..." : formatCurrency(analytics.totalRevenue)}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              From <strong style={{ color: "#111827" }}>{analytics.paidInvoicesCount}</strong> paid customer transactions
            </div>
          </CardV2>

          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Pending Invoices Due
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#d97706", marginTop: 6 }}>
              {loading ? "..." : formatCurrency(analytics.pendingAmount)}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              {analytics.pendingInvoicesCount} pending invoices awaiting settlement
            </div>
          </CardV2>

          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Failed Transactions
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: analytics.failedInvoicesCount > 0 ? "#dc2626" : "#059669", marginTop: 6 }}>
              {loading ? "..." : analytics.failedInvoicesCount}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              Requires customer follow-up
            </div>
          </CardV2>
        </div>

        {/* Monthly Trend Visual Bar */}
        {analytics.monthlyTrend && analytics.monthlyTrend.length > 0 && (
          <CardV2 style={{ padding: "22px 26px", marginBottom: 28 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: "#111827" }}>
                12-Month Revenue Collection History
              </h3>
              <span style={{ fontSize: 12, color: "#6b7280" }}>Historical SaaS billing breakdown</span>
            </div>

            <div style={{ display: "flex", alignItems: "flex-end", gap: 14, height: 120, paddingBottom: 24, overflowX: "auto" }}>
              {analytics.monthlyTrend.map((m, idx) => {
                const maxVal = Math.max(...analytics.monthlyTrend.map(x => x.revenue || 1));
                const heightPercent = Math.max(10, Math.round(((m.revenue || 0) / maxVal) * 100));

                return (
                  <div key={idx} style={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 60, flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                      ₹{Math.round((m.revenue || 0) / 1000)}k
                    </div>
                    <div style={{ width: "100%", height: 70, background: "#f3f4f6", borderRadius: 4, display: "flex", alignItems: "flex-end" }}>
                      <div
                        style={{
                          width: "100%",
                          height: `${heightPercent}%`,
                          background: PRIMARY,
                          borderRadius: 4,
                          transition: "height 0.3s ease",
                        }}
                      />
                    </div>
                    <div style={{ fontSize: 11, color: "#6b7280", marginTop: 6 }}>
                      {m.month}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardV2>
        )}

        {/* Invoices Ledger Filter & Table */}
        <CardV2 style={{ padding: "20px 24px" }}>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#111827" }}>
                Customer Invoices & Billing Ledger
              </h2>
              <span style={{ fontSize: 12.5, color: "#6b7280" }}>
                Itemized transaction records for subscription renewals and offline payments
              </span>
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input
                type="text"
                placeholder="Search invoice # or company..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  padding: "7px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  fontSize: 13,
                  outline: "none",
                }}
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{
                  padding: "7px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  fontSize: 13,
                  outline: "none",
                  background: "#fff",
                }}
              >
                <option value="all">All Invoices</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Invoice #</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Organization</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Amount</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Status</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Payment Method</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Issue Date</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Paid Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ padding: "40px", textAlign: "center", color: "#9ca3af", fontSize: 13.5 }}>
                      {loading ? "Loading invoices..." : "No invoices found matching criteria."}
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => (
                    <tr key={inv._id} style={{ borderBottom: "1px solid #f9fafb" }}>
                      <td style={{ padding: "14px", fontFamily: mono, fontSize: 13, fontWeight: 700, color: PRIMARY }}>
                        {inv.invoiceNumber || inv._id.slice(-8).toUpperCase()}
                      </td>

                      <td style={{ padding: "14px" }}>
                        <div style={{ fontWeight: 600, color: "#111827", fontSize: 13.5 }}>
                          {inv.organization?.name || "Customer Tenant"}
                        </div>
                        <div style={{ fontSize: 12, color: "#6b7280" }}>
                          Code: {inv.organization?.companyCode || "N/A"}
                        </div>
                      </td>

                      <td style={{ padding: "14px", fontSize: 14, fontWeight: 700, color: "#111827" }}>
                        ₹{(inv.amount || 0).toLocaleString("en-IN")}
                      </td>

                      <td style={{ padding: "14px" }}>
                        {getInvoiceBadge(inv.status)}
                      </td>

                      <td style={{ padding: "14px", fontSize: 12.5, textTransform: "capitalize", color: "#4b5563" }}>
                        {inv.paymentMethod ? inv.paymentMethod.replace(/_/g, " ") : "Razorpay"}
                      </td>

                      <td style={{ padding: "14px", fontSize: 12.5, color: "#6b7280" }}>
                        {inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : "—"}
                      </td>

                      <td style={{ padding: "14px", fontSize: 12.5, color: "#059669", fontWeight: 500 }}>
                        {inv.paidAt ? new Date(inv.paidAt).toLocaleDateString() : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardV2>

        {/* Modal: Record Offline Payment */}
        {showOfflineModal && (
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
              onSubmit={handleRecordOfflinePayment}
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
                Record Offline / Wire Payment
              </h3>
              <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 20px" }}>
                Manually record a bank transfer, cheque, or enterprise wire payment for an organization.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 24 }}>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                    Select Organization:
                  </label>
                  <select
                    value={offlineForm.organizationId}
                    onChange={(e) => setOfflineForm({ ...offlineForm, organizationId: e.target.value })}
                    required
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid #d1d5db",
                      fontSize: 13.5,
                      outline: "none",
                      background: "#fff",
                    }}
                  >
                    <option value="">-- Choose Organization --</option>
                    {organizations.map((org) => (
                      <option key={org._id} value={org._id}>
                        {org.name} ({org.companyCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                      Amount (INR):
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={offlineForm.amount}
                      onChange={(e) => setOfflineForm({ ...offlineForm, amount: e.target.value })}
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
                      Billing Cycle:
                    </label>
                    <select
                      value={offlineForm.billingCycle}
                      onChange={(e) => setOfflineForm({ ...offlineForm, billingCycle: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: 8,
                        border: "1px solid #d1d5db",
                        fontSize: 13.5,
                        outline: "none",
                        background: "#fff",
                      }}
                    >
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                    Bank UTR / Cheque / Reference ID:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. UTR-98327498234 / HDFC-CHQ-1049"
                    value={offlineForm.referenceId}
                    onChange={(e) => setOfflineForm({ ...offlineForm, referenceId: e.target.value })}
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
                    Notes / Description:
                  </label>
                  <textarea
                    rows="2"
                    value={offlineForm.notes}
                    onChange={(e) => setOfflineForm({ ...offlineForm, notes: e.target.value })}
                    placeholder="e.g. Annual renewal payment received via NEFT wire..."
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
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowOfflineModal(false)}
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
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
