// src/admin/screen/PlatformSupportAudit.js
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

export default function PlatformSupportAudit() {
  const [activeTab, setActiveTab] = useState("tickets"); // "tickets" | "audit"

  // Tickets state
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [ticketFilter, setTicketFilter] = useState("all");
  const [ticketSearch, setTicketSearch] = useState("");

  // Audit state
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [auditFilter, setAuditFilter] = useState("all");

  const [message, setMessage] = useState("");

  useEffect(() => {
    if (activeTab === "tickets") {
      fetchTickets();
    } else {
      fetchAuditLogs();
    }
  }, [activeTab, ticketFilter, auditFilter]);

  const fetchTickets = async () => {
    setLoadingTickets(true);
    try {
      const params = {};
      if (ticketFilter !== "all") params.status = ticketFilter;
      const res = await PlatformApi.getSupportTickets(params);
      if (res.success && res.tickets) {
        setTickets(res.tickets);
      }
    } catch (err) {
      console.error("Error loading support tickets:", err);
    } finally {
      setLoadingTickets(false);
    }
  };

  const fetchAuditLogs = async () => {
    setLoadingAudit(true);
    try {
      const params = { limit: 100 };
      if (auditFilter !== "all") params.action = auditFilter;
      const res = await PlatformApi.getAuditLogs(params);
      if (res.success && res.logs) {
        setAuditLogs(res.logs);
      }
    } catch (err) {
      console.error("Error loading audit logs:", err);
    } finally {
      setLoadingAudit(false);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    const q = ticketSearch.toLowerCase();
    const subject = t.subject?.toLowerCase() || "";
    const org = t.organization?.name?.toLowerCase() || "";
    const user = t.user?.name?.toLowerCase() || "";

    return !ticketSearch || subject.includes(q) || org.includes(q) || user.includes(q);
  });

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case "urgent":
        return <Badge tone="red" dot>Urgent</Badge>;
      case "high":
        return <Badge tone="amber" dot>High</Badge>;
      case "medium":
        return <Badge tone="blue">Medium</Badge>;
      default:
        return <Badge tone="slate">Low</Badge>;
    }
  };

  const getTicketStatusBadge = (status) => {
    switch (status) {
      case "resolved":
        return <Badge tone="green" dot>Resolved</Badge>;
      case "in_progress":
        return <Badge tone="amber" dot>In Progress</Badge>;
      case "open":
        return <Badge tone="blue" dot>Open</Badge>;
      case "closed":
        return <Badge tone="slate">Closed</Badge>;
      default:
        return <Badge tone="slate">{status || "Open"}</Badge>;
    }
  };

  const getActionBadge = (action) => {
    switch (action) {
      case "SUSPEND_ORGANIZATION":
        return <Badge tone="red">Suspended</Badge>;
      case "ACTIVATE_ORGANIZATION":
        return <Badge tone="green">Activated</Badge>;
      case "EXTEND_TRIAL":
        return <Badge tone="blue">Trial Extended</Badge>;
      case "OVERRIDE_LIMITS":
        return <Badge tone="purple">Limits Overridden</Badge>;
      case "CHANGE_PLAN":
      case "CREATE_PLAN":
      case "UPDATE_PLAN":
        return <Badge tone="blue">Plan Config</Badge>;
      case "RECORD_PAYMENT":
        return <Badge tone="green">Payment Recorded</Badge>;
      case "CANCEL_SUBSCRIPTION":
        return <Badge tone="red">Cancelled</Badge>;
      default:
        return <Badge tone="slate">{action ? action.replace(/_/g, ' ') : "Audit"}</Badge>;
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
                  Customer Support & Platform Audit Trail
                </h1>
                <Badge tone="purple">Compliance & Governance</Badge>
              </div>
              <p style={{ fontSize: 13.5, color: "#6b7280", margin: "4px 0 0" }}>
                Multi-tenant customer support ticket desk and immutable platform superadmin activity logs.
              </p>
            </div>

            <button
              onClick={activeTab === "tickets" ? fetchTickets : fetchAuditLogs}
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
              ↻ Refresh Data
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: "flex", gap: 12, borderBottom: "1px solid #e5e7eb", marginBottom: 24 }}>
          <button
            onClick={() => setActiveTab("tickets")}
            style={{
              padding: "10px 18px",
              border: "none",
              borderBottom: activeTab === "tickets" ? `2px solid ${PRIMARY}` : "2px solid transparent",
              background: "none",
              fontWeight: 700,
              fontSize: 14,
              color: activeTab === "tickets" ? PRIMARY : "#6b7280",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            Customer Support Tickets ({tickets.length})
          </button>

          <button
            onClick={() => setActiveTab("audit")}
            style={{
              padding: "10px 18px",
              border: "none",
              borderBottom: activeTab === "audit" ? `2px solid ${PRIMARY}` : "2px solid transparent",
              background: "none",
              fontWeight: 700,
              fontSize: 14,
              color: activeTab === "audit" ? PRIMARY : "#6b7280",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            Platform Superadmin Audit Trail
          </button>
        </div>

        {/* TAB 1: Support Tickets */}
        {activeTab === "tickets" && (
          <CardV2 style={{ padding: "20px 24px" }}>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#111827" }}>
                  Tickets Across All Customer Organizations
                </h3>
                <span style={{ fontSize: 12.5, color: "#6b7280" }}>
                  Tenant issues, feature inquiries, and technical support requests
                </span>
              </div>

              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <input
                  type="text"
                  placeholder="Search subject or organization..."
                  value={ticketSearch}
                  onChange={(e) => setTicketSearch(e.target.value)}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 8,
                    border: "1px solid #d1d5db",
                    fontSize: 13,
                    outline: "none",
                  }}
                />

                <select
                  value={ticketFilter}
                  onChange={(e) => setTicketFilter(e.target.value)}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 8,
                    border: "1px solid #d1d5db",
                    fontSize: 13,
                    outline: "none",
                    background: "#fff",
                  }}
                >
                  <option value="all">All Statuses</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Ticket Subject</th>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Organization</th>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>User / Requester</th>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Priority</th>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Status</th>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ padding: "40px", textAlign: "center", color: "#9ca3af", fontSize: 13.5 }}>
                        {loadingTickets ? "Loading customer tickets..." : "No support tickets currently found."}
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map((t) => (
                      <tr key={t._id} style={{ borderBottom: "1px solid #f9fafb" }}>
                        <td style={{ padding: "14px" }}>
                          <div style={{ fontWeight: 600, color: "#111827", fontSize: 13.5 }}>
                            {t.subject || "Support Inquiry"}
                          </div>
                          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>
                            Category: {t.category || "General"}
                          </div>
                        </td>

                        <td style={{ padding: "14px" }}>
                          <div style={{ fontWeight: 600, color: "#374151", fontSize: 13 }}>
                            {t.organization?.name || "Customer Tenant"}
                          </div>
                          <div style={{ fontSize: 11.5, color: PRIMARY, fontFamily: mono, fontWeight: 700 }}>
                            {t.organization?.companyCode}
                          </div>
                        </td>

                        <td style={{ padding: "14px", fontSize: 12.5, color: "#4b5563" }}>
                          <div>{t.user?.name || "Tenant Member"}</div>
                          <div style={{ fontSize: 11.5, color: "#9ca3af" }}>{t.user?.email}</div>
                        </td>

                        <td style={{ padding: "14px" }}>
                          {getPriorityBadge(t.priority)}
                        </td>

                        <td style={{ padding: "14px" }}>
                          {getTicketStatusBadge(t.status)}
                        </td>

                        <td style={{ padding: "14px", fontSize: 12.5, color: "#6b7280" }}>
                          {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardV2>
        )}

        {/* TAB 2: Audit Logs */}
        {activeTab === "audit" && (
          <CardV2 style={{ padding: "20px 24px" }}>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#111827" }}>
                  Platform Superadmin Immutable Audit Trail
                </h3>
                <span style={{ fontSize: 12.5, color: "#6b7280" }}>
                  Records administrative actions: limit adjustments, status overrides, and tier changes
                </span>
              </div>

              <select
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                style={{
                  padding: "7px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  fontSize: 13,
                  outline: "none",
                  background: "#fff",
                }}
              >
                <option value="all">All Action Types</option>
                <option value="ORG_STATUS_UPDATE">Org Status Updates</option>
                <option value="TRIAL_EXTENDED">Trial Extensions</option>
                <option value="LIMITS_OVERRIDDEN">Limits Overrides</option>
                <option value="OFFLINE_PAYMENT_RECORDED">Offline Payments</option>
              </select>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Action</th>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Summary & Notes</th>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Target Entity</th>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Performed By</th>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>IP Address</th>
                    <th style={{ padding: "12px 14px", fontSize: 11.5, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ padding: "40px", textAlign: "center", color: "#9ca3af", fontSize: 13.5 }}>
                        {loadingAudit ? "Loading audit trail..." : "No platform audit log entries found."}
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log._id} style={{ borderBottom: "1px solid #f9fafb" }}>
                        <td style={{ padding: "14px" }}>
                          {getActionBadge(log.action)}
                        </td>

                        <td style={{ padding: "14px", fontSize: 13, color: "#1f2937", maxWidth: 320 }}>
                          {log.summary || log.description || "Administrative modification executed"}
                        </td>

                        <td style={{ padding: "14px", fontSize: 12.5, color: "#4b5563" }}>
                          {log.targetOrganization?.name || log.targetEntity || log.organizationName || "System / Global"}
                        </td>

                        <td style={{ padding: "14px", fontSize: 12.5, color: "#111827", fontWeight: 500 }}>
                          {log.actor?.name || log.performedBy?.name || log.adminEmail || "Platform Superadmin"}
                        </td>

                        <td style={{ padding: "14px", fontFamily: mono, fontSize: 11.5, color: "#6b7280" }}>
                          {log.ip || log.ipAddress || "127.0.0.1"}
                        </td>

                        <td style={{ padding: "14px", fontSize: 12.5, color: "#6b7280" }}>
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardV2>
        )}
      </div>
    </>
  );
}
