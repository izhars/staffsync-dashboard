// src/admin/screen/PlatformDashboard.js
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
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

export default function PlatformDashboard() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    stats: {
      totalOrganizations: 0,
      activeOrganizations: 0,
      trialingOrganizations: 0,
      suspendedOrganizations: 0,
      expiredOrganizations: 0,
      totalEmployees: 0,
      activeEmployees: 0,
      mrr: 0,
      arr: 0,
      totalRevenue: 0,
      totalInvoices: 0,
      paidInvoices: 0,
      pendingInvoices: 0,
      upcomingRenewals: 0,
      expiringTrials: 0,
    },
    planDistribution: [],
    recentOrganizations: [],
  });
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchOverview();
  }, []);

  const fetchOverview = async () => {
    setLoading(true);
    setRefreshing(true);
    try {
      const res = await PlatformApi.getOverview();
      if (res.success) {
        setData({
          stats: res.stats || {},
          planDistribution: res.planDistribution || [],
          recentOrganizations: res.recentOrganizations || [],
        });
      }
    } catch (err) {
      console.error("Failed to load platform overview:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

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

  const { stats, planDistribution, recentOrganizations } = data;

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
        {/* Top Header */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 28,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h1 style={{ fontSize: 26, fontWeight: 700, margin: 0, color: "#111827" }}>
                SCAIL HRMS SaaS Head Control Plane
              </h1>
              <Badge tone="purple" dot>Platform Super Admin</Badge>
            </div>
            <p style={{ fontSize: 13.5, color: "#6b7280", margin: "6px 0 0" }}>
              Centralized command center for managing customer tenants, subscriptions, pricing, revenue, and cloud telemetry.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button
              onClick={fetchOverview}
              disabled={refreshing}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 16px",
                borderRadius: 8,
                background: "#f3f4f6",
                color: "#374151",
                border: "1px solid #e5e7eb",
                fontWeight: 600,
                fontSize: 13,
                cursor: refreshing ? "not-allowed" : "pointer",
              }}
            >
              {refreshing ? "Refreshing..." : "↻ Refresh Stats"}
            </button>
            <Link
              to="/platform/organizations"
              className="ds-btn-primary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "8px 16px",
                borderRadius: 8,
                background: PRIMARY,
                color: "#fff",
                textDecoration: "none",
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              Manage Organizations →
            </Link>
          </div>
        </div>

        {/* Quick Nav Chips */}
        <div
          style={{
            display: "flex",
            gap: 10,
            overflowX: "auto",
            paddingBottom: 8,
            marginBottom: 24,
          }}
        >
          {[
            { label: "🏢 Organizations", path: "/platform/organizations" },
            { label: "💳 Subscriptions", path: "/platform/subscriptions" },
            { label: "🏷️ Pricing & Plans", path: "/platform/plans" },
            { label: "💰 Revenue & Invoices", path: "/platform/revenue" },
            { label: "👥 Employee Analytics", path: "/platform/employee-analytics" },
            { label: "📊 Usage Telemetry", path: "/platform/usage-analytics" },
            { label: "🛡️ Support & Audit", path: "/platform/support-audit" },
          ].map((item, idx) => (
            <Link
              key={idx}
              to={item.path}
              style={{
                padding: "6px 14px",
                borderRadius: 20,
                background: "#f9fafb",
                border: "1px solid #e5e7eb",
                fontSize: 12.5,
                fontWeight: 500,
                color: "#4b5563",
                textDecoration: "none",
                whiteSpace: "nowrap",
                transition: "all 0.15s ease",
              }}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* 6 Key Performance Indicator Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16,
            marginBottom: 28,
          }}
        >
          {/* Card 1: Organizations */}
          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Total Organizations
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#111827", marginTop: 6 }}>
              {loading ? "..." : stats.totalOrganizations}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8, fontSize: 11.5 }}>
              <span style={{ color: "#059669", fontWeight: 600 }}>{stats.activeOrganizations} Active</span>
              <span style={{ color: "#9ca3af" }}>•</span>
              <span style={{ color: "#2563eb", fontWeight: 600 }}>{stats.trialingOrganizations} Trialing</span>
              <span style={{ color: "#9ca3af" }}>•</span>
              <span style={{ color: "#dc2626", fontWeight: 600 }}>{stats.suspendedOrganizations} Suspended</span>
            </div>
          </CardV2>

          {/* Card 2: MRR */}
          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Monthly Run-Rate (MRR)
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#059669", marginTop: 6 }}>
              {loading ? "..." : formatCurrency(stats.mrr)}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              ARR: <strong style={{ color: "#111827" }}>{loading ? "..." : formatCurrency(stats.arr)}</strong>
            </div>
          </CardV2>

          {/* Card 3: Cross-Tenant Employees */}
          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Total Workforce Across Orgs
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#2563eb", marginTop: 6 }}>
              {loading ? "..." : stats.totalEmployees}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              <strong style={{ color: "#059669" }}>{stats.activeEmployees}</strong> active staff members
            </div>
          </CardV2>

          {/* Card 4: Total Revenue Collected */}
          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Total Revenue Collected
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#7c3aed", marginTop: 6 }}>
              {loading ? "..." : formatCurrency(stats.totalRevenue)}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              <strong style={{ color: "#111827" }}>{stats.paidInvoices}</strong> paid of {stats.totalInvoices} invoices
            </div>
          </CardV2>

          {/* Card 5: Expiring Trials */}
          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Trials Expiring (Next 7d)
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#d97706", marginTop: 6 }}>
              {loading ? "..." : stats.expiringTrials}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              Opportunities for plan conversion
            </div>
          </CardV2>

          {/* Card 6: Upcoming Renewals */}
          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Upcoming Renewals (30d)
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: PRIMARY, marginTop: 6 }}>
              {loading ? "..." : stats.upcomingRenewals}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              Subscriptions cycle next 30 days
            </div>
          </CardV2>
        </div>

        {/* Section 2: Plan Distribution & Revenue Breakdown */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
            gap: 20,
            marginBottom: 28,
          }}
        >
          {/* Plan Distribution */}
          <CardV2 style={{ padding: "24px 26px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#111827" }}>
                  Customer Distribution by Tier
                </h3>
                <span style={{ fontSize: 12.5, color: "#6b7280" }}>
                  Active and trialing accounts across pricing tiers
                </span>
              </div>
              <Link to="/platform/plans" style={{ fontSize: 12.5, color: PRIMARY, textDecoration: "none", fontWeight: 600 }}>
                Configure Plans →
              </Link>
            </div>

            {planDistribution.length === 0 ? (
              <div style={{ padding: "30px 0", textAlign: "center", color: "#9ca3af", fontSize: 13 }}>
                No plan distribution data available.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {planDistribution.map((tier, idx) => {
                  const percentage = stats.totalOrganizations > 0
                    ? Math.round((tier.count / stats.totalOrganizations) * 100)
                    : 0;
                  return (
                    <div key={idx}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5 }}>
                        <span style={{ fontWeight: 600, color: "#374151" }}>
                          {tier.planName} <span style={{ color: "#9ca3af", fontWeight: 400 }}>({tier.planCode})</span>
                        </span>
                        <span style={{ fontWeight: 700, color: "#111827" }}>
                          {tier.count} orgs ({percentage}%)
                        </span>
                      </div>
                      <div
                        style={{
                          height: 8,
                          borderRadius: 4,
                          background: "#f3f4f6",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${percentage}%`,
                            background: idx === 0 ? PRIMARY : idx === 1 ? "#7c3aed" : "#059669",
                            borderRadius: 4,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardV2>

          {/* Quick SaaS Operations Banner */}
          <CardV2 style={{ padding: "24px 26px" }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#111827", marginBottom: 6 }}>
              Platform Superadmin Controls
            </h3>
            <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 16px" }}>
              High-privilege actions available to manage the multi-tenant SaaS cluster:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <Link
                to="/platform/organizations"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 16px",
                  borderRadius: 8,
                  background: "#f9fafb",
                  border: "1px solid #e5e7eb",
                  textDecoration: "none",
                  color: "#1f2937",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <span>🏢 Suspend / Reactivate / Extend Trial for Tenants</span>
                <span style={{ color: PRIMARY }}>Manage →</span>
              </Link>

              <Link
                to="/platform/revenue"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 16px",
                  borderRadius: 8,
                  background: "#f9fafb",
                  border: "1px solid #e5e7eb",
                  textDecoration: "none",
                  color: "#1f2937",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <span>💵 Record Offline Payment / Invoice Ledger</span>
                <span style={{ color: PRIMARY }}>View Invoices →</span>
              </Link>

              <Link
                to="/platform/plans"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 16px",
                  borderRadius: 8,
                  background: "#f9fafb",
                  border: "1px solid #e5e7eb",
                  textDecoration: "none",
                  color: "#1f2937",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <span>🏷️ Modify Pricing, Employee Limits & Feature Flags</span>
                <span style={{ color: PRIMARY }}>Configure →</span>
              </Link>
            </div>
          </CardV2>
        </div>

        {/* Section 3: Recent Organizations Table */}
        <CardV2 style={{ padding: "24px 28px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 18,
            }}
          >
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#111827" }}>
                Recently Registered Customer Organizations
              </h2>
              <span style={{ fontSize: 12.5, color: "#6b7280" }}>
                Live companies provisioned on SCAIL HRMS cloud infrastructure
              </span>
            </div>
            <Link
              to="/platform/organizations"
              style={{
                fontSize: 13,
                color: PRIMARY,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              View All ({stats.totalOrganizations}) →
            </Link>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Company</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Code</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Subdomain</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Plan</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Status</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Staff Count</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Created</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentOrganizations.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ padding: "30px", textAlign: "center", color: "#9ca3af", fontSize: 13 }}>
                      {loading ? "Loading organizations..." : "No organizations registered yet."}
                    </td>
                  </tr>
                ) : (
                  recentOrganizations.map((org) => (
                    <tr key={org._id} style={{ borderBottom: "1px solid #f9fafb" }}>
                      <td style={{ padding: "14px", fontWeight: 600, color: "#111827", fontSize: 13.5 }}>
                        {org.name}
                      </td>
                      <td style={{ padding: "14px", fontFamily: mono, fontSize: 12.5, color: PRIMARY, fontWeight: 700 }}>
                        {org.companyCode}
                      </td>
                      <td style={{ padding: "14px", fontSize: 12.5, color: "#6b7280" }}>
                        <code>{org.slug}.staffsync.com</code>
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
                      <td style={{ padding: "14px", fontSize: 13, color: "#374151" }}>
                        <strong>{org.employeeCount || 0}</strong> / {org.limits?.maxEmployees || 50}
                      </td>
                      <td style={{ padding: "14px", fontSize: 12.5, color: "#6b7280" }}>
                        {new Date(org.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ padding: "14px", textAlign: "right" }}>
                        <Link
                          to={`/platform/organizations?search=${org.companyCode}`}
                          style={{
                            fontSize: 12.5,
                            color: PRIMARY,
                            fontWeight: 600,
                            textDecoration: "none",
                          }}
                        >
                          Manage →
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardV2>
      </div>
    </>
  );
}
