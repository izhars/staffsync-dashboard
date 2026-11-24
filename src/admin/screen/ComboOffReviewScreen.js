// src/pages/ComboOffReviewScreen.js
import React, { useEffect, useState, useContext, useMemo, useCallback } from 'react';
import ComboApi from "../api/ComboApi";
import { useTheme } from '../context/ThemeContext';
import { AdminContext } from '../context/AdminContext';
import {
  GlobalStyles, Card, Badge, IconChip, Spinner, ProgressBar,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle, selectStyle,
} from '../designSystem';

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  clipboard: ["M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2", "M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", "M9 12h6M9 16h6"],
  list: ["M8 6h13", "M8 12h13", "M8 18h13", "M3 6h.01", "M3 12h.01", "M3 18h.01"],
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M23 21v-2a4 4 0 00-3-3.87", "M16 3.13a4 4 0 010 7.75"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  badge: ["M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"],
  inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"],
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const statusTone = (status) => ({
  pending: "amber", approved: "green", rejected: "red",
}[status] || "slate");

const statusLabel = (status) => ({
  pending: "Pending", approved: "Approved", rejected: "Rejected",
}[status] || status);

const fmtDate = (d, opts) => {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("en-IN", opts || { day: "2-digit", month: "short", year: "numeric" });
  } catch { return "—"; }
};

const initials = (emp) => {
  if (!emp) return "?";
  const f = emp.firstName?.charAt(0) || "";
  const l = emp.lastName?.charAt(0) || "";
  return (f + l).toUpperCase() || "?";
};

const fullName = (emp) => {
  if (!emp) return "N/A";
  return `${emp.firstName || ""} ${emp.lastName || ""}`.trim() || "N/A";
};

// ─── Main Component ─────────────────────────────────────────────────────────
const ComboOffReviewScreen = () => {
  const [comboOffs, setComboOffs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [monthlySummary, setMonthlySummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [viewMode, setViewMode] = useState("list");
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchComboOffs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await ComboApi.getAllComboOffs(statusFilter);
      if (res.success) {
        setComboOffs(res.data.comboOffs || res.data || []);
      }
      setError("");
    } catch (err) {
      console.error("Error fetching combo offs:", err);
      setError(err.message || "Failed to fetch combo offs");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  const fetchMonthlySummary = useCallback(async () => {
    try {
      setSummaryLoading(true);
      const res = await ComboApi.getMonthlyComboOffSummary(selectedMonth, selectedYear);
      if (res.success) setMonthlySummary(res.data);
    } catch (err) {
      console.error("Error fetching summary:", err);
      setMonthlySummary(null);
    } finally {
      setSummaryLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  const handleRefresh = async () => {
    setRefreshing(true);
    if (viewMode === "list") await fetchComboOffs();
    else await fetchMonthlySummary();
    setTimeout(() => setRefreshing(false), 800);
  };

  const handleAction = async (id, action) => {
    try {
      const res = await ComboApi.reviewComboOff(id, action);
      if (res.success) {
        fetchComboOffs();
        showNotification(`Combo off ${action}d successfully`, "success");
      }
    } catch (err) {
      showNotification(err.message, "error");
    }
  };

  const showNotification = (message, type) => {
    const notification = document.createElement("div");
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed; top: 20px; right: 20px; padding: 14px 22px;
      border-radius: 10px; color: white; font-weight: 600; font-size: 13px;
      font-family: ${font};
      box-shadow: 0 8px 24px rgba(0,0,0,0.15);
      transform: translateX(400px); transition: transform 0.3s ease;
      z-index: 10000;
      background: ${type === "success" ? COLORS.green.text : COLORS.red.text};
    `;
    document.body.appendChild(notification);
    setTimeout(() => notification.style.transform = "translateX(0)", 10);
    setTimeout(() => {
      notification.style.transform = "translateX(400px)";
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  };

  useEffect(() => { fetchComboOffs(); }, [fetchComboOffs]);

  useEffect(() => {
    if (viewMode === "summary") fetchMonthlySummary();
  }, [viewMode, fetchMonthlySummary]);

  // ─── Derived ──────────────────────────────────────────────────────────────
  const filteredComboOffs = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return comboOffs.filter((c) => {
      const name = `${c.employee?.firstName || ""} ${c.employee?.lastName || ""}`.toLowerCase();
      return name.includes(q);
    });
  }, [comboOffs, searchTerm]);

  const stats = useMemo(() => ({
    total: comboOffs.length,
    pending: comboOffs.filter((c) => c.status === "pending").length,
    approved: comboOffs.filter((c) => c.status === "approved").length,
    rejected: comboOffs.filter((c) => c.status === "rejected").length,
  }), [comboOffs]);

  const hasActiveFilters = !!searchTerm || !!statusFilter;
  const clearFilters = () => { setSearchTerm(""); setStatusFilter(""); };

  // ─── Guards ───────────────────────────────────────────────────────────────
  if (adminLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <Spinner size={30} />
      </div>
    );
  }

  if (!admin || !admin.role) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <div style={{ background: CARD_BG, padding: 40, borderRadius: 12, textAlign: "center", border: "0.5px solid #f3f4f6", maxWidth: 340 }}>
          <IconChip tone="red" size={44}>
            <Icon d={Icons.warning} size={22} color={COLORS.red.text} />
          </IconChip>
          <h2 style={{ margin: "16px 0 6px 0", fontSize: 18, fontWeight: 700, color: "#1a1d29" }}>Access denied</h2>
          <p style={{ color: "#6b7280", fontSize: 13, margin: 0 }}>You are not authorized to access this page.</p>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const metrics = [
    { label: "Total requests", value: stats.total, icon: Icons.clipboard, tone: "blue", sub: "All combo offs" },
    { label: "Pending review", value: stats.pending, icon: Icons.clock, tone: "amber", sub: "Awaiting action" },
    { label: "Approved", value: stats.approved, icon: Icons.check, tone: "green", sub: "Accepted requests" },
    { label: "Rejected", value: stats.rejected, icon: Icons.cancel, tone: "red", sub: "Declined requests" },
  ];

  return (
    <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      {/* ── Sticky wrapper — full-width, PAGE_BG so scrolled content is hidden ── */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          background: PAGE_BG,
          padding: '12px 12px 0',
        }}
      >
        {/* Inner rounded card */}
        <div
          style={{
            background: CARD_BG,
            border: '0.5px solid #f3f4f6',
            borderRadius: 14,
            boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)',
          }}
        >
          <div style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <IconChip tone="blue" size={28}>
                <Icon d={Icons.clipboard} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Combo off management</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Review and manage employee combo off requests</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Badge tone="amber" dot>{stats.pending} pending</Badge>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: '0 12px', fontSize: 12 }}
                onClick={handleRefresh}
                disabled={refreshing || loading}
              >
                {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                {refreshing ? "Refreshing…" : "Refresh"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: '20px 12px 48px' }}>

        {/* ── View Toggle ───────────────────────────────────────────────── */}
        <Card style={{ padding: 14, marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ fontSize: 13, color: '#6b7280', fontWeight: 500 }}>
              View mode
            </div>
            <div style={{ display: 'flex', gap: 4, background: '#f9fafb', padding: 4, borderRadius: 10, border: '0.5px solid #f3f4f6' }}>
              {[
                { id: 'list', label: 'Requests', icon: Icons.list },
                { id: 'summary', label: 'Summary', icon: Icons.chart },
              ].map((opt) => {
                const active = viewMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setViewMode(opt.id)}
                    style={{
                      ...btnGhost,
                      height: 32, padding: '0 14px',
                      background: active ? PRIMARY : 'transparent',
                      color: active ? '#fff' : '#6b7280',
                      border: active ? `0.5px solid ${PRIMARY}` : '0.5px solid transparent',
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    <Icon d={opt.icon} size={13} color={active ? '#fff' : '#6b7280'} />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* ── Stats Cards ───────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          {metrics.map((m, idx) => (
            <Card key={idx} delay={idx * 25} style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <IconChip tone={m.tone} size={34}>
                  <Icon d={m.icon} size={16} color={COLORS[m.tone]?.text || PRIMARY} />
                </IconChip>
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1d29', fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
                {m.value}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>{m.label}</div>
              <div style={{ fontSize: 11, color: '#9ca3af' }}>{m.sub}</div>
            </Card>
          ))}
        </div>

        {viewMode === "list" ? (
          <>
            {/* ── Filters ───────────────────────────────────────────────── */}
            <Card style={{ padding: 18, marginBottom: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'end' }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                    Search employees
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Icon d={Icons.search} size={14} color="#9ca3af" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      style={{ ...inputStyle, paddingLeft: 34 }}
                      placeholder="Search by employee name…"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
                    Status
                  </label>
                  <select
                    style={{ ...inputStyle, cursor: 'pointer' }}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              {hasActiveFilters && (
                <div style={{ marginTop: 14 }}>
                  <button className="ds-btn-ghost" style={btnGhost} onClick={clearFilters}>
                    Clear all filters
                  </button>
                </div>
              )}
            </Card>

            {/* ── Filter Summary ────────────────────────────────────────── */}
            {hasActiveFilters && (
              <div style={{
                background: COLORS.blue.bg, border: `0.5px solid ${COLORS.blue.border}`,
                padding: '10px 16px', borderRadius: 8, marginBottom: 16,
                fontSize: 12.5, color: COLORS.blue.text,
              }}>
                Showing <strong>{filteredComboOffs.length}</strong> of <strong>{comboOffs.length}</strong> requests
                {searchTerm && ` matching "${searchTerm}"`}
                {statusFilter && ` with status "${statusLabel(statusFilter)}"`}
              </div>
            )}

            {/* ── Error ─────────────────────────────────────────────────── */}
            {error && (
              <Card style={{ padding: 18, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14, borderColor: COLORS.red.border }}>
                <Badge tone="red">Error</Badge>
                <p style={{ color: '#6b7280', margin: 0, fontSize: 13, flex: 1 }}>{error}</p>
                <button className="ds-btn-primary" style={btnPrimary} onClick={fetchComboOffs}>Retry</button>
              </Card>
            )}

            {/* ── Table ─────────────────────────────────────────────────── */}
            {loading ? (
              <Card style={{ padding: 60, textAlign: 'center' }}>
                <Spinner size={30} />
                <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading combo off requests…</p>
              </Card>
            ) : filteredComboOffs.length === 0 ? (
              <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
                <div style={{ display: 'inline-flex', marginBottom: 14 }}>
                  <IconChip tone="slate" size={48}>
                    <Icon d={Icons.inbox} size={22} color="#9ca3af" />
                  </IconChip>
                </div>
                <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>No requests found</h3>
                <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 360, margin: '0 auto 18px' }}>
                  {hasActiveFilters ? 'Try adjusting your search criteria or filters' : 'There are no combo off requests matching your filters.'}
                </p>
                {hasActiveFilters && (
                  <button className="ds-btn-primary" style={btnPrimary} onClick={clearFilters}>Clear all filters</button>
                )}
              </Card>
            ) : (
              <Card style={{ overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 13, minWidth: 1000 }}>
                    <thead>
                      <tr style={{ background: '#f9fafb' }}>
                        {['Employee', 'Employee ID', 'Work date', 'Reason', 'Applied on', 'Status', 'Actions'].map((h, idx) => (
                          <th key={idx} style={{
                            padding: '12px 16px', textAlign: 'left', fontWeight: 600,
                            color: '#9ca3af', fontSize: 11, textTransform: 'uppercase',
                            letterSpacing: '0.06em', borderBottom: '0.5px solid #f3f4f6',
                            whiteSpace: 'nowrap',
                          }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredComboOffs.map((c) => (
                        <tr
                          key={c._id}
                          style={{ borderBottom: '0.5px solid #f3f4f6', transition: 'background 0.15s ease' }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f9fafb'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                        >
                          {/* Employee */}
                          <td style={{ padding: 14 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <IconChip tone="blue" size={36}>{initials(c.employee)}</IconChip>
                              <div>
                                <div style={{ color: '#1a1d29', fontWeight: 600, fontSize: 13 }}>{fullName(c.employee)}</div>
                                {c.employee?.email && (
                                  <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{c.employee.email}</div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Employee ID */}
                          <td style={{ padding: 14 }}>
                            <span style={{ fontSize: 12, color: '#6b7280', fontFamily: mono }}>
                              {c.employee?.employeeId || '—'}
                            </span>
                          </td>

                          {/* Work Date */}
                          <td style={{ padding: 14 }}>
                            <Badge tone="slate">
                              <Icon d={Icons.calendar} size={10} color={COLORS.slate.text} />
                              {fmtDate(c.workDate)}
                            </Badge>
                          </td>

                          {/* Reason */}
                          <td style={{ padding: 14 }}>
                            <div title={c.reason || 'No reason'} style={{
                              maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap', color: '#374151', fontSize: 12.5, cursor: 'help',
                            }}>
                              {c.reason || 'No reason provided'}
                            </div>
                          </td>

                          {/* Applied On */}
                          <td style={{ padding: 14 }}>
                            <span style={{ fontSize: 12, color: '#6b7280' }}>
                              {fmtDate(c.createdAt, { day: '2-digit', month: 'short' })}
                            </span>
                          </td>

                          {/* Status */}
                          <td style={{ padding: 14 }}>
                            <Badge tone={statusTone(c.status)} dot>{statusLabel(c.status)}</Badge>
                          </td>

                          {/* Actions */}
                          <td style={{ padding: 14 }}>
                            {c.status === "pending" ? (
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                <button
                                  onClick={() => handleAction(c._id, "approve")}
                                  style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.green.text, background: COLORS.green.bg, borderColor: COLORS.green.border }}
                                >
                                  <Icon d={Icons.check} size={11} color={COLORS.green.text} /> Approve
                                </button>
                                <button
                                  onClick={() => handleAction(c._id, "reject")}
                                  style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border }}
                                >
                                  <Icon d={Icons.cancel} size={11} color={COLORS.red.text} /> Reject
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: 12, color: '#9ca3af', fontStyle: 'italic' }}>
                                {c.status === "approved" ? "✓ Approved" : "✕ Rejected"}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </>
        ) : (
          /* ── Monthly Summary View ─────────────────────────────────────── */
          <Card style={{ padding: 24 }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              marginBottom: 24, paddingBottom: 20, borderBottom: '0.5px solid #f3f4f6',
              flexWrap: 'wrap', gap: 14,
            }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29', marginBottom: 4 }}>Monthly summary</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Approved combo offs by employee</div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  style={{ ...selectStyle, height: 36, padding: '0 12px', minWidth: 140 }}
                >
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {new Date(2000, i).toLocaleString("en", { month: "long" })}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  style={{ ...selectStyle, height: 36, padding: '0 12px', minWidth: 100 }}
                >
                  {Array.from({ length: 5 }, (_, i) => (
                    <option key={i} value={new Date().getFullYear() - i}>
                      {new Date().getFullYear() - i}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {summaryLoading ? (
              <div style={{ padding: 60, textAlign: 'center' }}>
                <Spinner size={30} />
                <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading summary…</p>
              </div>
            ) : monthlySummary ? (
              <>
                <Card style={{
                  padding: 28, marginBottom: 24, textAlign: 'center',
                  background: COLORS.blue.bg, border: `0.5px solid ${COLORS.blue.border}`,
                }}>
                  <div style={{ fontSize: 42, fontWeight: 700, color: COLORS.blue.text, fontFamily: mono, lineHeight: 1, marginBottom: 8 }}>
                    {monthlySummary.totalEmployees || 0}
                  </div>
                  <div style={{ fontSize: 13, color: COLORS.blue.text, fontWeight: 500 }}>
                    Employees with approved combo offs
                  </div>
                </Card>

                {monthlySummary.summary && monthlySummary.summary.length > 0 ? (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 13, minWidth: 600 }}>
                      <thead>
                        <tr style={{ background: '#f9fafb' }}>
                          {['Employee name', 'Employee ID', 'Total approved'].map((h, idx) => (
                            <th key={idx} style={{
                              padding: '12px 16px', textAlign: 'left', fontWeight: 600,
                              color: '#9ca3af', fontSize: 11, textTransform: 'uppercase',
                              letterSpacing: '0.06em', borderBottom: '0.5px solid #f3f4f6',
                              whiteSpace: 'nowrap',
                            }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {monthlySummary.summary.map((emp, idx) => (
                          <tr key={idx} style={{ borderBottom: '0.5px solid #f3f4f6' }}>
                            <td style={{ padding: 14 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <IconChip tone="blue" size={36}>
                                  {(emp.name || "").split(" ").map(x => x[0]).join("").toUpperCase().slice(0, 2) || "?"}
                                </IconChip>
                                <span style={{ color: '#1a1d29', fontWeight: 600, fontSize: 13 }}>{emp.name}</span>
                              </div>
                            </td>
                            <td style={{ padding: 14 }}>
                              <span style={{ fontSize: 12, color: '#6b7280', fontFamily: mono }}>
                                {emp.employeeId || '—'}
                              </span>
                            </td>
                            <td style={{ padding: 14 }}>
                              <Badge tone="blue">{emp.totalApproved}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '56px 20px' }}>
                    <div style={{ display: 'inline-flex', marginBottom: 14 }}>
                      <IconChip tone="slate" size={48}>
                        <Icon d={Icons.inbox} size={22} color="#9ca3af" />
                      </IconChip>
                    </div>
                    <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>No approved combo offs</h3>
                    <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 360, margin: '0 auto' }}>
                      No approved combo offs found for the selected period.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '56px 20px' }}>
                <div style={{ display: 'inline-flex', marginBottom: 14 }}>
                  <IconChip tone="slate" size={48}>
                    <Icon d={Icons.inbox} size={22} color="#9ca3af" />
                  </IconChip>
                </div>
                <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>No summary available</h3>
                <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 360, margin: '0 auto' }}>
                  No data available for the selected period.
                </p>
              </div>
            )}
          </Card>
        )}
      </main>
    </div>
  );
};

export default ComboOffReviewScreen;