// src/admin/screen/PlatformPlans.js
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

const DEFAULT_FEATURE_KEYS = [
  { key: "geoFencing", label: "Geo-Fence Location Verification" },
  { key: "faceRecognition", label: "Biometric Face Recognition" },
  { key: "payroll", label: "Automated Payroll Engine" },
  { key: "shiftManagement", label: "Multi-Shift Roster Scheduling" },
  { key: "reimbursements", label: "Reimbursement & Expenses" },
  { key: "projects", label: "Project Management" },
  { key: "projectChat", label: "Team Real-Time Chat" },
  { key: "customPolicies", label: "Custom Company Policies" },
  { key: "apiAccess", label: "Developer API & Webhooks" },
  { key: "auditLogs", label: "Audit Logs & Compliance" },
  { key: "prioritySupport", label: "Priority 24/7 SLA Support" },
];

export default function PlatformPlans() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Create / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    description: "",
    monthlyPriceInr: 1999,
    yearlyPriceInr: 19990,
    maxEmployees: 25,
    maxAdmins: 3,
    storageGb: 2,
    features: {
      geoFencing: true,
      faceRecognition: false,
      payroll: false,
      shiftManagement: true,
      reimbursements: true,
      projects: false,
      projectChat: false,
      customPolicies: true,
      apiAccess: false,
      auditLogs: false,
      prioritySupport: false,
    },
  });

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    setLoading(true);
    try {
      const res = await PlatformApi.getPlans();
      if (res.success && res.plans) {
        setPlans(res.plans);
      }
    } catch (err) {
      console.error("Error fetching plans:", err);
      setErrorMessage("Failed to load plans");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingPlan(null);
    setFormData({
      code: "",
      name: "",
      description: "",
      monthlyPriceInr: 2999,
      yearlyPriceInr: 29990,
      maxEmployees: 50,
      maxAdmins: 5,
      storageGb: 5,
      features: {
        geoFencing: true,
        faceRecognition: true,
        payroll: true,
        shiftManagement: true,
        reimbursements: true,
        projects: true,
        projectChat: true,
        customPolicies: true,
        apiAccess: false,
        auditLogs: true,
        prioritySupport: false,
      },
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (plan) => {
    setEditingPlan(plan);
    const monthly = typeof plan.pricing?.monthly === 'number' ? plan.pricing.monthly : (plan.pricing?.monthly?.inr || 0);
    const yearly = typeof plan.pricing?.yearly === 'number' ? plan.pricing.yearly : (plan.pricing?.yearly?.inr || (monthly * 10));
    const storageGb = plan.limits?.storageGb || (plan.limits?.maxStorageMb ? Math.round(plan.limits.maxStorageMb / 1024) : 5);

    setFormData({
      code: plan.code,
      name: plan.name,
      description: plan.description || "",
      monthlyPriceInr: monthly,
      yearlyPriceInr: yearly,
      maxEmployees: plan.limits?.maxEmployees || 50,
      maxAdmins: plan.limits?.maxAdmins || 5,
      storageGb: storageGb,
      features: {
        geoFencing: Boolean(plan.features?.geoFencing),
        faceRecognition: Boolean(plan.features?.faceRecognition),
        payroll: Boolean(plan.features?.payroll),
        shiftManagement: Boolean(plan.features?.shiftManagement),
        reimbursements: Boolean(plan.features?.reimbursements),
        projects: Boolean(plan.features?.projects),
        projectChat: Boolean(plan.features?.projectChat),
        customPolicies: Boolean(plan.features?.customPolicies),
        apiAccess: Boolean(plan.features?.apiAccess),
        auditLogs: Boolean(plan.features?.auditLogs),
        prioritySupport: Boolean(plan.features?.prioritySupport),
      },
    });
    setIsModalOpen(true);
  };

  const handleFeatureToggle = (key) => {
    setFormData((prev) => ({
      ...prev,
      features: {
        ...prev.features,
        [key]: !prev.features[key],
      },
    }));
  };

  const handleSubmitPlan = async (e) => {
    e.preventDefault();
    try {
      const planPayload = {
        code: formData.code.toUpperCase().trim(),
        name: formData.name.trim(),
        description: formData.description.trim(),
        pricing: {
          monthly: Number(formData.monthlyPriceInr),
          yearly: Number(formData.yearlyPriceInr),
          currency: 'INR',
        },
        limits: {
          maxEmployees: Number(formData.maxEmployees),
          maxStorageMb: Number(formData.storageGb) * 1024,
          maxAdmins: Number(formData.maxAdmins),
        },
        features: formData.features,
      };

      let res;
      if (editingPlan) {
        res = await PlatformApi.updatePlan(editingPlan._id, planPayload);
      } else {
        res = await PlatformApi.createPlan(planPayload);
      }

      if (res.success) {
        setMessage(editingPlan ? "Plan successfully updated." : "New tier created successfully.");
        setIsModalOpen(false);
        fetchPlans();
      } else {
        setErrorMessage(res.message || "Failed to save plan");
      }
    } catch (err) {
      setErrorMessage("Error saving plan");
    }
    setTimeout(() => { setMessage(""); setErrorMessage(""); }, 4500);
  };

  const handleDeletePlan = async (planId, planName) => {
    if (!window.confirm(`Are you sure you want to delete the plan "${planName}"? Existing subscriptions will remain active.`)) return;
    try {
      const res = await PlatformApi.deletePlan(planId);
      if (res.success) {
        setMessage(`Plan "${planName}" deleted.`);
        fetchPlans();
      } else {
        setErrorMessage(res.message || "Failed to delete plan");
      }
    } catch (err) {
      setErrorMessage("Error deleting plan");
    }
    setTimeout(() => { setMessage(""); setErrorMessage(""); }, 4500);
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
        <div style={{ marginBottom: 26 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h1 style={{ fontSize: 24, fontWeight: 700, color: "#111827", margin: 0 }}>
                  Subscription Tiers & Feature Gates
                </h1>
                <Badge tone="purple">Pricing & Limits Engine</Badge>
              </div>
              <p style={{ fontSize: 13.5, color: "#6b7280", margin: "4px 0 0" }}>
                Configure pricing packages, employee headcount quotas, and module-level feature access for customer organizations.
              </p>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={fetchPlans}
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
                onClick={handleOpenCreate}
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
                + Create New Plan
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

        {/* Plans Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
            gap: 22,
          }}
        >
          {loading ? (
            <div style={{ padding: "40px", color: "#9ca3af", textAlign: "center", gridColumn: "1/-1" }}>
              Loading subscription plans...
            </div>
          ) : plans.length === 0 ? (
            <div style={{ padding: "40px", color: "#9ca3af", textAlign: "center", gridColumn: "1/-1" }}>
              No plans found. Click "+ Create New Plan" to add the first tier.
            </div>
          ) : (
            plans.map((p) => {
              const monthlyInr = typeof p.pricing?.monthly === 'number' ? p.pricing.monthly : (p.pricing?.monthly?.inr || 0);
              const yearlyInr = typeof p.pricing?.yearly === 'number' ? p.pricing.yearly : (p.pricing?.yearly?.inr || (monthlyInr * 10));
              const maxEmp = p.limits?.maxEmployees || 50;
              const maxAdm = p.limits?.maxAdmins || 5;
              const storage = p.limits?.storageGb || (p.limits?.maxStorageMb ? Math.round(p.limits.maxStorageMb / 1024) : 5);

              return (
                <CardV2
                  key={p._id || p.code}
                  style={{
                    padding: "26px 26px 22px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    {/* Tier Top Header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                      <div>
                        <h3 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: "#111827" }}>
                          {p.name}
                        </h3>
                        <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>
                          Code: <code style={{ fontFamily: mono, fontWeight: 700, color: PRIMARY }}>{p.code}</code>
                        </div>
                      </div>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: 6,
                          background: "#eef2ff",
                          color: PRIMARY,
                          fontWeight: 700,
                          fontSize: 12,
                        }}
                      >
                        {p.code.toUpperCase()}
                      </span>
                    </div>

                    <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 18px", minHeight: 38 }}>
                      {p.description || "Scalable HRMS plan with complete cloud workforce management."}
                    </p>

                    {/* Pricing Display */}
                    <div style={{ padding: "14px 16px", background: "#f9fafb", borderRadius: 10, marginBottom: 18 }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                        <span style={{ fontSize: 26, fontWeight: 800, color: "#111827" }}>
                          ₹{monthlyInr.toLocaleString("en-IN")}
                        </span>
                        <span style={{ fontSize: 13, color: "#6b7280" }}>/ month</span>
                      </div>
                      <div style={{ fontSize: 12, color: "#059669", fontWeight: 600, marginTop: 4 }}>
                        ₹{yearlyInr.toLocaleString("en-IN")} / year (billed annually)
                      </div>
                    </div>

                    {/* Limits Section */}
                    <div style={{ marginBottom: 18, borderBottom: "1px solid #f3f4f6", paddingBottom: 16 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", marginBottom: 8 }}>
                        Included Quotas & Limits
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, textAlign: "center" }}>
                        <div style={{ padding: "8px 6px", background: "#fff", border: "1px solid #e5e7eb", borderRadius: 6 }}>
                          <div style={{ fontSize: 16, fontWeight: 700, color: "#111827" }}>{maxEmp}</div>
                          <div style={{ fontSize: 11, color: "#6b7280" }}>Max Staff</div>
                        </div>
                        <div style={{ padding: "8px 6px", background: "#fff", border: "1px solid #e5e7eb", borderRadius: 6 }}>
                          <div style={{ fontSize: 16, fontWeight: 700, color: "#111827" }}>{maxAdm}</div>
                          <div style={{ fontSize: 11, color: "#6b7280" }}>Admins</div>
                        </div>
                        <div style={{ padding: "8px 6px", background: "#fff", border: "1px solid #e5e7eb", borderRadius: 6 }}>
                          <div style={{ fontSize: 16, fontWeight: 700, color: "#111827" }}>{storage} GB</div>
                          <div style={{ fontSize: 11, color: "#6b7280" }}>Storage</div>
                        </div>
                      </div>
                    </div>

                    {/* Feature Gates Checklist */}
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", marginBottom: 10 }}>
                        Feature Access Flags
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {DEFAULT_FEATURE_KEYS.map((item) => {
                          const isEnabled = Boolean(p.features?.[item.key]);
                          return (
                            <div key={item.key} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                              <span style={{ color: isEnabled ? "#059669" : "#d1d5db", fontWeight: 700 }}>
                                {isEnabled ? "✓" : "✕"}
                              </span>
                              <span style={{ color: isEnabled ? "#374151" : "#9ca3af", textDecoration: isEnabled ? "none" : "line-through" }}>
                                {item.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Card Action Buttons */}
                  <div style={{ display: "flex", gap: 8, borderTop: "1px solid #f3f4f6", paddingTop: 16 }}>
                    <button
                      onClick={() => handleOpenEdit(p)}
                      style={{
                        flex: 1,
                        padding: "8px 12px",
                        borderRadius: 8,
                        background: "#f3f4f6",
                        border: "1px solid #e5e7eb",
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#374151",
                        cursor: "pointer",
                      }}
                    >
                      Edit Tier
                    </button>
                    <button
                      onClick={() => handleDeletePlan(p._id, p.name)}
                      style={{
                        padding: "8px 12px",
                        borderRadius: 8,
                        background: "#fff",
                        border: "1px solid #fecaca",
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#dc2626",
                        cursor: "pointer",
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </CardV2>
              );
            })
          )}
        </div>

        {/* Create / Edit Plan Modal */}
        {isModalOpen && (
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
              onSubmit={handleSubmitPlan}
              style={{
                background: "#fff",
                borderRadius: 14,
                maxWidth: 620,
                width: "100%",
                maxHeight: "90vh",
                overflowY: "auto",
                padding: "28px 32px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: "#111827" }}>
                  {editingPlan ? `Edit ${editingPlan.name}` : "Create New Subscription Plan"}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 18 }}>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>
                    Plan Name:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Growth Pro"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>
                    Unique Plan Code:
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingPlan)}
                    placeholder="e.g. growth_pro"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #d1d5db",
                      fontSize: 13.5,
                      outline: "none",
                      background: editingPlan ? "#f3f4f6" : "#fff",
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>
                  Description:
                </label>
                <textarea
                  rows="2"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Summary of what is included in this tier..."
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

              {/* Pricing row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 18 }}>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>
                    Monthly Price (INR):
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.monthlyPriceInr}
                    onChange={(e) => setFormData({ ...formData, monthlyPriceInr: e.target.value })}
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
                  <label style={{ fontSize: 12.5, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>
                    Yearly Price (INR):
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.yearlyPriceInr}
                    onChange={(e) => setFormData({ ...formData, yearlyPriceInr: e.target.value })}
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

              {/* Limits row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 20 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>
                    Max Employees:
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.maxEmployees}
                    onChange={(e) => setFormData({ ...formData, maxEmployees: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #d1d5db",
                      fontSize: 13,
                      outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>
                    Max Admin Seats:
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.maxAdmins}
                    onChange={(e) => setFormData({ ...formData, maxAdmins: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #d1d5db",
                      fontSize: 13,
                      outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 }}>
                    Storage (GB):
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.storageGb}
                    onChange={(e) => setFormData({ ...formData, storageGb: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #d1d5db",
                      fontSize: 13,
                      outline: "none",
                    }}
                  />
                </div>
              </div>

              {/* Feature Gate Checkboxes */}
              <div style={{ marginBottom: 24, padding: "16px", background: "#f9fafb", borderRadius: 10 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#111827", marginBottom: 12 }}>
                  Module Access Flags Enabled on This Plan:
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {DEFAULT_FEATURE_KEYS.map((item) => (
                    <label key={item.key} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#374151", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(formData.features[item.key])}
                        onChange={() => handleFeatureToggle(item.key)}
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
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
                    padding: "8px 20px",
                    borderRadius: 8,
                    background: PRIMARY,
                    border: "none",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#fff",
                    cursor: "pointer",
                  }}
                >
                  {editingPlan ? "Save Changes" : "Create Plan"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
