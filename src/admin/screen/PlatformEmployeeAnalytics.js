// src/admin/screen/PlatformEmployeeAnalytics.js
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

export default function PlatformEmployeeAnalytics() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    summary: {
      totalEmployees: 0,
      activeEmployees: 0,
      inactiveEmployees: 0,
      organizationCount: 0,
      averageUtilization: 0,
      nearCapacityCount: 0,
    },
    distribution: [],
  });
  const [search, setSearch] = useState("");
  const [filterCapacity, setFilterCapacity] = useState("all");

  useEffect(() => {
    fetchEmployeeAnalytics();
  }, []);

  const fetchEmployeeAnalytics = async () => {
    setLoading(true);
    try {
      const res = await PlatformApi.getEmployeeAnalytics();
      if (res.success) {
        setData({
          summary: res.summary || {},
          distribution: res.distribution || [],
        });
      }
    } catch (err) {
      console.error("Error fetching employee analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  const { summary, distribution } = data;

  const filteredDistribution = distribution.filter((item) => {
    const q = search.toLowerCase();
    const nameMatch = !search || item.organizationName?.toLowerCase().includes(q) || item.companyCode?.toLowerCase().includes(q);

    if (!nameMatch) return false;

    if (filterCapacity === "near_capacity") {
      return item.utilizationRate >= 80;
    }
    if (filterCapacity === "normal") {
      return item.utilizationRate < 80;
    }
    return true;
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
                  Cross-Tenant Workforce Telemetry
                </h1>
                <Badge tone="purple">Privacy-Preserving Aggregate</Badge>
              </div>
              <p style={{ fontSize: 13.5, color: "#6b7280", margin: "4px 0 0" }}>
                Aggregate workforce headcounts and license quota utilization across customer organizations.
              </p>
            </div>

            <button
              onClick={fetchEmployeeAnalytics}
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
              ↻ Refresh Telemetry
            </button>
          </div>
        </div>

        {/* Data Privacy Policy Notice */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 18px",
            borderRadius: 8,
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            color: "#1e40af",
            fontSize: 13,
            marginBottom: 24,
          }}
        >
          <span style={{ fontSize: 16 }}>🛡️</span>
          <div>
            <strong>Strict SaaS Tenant Privacy Active:</strong> Platform superadmin views high-level headcount capacity and license limit utilization. Individual employee salary, bank accounts, and personal confidential records are strictly isolated within each tenant’s private database perimeter.
          </div>
        </div>

        {/* KPI Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16,
            marginBottom: 28,
          }}
        >
          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Total Provisioned Workforce
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#111827", marginTop: 6 }}>
              {loading ? "..." : summary.totalEmployees}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              Across {summary.organizationCount} tenant companies
            </div>
          </CardV2>

          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Active Staff Headcount
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#059669", marginTop: 6 }}>
              {loading ? "..." : summary.activeEmployees}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              Currently punching & active in app
            </div>
          </CardV2>

          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Inactive / Offboarded
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#6b7280", marginTop: 6 }}>
              {loading ? "..." : summary.inactiveEmployees}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              Preserved historical archives
            </div>
          </CardV2>

          <CardV2 style={{ padding: "20px 22px" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", textTransform: "uppercase" }}>
              Near Quota Capacity (≥80%)
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: summary.nearCapacityCount > 0 ? "#d97706" : "#059669", marginTop: 6 }}>
              {loading ? "..." : summary.nearCapacityCount}
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
              Candidates for plan tier upgrades
            </div>
          </CardV2>
        </div>

        {/* Distribution Table */}
        <CardV2 style={{ padding: "20px 24px" }}>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#111827" }}>
                Organization Capacity & Headcount Utilization
              </h2>
              <span style={{ fontSize: 12.5, color: "#6b7280" }}>
                Monitors tenant seat consumption against purchased plan limits
              </span>
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input
                type="text"
                placeholder="Search organization or code..."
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
                value={filterCapacity}
                onChange={(e) => setFilterCapacity(e.target.value)}
                style={{
                  padding: "7px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  fontSize: 13,
                  outline: "none",
                  background: "#fff",
                }}
              >
                <option value="all">All Organizations</option>
                <option value="near_capacity">Near Capacity (≥80%)</option>
                <option value="normal">Normal Utilization (&lt;80%)</option>
              </select>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Organization</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Company Code</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Plan Tier</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Total Employees</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Active / Inactive</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Capacity Quota</th>
                  <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Status Alert</th>
                </tr>
              </thead>
              <tbody>
                {filteredDistribution.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ padding: "40px", textAlign: "center", color: "#9ca3af", fontSize: 13.5 }}>
                      {loading ? "Loading workforce telemetry..." : "No organizations matching criteria."}
                    </td>
                  </tr>
                ) : (
                  filteredDistribution.map((item, idx) => {
                    const utilPercent = item.utilizationRate || 0;
                    const isHigh = utilPercent >= 80;
                    const isAtLimit = utilPercent >= 100;

                    return (
                      <tr key={item.organizationId || idx} style={{ borderBottom: "1px solid #f9fafb" }}>
                        <td style={{ padding: "14px" }}>
                          <div style={{ fontWeight: 600, color: "#111827", fontSize: 13.5 }}>
                            {item.organizationName}
                          </div>
                          <div style={{ fontSize: 12, color: "#6b7280" }}>
                            {item.slug}.staffsync.com
                          </div>
                        </td>

                        <td style={{ padding: "14px", fontFamily: mono, fontSize: 12.5, fontWeight: 700, color: PRIMARY }}>
                          {item.companyCode}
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
                            {item.planName || "Standard"}
                          </span>
                        </td>

                        <td style={{ padding: "14px", fontSize: 14, fontWeight: 700, color: "#111827" }}>
                          {item.totalEmployees}
                        </td>

                        <td style={{ padding: "14px", fontSize: 12.5, color: "#4b5563" }}>
                          <span style={{ color: "#059669", fontWeight: 600 }}>{item.activeEmployees} active</span>
                          {" / "}
                          <span style={{ color: "#9ca3af" }}>{item.inactiveEmployees} inactive</span>
                        </td>

                        <td style={{ padding: "14px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                            <span style={{ fontWeight: 600, color: isHigh ? "#b45309" : "#374151" }}>
                              {item.totalEmployees} of {item.maxEmployees}
                            </span>
                            <span style={{ fontWeight: 700, color: isAtLimit ? "#dc2626" : isHigh ? "#d97706" : "#059669" }}>
                              {utilPercent}%
                            </span>
                          </div>
                          <div style={{ width: 130, height: 6, background: "#f3f4f6", borderRadius: 3, overflow: "hidden" }}>
                            <div
                              style={{
                                width: `${Math.min(100, utilPercent)}%`,
                                height: "100%",
                                background: isAtLimit ? "#dc2626" : isHigh ? "#f59e0b" : "#10b981",
                                borderRadius: 3,
                              }}
                            />
                          </div>
                        </td>

                        <td style={{ padding: "14px" }}>
                          {isAtLimit ? (
                            <Badge tone="red" dot>At Limit (Upgrade Required)</Badge>
                          ) : isHigh ? (
                            <Badge tone="amber" dot>Near Capacity</Badge>
                          ) : (
                            <Badge tone="green" dot>Healthy Capacity</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardV2>
      </div>
    </>
  );
}
