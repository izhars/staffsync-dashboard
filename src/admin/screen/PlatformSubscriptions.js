// src/admin/screen/PlatformSubscriptions.js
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

export default function PlatformSubscriptions() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Change Plan Modal
  const [selectedSub, setSelectedSub] = useState(null);
  const [showChangePlanModal, setShowChangePlanModal] = useState(false);
  const [changeForm, setChangeForm] = useState({
    planId: "",
    billingInterval: "monthly",
    prorate: true,
  });

  // Cancel Modal
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelForm, setCancelForm] = useState({
    cancelAtPeriodEnd: true,
    reason: "",
  });

  useEffect(() => {
    fetchSubscriptions();
    fetchPlans();
  }, [statusFilter]);

  const fetchSubscriptions = async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (statusFilter !== "all") params.status = statusFilter;
      const res = await PlatformApi.getSubscriptions(params);
      if (res.success && res.subscriptions) {
        setSubscriptions(res.subscriptions);
      }
    } catch (err) {
      console.error("Error fetching subscriptions:", err);
      setErrorMessage("Failed to load subscriptions");
    } finally {
      setLoading(false);
    }
  };

  const fetchPlans = async () => {
    try {
      const res = await PlatformApi.getPlans();
      if (res.success && res.plans) {
        setPlans(res.plans);
      }
    } catch (err) {
      console.error("Error fetching plans:", err);
    }
  };

  const handleOpenChangePlan = (sub) => {
    setSelectedSub(sub);
    setChangeForm({
      planId: sub.plan?._id || "",
      billingInterval: sub.billingCycle || "monthly",
      prorate: true,
    });
    setShowChangePlanModal(true);
  };

  const handleSubmitChangePlan = async (e) => {
    e.preventDefault();
    if (!selectedSub || !changeForm.planId) return;

    try {
      const res = await PlatformApi.changeSubscriptionPlan({
        subscriptionId: selectedSub._id,
        newPlanId: changeForm.planId,
        billingInterval: changeForm.billingInterval,
        prorate: changeForm.prorate,
      });

      if (res.success) {
        setMessage("Subscription plan successfully updated.");
        setShowChangePlanModal(false);
        fetchSubscriptions();
      } else {
        setErrorMessage(res.message || "Failed to change plan");
      }
    } catch (err) {
      setErrorMessage("Error updating subscription plan");
    }
    setTimeout(() => { setMessage(""); setErrorMessage(""); }, 4500);
  };

  const handleOpenCancel = (sub) => {
    setSelectedSub(sub);
    setCancelForm({
      cancelAtPeriodEnd: true,
      reason: "",
    });
    setShowCancelModal(true);
  };

  const handleSubmitCancel = async (e) => {
    e.preventDefault();
    if (!selectedSub) return;

    try {
      const res = await PlatformApi.cancelSubscription(selectedSub._id, {
        cancelAtPeriodEnd: cancelForm.cancelAtPeriodEnd,
        reason: cancelForm.reason,
      });

      if (res.success) {
        setMessage("Subscription cancellation scheduled.");
        setShowCancelModal(false);
        fetchSubscriptions();
      } else {
        setErrorMessage(res.message || "Failed to cancel subscription");
      }
    } catch (err) {
      setErrorMessage("Error canceling subscription");
    }
    setTimeout(() => { setMessage(""); setErrorMessage(""); }, 4500);
  };

  const filtered = subscriptions.filter((sub) => {
    const q = search.toLowerCase();
    const orgName = sub.organization?.name?.toLowerCase() || "";
    const orgCode = sub.organization?.companyCode?.toLowerCase() || "";
    const planName = sub.plan?.name?.toLowerCase() || "";

    return !search || orgName.includes(q) || orgCode.includes(q) || planName.includes(q);
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case "active":
        return <Badge tone="green" dot>Active</Badge>;
      case "trialing":
        return <Badge tone="blue" dot>Trialing</Badge>;
      case "past_due":
        return <Badge tone="amber" dot>Past Due</Badge>;
      case "canceled":
        return <Badge tone="red" dot>Canceled</Badge>;
      case "expired":
        return <Badge tone="slate" dot>Expired</Badge>;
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
                  Subscription Management
                </h1>
                <Badge tone="purple">Recurring Billing</Badge>
              </div>
              <p style={{ fontSize: 13.5, color: "#6b7280", margin: "4px 0 0" }}>
                Oversee customer tenant billing lifecycle, upgrade/downgrade tiers, and track renewal cycles.
              </p>
            </div>

            <button
              onClick={fetchSubscriptions}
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

        {/* Filter bar */}
        <CardV2 style={{ padding: "18px 22px", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: 12, flex: "1 1 340px", alignItems: "center" }}>
              <input
                type="text"
                placeholder="Search by company name, code, or plan tier..."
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
                <option value="all">All Subscriptions ({subscriptions.length})</option>
                <option value="active">Active Only</option>
                <option value="trialing">Free Trialing</option>
                <option value="past_due">Past Due</option>
                <option value="canceled">Canceled</option>
                <option value="expired">Expired</option>
              </select>
            </div>
          </div>
        </CardV2>

        {/* Subscriptions Table */}
        <CardV2 style={{ padding: "20px 24px" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Organization</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Current Plan</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Billing Interval</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Status</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Period Dates</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Auto-Renew</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ padding: "40px", textAlign: "center", color: "#9ca3af", fontSize: 13.5 }}>
                      {loading ? "Loading subscriptions..." : "No subscription records found."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((sub) => {
                    const org = sub.organization || {};
                    const plan = sub.plan || {};
                    const start = sub.currentPeriodStart ? new Date(sub.currentPeriodStart).toLocaleDateString() : "—";
                    const end = sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : "—";

                    return (
                      <tr key={sub._id} style={{ borderBottom: "1px solid #f9fafb" }}>
                        <td style={{ padding: "14px" }}>
                          <div style={{ fontWeight: 600, color: "#111827", fontSize: 13.5 }}>
                            {org.name || "Unknown Company"}
                          </div>
                          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>
                            Code: <code style={{ color: PRIMARY, fontWeight: 700 }}>{org.companyCode || "N/A"}</code>
                          </div>
                        </td>

                        <td style={{ padding: "14px", fontSize: 13 }}>
                          <span
                            style={{
                              padding: "3px 8px",
                              borderRadius: 6,
                              background: "#eef2ff",
                              color: "#4f46e5",
                              fontWeight: 600,
                              fontSize: 12,
                            }}
                          >
                            {plan.name || "Default Plan"}
                          </span>
                        </td>

                        <td style={{ padding: "14px", fontSize: 13, textTransform: "capitalize", color: "#374151" }}>
                          {sub.billingCycle || "Monthly"}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {getStatusBadge(sub.status)}
                        </td>

                        <td style={{ padding: "14px", fontSize: 12.5, color: "#4b5563" }}>
                          <div>{start} → <strong>{end}</strong></div>
                        </td>

                        <td style={{ padding: "14px", fontSize: 12.5 }}>
                          {sub.cancelAtPeriodEnd ? (
                            <span style={{ color: "#dc2626", fontWeight: 600 }}>Canceling</span>
                          ) : (
                            <span style={{ color: "#059669", fontWeight: 600 }}>Active</span>
                          )}
                        </td>

                        <td style={{ padding: "14px", textAlign: "right" }}>
                          <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                            <button
                              onClick={() => handleOpenChangePlan(sub)}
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
                              Change Plan
                            </button>

                            {sub.status !== "canceled" && (
                              <button
                                onClick={() => handleOpenCancel(sub)}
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
                                Cancel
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

        {/* Change Plan Modal */}
        {showChangePlanModal && selectedSub && (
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
              onSubmit={handleSubmitChangePlan}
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
                Change Subscription Plan
              </h3>
              <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 20px" }}>
                Upgrade or downgrade <strong>{selectedSub.organization?.name}</strong> to a different tier.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 24 }}>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                    Select Target Plan:
                  </label>
                  <select
                    value={changeForm.planId}
                    onChange={(e) => setChangeForm({ ...changeForm, planId: e.target.value })}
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
                    <option value="">-- Choose a Plan --</option>
                    {plans.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({p.code}) — ₹{p.pricing?.monthly?.inr || 0}/mo
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                    Billing Interval:
                  </label>
                  <select
                    value={changeForm.billingInterval}
                    onChange={(e) => setChangeForm({ ...changeForm, billingInterval: e.target.value })}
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
                    <option value="monthly">Monthly Cycle</option>
                    <option value="yearly">Yearly Cycle</option>
                  </select>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                  <input
                    type="checkbox"
                    id="prorateCheck"
                    checked={changeForm.prorate}
                    onChange={(e) => setChangeForm({ ...changeForm, prorate: e.target.checked })}
                  />
                  <label htmlFor="prorateCheck" style={{ fontSize: 13, color: "#4b5563", cursor: "pointer" }}>
                    Prorate unused billing period automatically
                  </label>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowChangePlanModal(false)}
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
                  Confirm Plan Switch
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Cancel Subscription Modal */}
        {showCancelModal && selectedSub && (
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
              onSubmit={handleSubmitCancel}
              style={{
                background: "#fff",
                borderRadius: 14,
                maxWidth: 460,
                width: "100%",
                padding: "28px 30px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              }}
            >
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 6px", color: "#b91c1c" }}>
                Cancel Subscription?
              </h3>
              <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 18px" }}>
                Cancel subscription for <strong>{selectedSub.organization?.name}</strong>.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    type="checkbox"
                    id="periodEndCheck"
                    checked={cancelForm.cancelAtPeriodEnd}
                    onChange={(e) => setCancelForm({ ...cancelForm, cancelAtPeriodEnd: e.target.checked })}
                  />
                  <label htmlFor="periodEndCheck" style={{ fontSize: 13, color: "#4b5563", cursor: "pointer" }}>
                    Cancel at current period end (recommended, prevents abrupt lockout)
                  </label>
                </div>

                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                    Reason for Cancellation:
                  </label>
                  <textarea
                    rows="3"
                    value={cancelForm.reason}
                    onChange={(e) => setCancelForm({ ...cancelForm, reason: e.target.value })}
                    placeholder="e.g. Customer churn, switched providers, offline contract..."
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
                  onClick={() => setShowCancelModal(false)}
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
                  type="submit"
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
                  Confirm Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
