// src/pages/AdminLeavesScreen.js
import React, { useEffect, useState, useCallback, useMemo, useContext } from "react";
import { toast } from "react-toastify";
import LeavesApi from "../api/LeavesApi";
import { AdminContext } from "../context/AdminContext";
import {
  GlobalStyles, Card, Badge, IconChip, Spinner, ProgressBar,
  PAGE_BG, CARD_BG, PRIMARY, COLORS, font, mono,
  btnGhost, btnPrimary, inputStyle, selectStyle,
} from "../designSystem";

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  block: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M4.93 4.93l14.14 14.14"],
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  download: ["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  info: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 16v-4", "M12 8h.01"],
  moreVert: ["M12 13a1 1 0 100-2 1 1 0 000 2z", "M12 6a1 1 0 100-2 1 1 0 000 2z", "M12 20a1 1 0 100-2 1 1 0 000 2z"],
  person: ["M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2", "M12 11a4 4 0 100-8 4 4 0 000 8z"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  mail: ["M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z", "M22 6l-10 7L2 6"],
  briefcase: ["M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z", "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
};

// ─── Constants ──────────────────────────────────────────────────────────────
const TAB_CONFIG = [
  { label: "Pending", status: "pending", tone: "amber", icon: Icons.clock },
  { label: "Approved", status: "approved", tone: "green", icon: Icons.check },
  { label: "Rejected", status: "rejected", tone: "red", icon: Icons.cancel },
  { label: "Cancelled", status: "cancelled", tone: "slate", icon: Icons.block },
];

const LEAVE_TYPE_CONFIG = {
  casual: { label: "Casual Leave", color: "#ffc107", icon: "😊" },
  combo:  { label: "Combo Off",    color: "#6366f1", icon: "🔁" },
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString('en-IN', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Kolkata',
  });
};

const formatDateTimeIST = (dateString) => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata',
  });
};

const attendanceTone = (st) => {
  if (st === 'present') return 'green';
  if (st === 'LEAVE_PENDING') return 'amber';
  if (['FULL_DAY_LEAVE', 'FIRST_HALF_LEAVE', 'SECOND_HALF_LEAVE', 'on-leave'].includes(st)) return 'blue';
  if (st === 'absent') return 'red';
  return 'slate';
};

const getStatusConfig = (status) => {
  const config = TAB_CONFIG.find(t => t.status === status) || TAB_CONFIG[0];
  return { tone: config.tone, icon: config.icon, label: config.label };
};

const getLeaveTypeConfig = (type) => {
  return LEAVE_TYPE_CONFIG[type?.toLowerCase()] || {
    label: type || "Unknown", color: "#9e9e9e", icon: "❓"
  };
};

const getInitials = (leave) => {
  const name = leave.employee?.fullName ||
    `${leave.employee?.firstName || ""} ${leave.employee?.lastName || ""}`.trim();
  if (!name) return "?";
  return name.split(" ").map(x => x[0]).join("").toUpperCase().slice(0, 2);
};

const getEmployeeName = (leave) =>
  leave.employee?.fullName ||
  `${leave.employee?.firstName || ""} ${leave.employee?.lastName || ""}`.trim() ||
  "N/A";

// ─── Main Component ─────────────────────────────────────────────────────────
export default function AdminLeavesScreen({ token }) {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const canManageLeaves = ["platform_superadmin", "platform_admin", "superadmin", "hr_admin", "manager"].includes(
    String(admin?.role || "").toLowerCase()
  );

  const [allLeaves, setAllLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState(0);
  const [search, setSearch] = useState("");
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("");
  const [durationFilter, setDurationFilter] = useState("");

  const [selectedLeave, setSelectedLeave] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedLeaveForMenu, setSelectedLeaveForMenu] = useState(null);

  const currentTabConfig = TAB_CONFIG[tab];

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchLeaves = useCallback(async (showToast = false) => {
    try {
      setLoading(true);
      setError(null);
      const response = canManageLeaves
        ? await LeavesApi.getAllLeaves()
        : await LeavesApi.getMyLeaves();
      const leavesData = response?.success ? response.leaves : [];
      setAllLeaves(leavesData);
      if (showToast) toast.success(`Loaded ${leavesData.length} leave request(s) 📊`);
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || "Failed to fetch leaves";
      setError(errorMessage);
      setAllLeaves([]);
      if (showToast) toast.error(`${errorMessage} ❌`);
    } finally {
      setLoading(false);
    }
  }, [canManageLeaves]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchLeaves(false);
    setTimeout(() => setRefreshing(false), 800);
  };

  useEffect(() => { fetchLeaves(false); }, [fetchLeaves]);

  // ─── Derived data ─────────────────────────────────────────────────────────
  const filteredLeaves = useMemo(() => {
    if (!Array.isArray(allLeaves)) return [];
    return allLeaves.filter((leave) => {
      if (!leave || leave.status !== currentTabConfig.status) return false;

      const matchesSearch = !search ||
        `${leave.employee?.firstName} ${leave.employee?.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
        leave.employee?.email?.toLowerCase().includes(search.toLowerCase()) ||
        leave.leaveType?.toLowerCase().includes(search.toLowerCase()) ||
        leave.reason?.toLowerCase().includes(search.toLowerCase());

      const matchesType = !leaveTypeFilter || leave.leaveType === leaveTypeFilter;
      const matchesDuration = !durationFilter || leave.leaveDuration === durationFilter;

      return matchesSearch && matchesType && matchesDuration;
    });
  }, [allLeaves, currentTabConfig.status, search, leaveTypeFilter, durationFilter]);

  const stats = useMemo(() => {
    const initial = TAB_CONFIG.reduce((acc, t) => { acc[t.status] = 0; return acc; }, {});
    return allLeaves.reduce((acc, leave) => {
      if (leave?.status && acc.hasOwnProperty(leave.status)) acc[leave.status]++;
      return acc;
    }, initial);
  }, [allLeaves]);

  const hasActiveFilters = search || leaveTypeFilter || durationFilter;
  const clearFilters = () => { setSearch(""); setLeaveTypeFilter(""); setDurationFilter(""); };

  // ─── Actions ──────────────────────────────────────────────────────────────
  const handleApprove = useCallback(async (leave) => {
    try {
      await LeavesApi.approveLeave(leave._id);
      toast.success("Leave approved successfully ✅");
      fetchLeaves(false);
    } catch (err) {
      toast.error(`${err.response?.data?.message || "Approval failed"} ❌`);
    }
  }, [fetchLeaves]);

  const handleReject = useCallback(async () => {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }
    try {
      await LeavesApi.rejectLeave(selectedLeave._id, rejectionReason);
      toast.success("Leave rejected ❌");
      setRejectDialogOpen(false);
      setRejectionReason("");
      setSelectedLeave(null);
      fetchLeaves(false);
    } catch (err) {
      toast.error(`${err.response?.data?.message || "Rejection failed"} ❌`);
    }
  }, [selectedLeave, rejectionReason, fetchLeaves]);

  const handleCancel = useCallback(async () => {
    try {
      await LeavesApi.cancelLeave(selectedLeave._id, cancellationReason);
      toast.success("Leave cancelled successfully ⚠️");
      setCancelDialogOpen(false);
      setCancellationReason("");
      setSelectedLeave(null);
      fetchLeaves(false);
    } catch (err) {
      toast.error(`${err.response?.data?.message || "Cancellation failed"} ❌`);
    }
  }, [selectedLeave, cancellationReason, fetchLeaves]);

  const handleViewDetails = useCallback((leave) => {
    setSelectedLeave(leave);
    setDetailDialogOpen(true);
    setAnchorEl(null);
    setSelectedLeaveForMenu(null);
  }, []);

  const exportLeaves = useCallback(() => {
    if (filteredLeaves.length === 0) {
      toast.error("No data to export");
      return;
    }
    try {
      const csvContent = [
        ["Employee Name", "Email", "Employee ID", "Leave Type", "Duration", "Start Date", "End Date", "Total Days", "Reason", "Status", "Applied On"],
        ...filteredLeaves.map(leave => [
          `"${getEmployeeName(leave)}"`,
          `"${leave.employee?.email || ''}"`,
          `"${leave.employee?.employeeId || ''}"`,
          `"${leave.leaveType || ''}"`,
          `"${leave.leaveDuration || 'full'}"`,
          `"${formatDate(leave.startDate)}"`,
          `"${formatDate(leave.endDate)}"`,
          leave.totalDays || 0,
          `"${leave.reason || ''}"`,
          `"${leave.status || ''}"`,
          `"${formatDate(leave.appliedOn)}"`,
        ])
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `leaves_${currentTabConfig.status}_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success(`Exported ${filteredLeaves.length} records 📥`);
    } catch {
      toast.error("Export failed ❌");
    }
  }, [filteredLeaves, currentTabConfig.status]);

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
                <Icon d={Icons.calendar} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Leave management</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>Approve, track, and manage leave requests</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Badge tone="amber" dot>{stats.pending || 0} pending</Badge>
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

        {/* ── Stats Cards ───────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
          {TAB_CONFIG.map((config, idx) => {
            const active = tab === idx;
            const c = COLORS[config.tone] || COLORS.slate;
            return (
              <Card
                key={config.status}
                delay={idx * 25}
                onClick={() => setTab(idx)}
                style={{
                  padding: 18, cursor: 'pointer',
                  border: active ? `1px solid ${c.border}` : '0.5px solid #f3f4f6',
                  background: active ? c.bg : CARD_BG,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <IconChip tone={config.tone} size={34}>
                    <Icon d={config.icon} size={16} color={c.text} />
                  </IconChip>
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, color: c.text, fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
                  {stats[config.status] || 0}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 2 }}>{config.label} leaves</div>
                <div style={{ fontSize: 11, color: '#9ca3af' }}>{active ? 'Currently viewing' : 'Click to view'}</div>
              </Card>
            );
          })}
        </div>

        {/* ── Search & Filters ──────────────────────────────────────────── */}
        <Card style={{ padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Search</label>
              <div style={{ position: 'relative' }}>
                <Icon d={Icons.search} size={14} color="#9ca3af" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  style={{ ...inputStyle, paddingLeft: 34 }}
                  placeholder="Employee, type, or reason…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Leave type</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={leaveTypeFilter} onChange={(e) => setLeaveTypeFilter(e.target.value)}>
                <option value="">All types</option>
                {Object.entries(LEAVE_TYPE_CONFIG).map(([key, cfg]) => (
                  <option key={key} value={key}>{cfg.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>Duration</label>
              <select style={{ ...inputStyle, cursor: 'pointer' }} value={durationFilter} onChange={(e) => setDurationFilter(e.target.value)}>
                <option value="">All durations</option>
                <option value="full">Full day</option>
                <option value="half">Half day</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {hasActiveFilters && (
              <button className="ds-btn-ghost" style={btnGhost} onClick={clearFilters}>
                <Icon d={Icons.trash} size={12} /> Clear filters
              </button>
            )}
            <button
              className="ds-btn-primary"
              style={btnPrimary}
              onClick={exportLeaves}
              disabled={loading || filteredLeaves.length === 0}
            >
              <Icon d={Icons.download} size={12} color="#fff" />
              Export ({filteredLeaves.length})
            </button>
          </div>
        </Card>

        {/* ── Filter Summary ────────────────────────────────────────────── */}
        {hasActiveFilters && (
          <div style={{
            background: COLORS.blue.bg, border: `0.5px solid ${COLORS.blue.border}`,
            padding: '10px 16px', borderRadius: 8, marginBottom: 16,
            fontSize: 12.5, color: COLORS.blue.text,
          }}>
            Showing <strong>{filteredLeaves.length}</strong> of <strong>{allLeaves.length}</strong> requests
            {search && ` matching "${search}"`}
            {leaveTypeFilter && ` of type "${getLeaveTypeConfig(leaveTypeFilter).label}"`}
            {durationFilter && ` with duration "${durationFilter}"`}
          </div>
        )}

        {/* ── Error ─────────────────────────────────────────────────────── */}
        {error && (
          <Card style={{ padding: 18, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14, borderColor: COLORS.red.border }}>
            <Badge tone="red">Error</Badge>
            <p style={{ color: '#6b7280', margin: 0, fontSize: 13, flex: 1 }}>{error}</p>
            <button className="ds-btn-primary" style={btnPrimary} onClick={() => fetchLeaves(true)}>Retry</button>
          </Card>
        )}

        {/* ── Table ─────────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: 'center' }}>
            <Spinner size={30} />
            <p style={{ color: '#6b7280', fontSize: 13, marginTop: 12 }}>Loading leave requests…</p>
          </Card>
        ) : filteredLeaves.length === 0 ? (
          <Card style={{ textAlign: 'center', padding: '56px 20px' }}>
            <div style={{ fontSize: 40, marginBottom: 14, opacity: 0.4 }}>📭</div>
            <h3 style={{ color: '#1a1d29', marginBottom: 8, fontSize: 16, fontWeight: 600 }}>
              {search ? "No matching leaves found" : `No ${currentTabConfig.label.toLowerCase()} leaves`}
            </h3>
            <p style={{ color: '#9ca3af', fontSize: 13, maxWidth: 360, margin: '0 auto 18px' }}>
              {hasActiveFilters ? 'Try adjusting your search criteria or filters' : 'There are no leave requests in this category.'}
            </p>
            {hasActiveFilters && (
              <button className="ds-btn-primary" style={btnPrimary} onClick={clearFilters}>Clear all filters</button>
            )}
          </Card>
        ) : (
          <Card style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: 13, minWidth: 1100 }}>
                <thead>
                  <tr style={{ background: '#f9fafb' }}>
                    {['Employee', 'Leave type', 'Duration', 'Dates & Request Time', 'Attendance & Deadline', 'Reason', 'Status', 'Actions'].map((h, idx) => (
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
                  {filteredLeaves.map((leave) => {
                    const typeCfg = getLeaveTypeConfig(leave.leaveType);
                    const statusCfg = getStatusConfig(leave.status);
                    return (
                      <tr
                        key={leave._id}
                        style={{ borderBottom: '0.5px solid #f3f4f6', transition: 'background 0.15s ease' }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f9fafb'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        {/* Employee */}
                        <td style={{ padding: 14 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <IconChip tone="blue" size={36}>{getInitials(leave)}</IconChip>
                            <div>
                              <div style={{ color: '#1a1d29', fontWeight: 600, fontSize: 13 }}>{getEmployeeName(leave)}</div>
                              <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{leave.employee?.email || 'No email'}</div>
                              {leave.employee?.employeeId && (
                                <div style={{ fontSize: 11, color: '#9ca3af', fontFamily: mono, marginTop: 1 }}>
                                  ID: {leave.employee.employeeId}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Leave Type */}
                        <td style={{ padding: 14 }}>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            padding: '3px 9px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                            background: typeCfg.color, color: '#fff', whiteSpace: 'nowrap',
                          }}>
                            <span>{typeCfg.icon}</span>
                            {typeCfg.label}
                          </span>
                        </td>

                        {/* Duration */}
                        <td style={{ padding: 14 }}>
                          <div style={{ color: '#1a1d29', fontWeight: 600, fontSize: 13, marginBottom: 3 }}>
                            {leave.totalDays} day{leave.totalDays !== 1 ? 's' : ''}
                          </div>
                          <Badge tone={leave.leaveDuration === 'half' ? 'amber' : 'blue'}>
                            {leave.leaveDuration === 'half'
                              ? (leave.halfDayType === 'first_half' ? 'FIRST HALF' : 'SECOND HALF')
                              : 'FULL DAY'}
                          </Badge>
                        </td>

                        {/* Dates & Request Time */}
                        <td style={{ padding: 14 }}>
                          <div style={{ color: '#1a1d29', fontWeight: 600, fontSize: 12.5 }}>
                            {formatDate(leave.startDate)}
                          </div>
                          {leave.startDate !== leave.endDate && (
                            <div style={{ color: '#374151', fontSize: 12, marginTop: 2 }}>
                              to {formatDate(leave.endDate)}
                            </div>
                          )}
                          <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                            Req: {formatDateTimeIST(leave.createdAt || leave.appliedOn)}
                          </div>
                        </td>

                        {/* Attendance & Deadline */}
                        <td style={{ padding: 14 }}>
                          <Badge tone={attendanceTone(leave.currentAttendanceStatus)}>
                            {leave.currentAttendanceStatus || 'LEAVE_PENDING'}
                          </Badge>
                          {(leave.attendanceConflict?.hasConflict ||
                            (leave.status === 'pending' && leave.hasPunchedInOnDate && (leave.leaveDuration === 'full' || leave.halfDayType === 'first_half'))) && (
                            <div style={{ marginTop: 4 }}>
                              <Badge tone="red">Punched In Conflict</Badge>
                            </div>
                          )}
                          {leave.status === 'pending' && leave.approvalDeadline && (
                            <div style={{ fontSize: 11, color: '#6b7280', marginTop: 4 }}>
                              Deadline: {formatDateTimeIST(leave.approvalDeadline)}
                            </div>
                          )}
                        </td>

                        {/* Reason */}
                        <td style={{ padding: 14 }}>
                          <div title={leave.reason || 'No reason provided'} style={{
                            maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap', color: '#374151', fontSize: 12.5, cursor: 'help',
                          }}>
                            {leave.reason || 'No reason provided'}
                          </div>
                        </td>

                        {/* Status */}
                        <td style={{ padding: 14 }}>
                          <Badge tone={statusCfg.tone} dot>{statusCfg.label}</Badge>
                        </td>

                        {/* Actions */}
                        <td style={{ padding: 14 }}>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {canManageLeaves && leave.status === 'pending' && (
                              <>
                                <button
                                  onClick={() => handleApprove(leave)}
                                  style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.green.text, background: COLORS.green.bg, borderColor: COLORS.green.border }}
                                >
                                  <Icon d={Icons.check} size={11} color={COLORS.green.text} /> Approve
                                </button>
                                <button
                                  onClick={() => { setSelectedLeave(leave); setRejectDialogOpen(true); }}
                                  style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.red.text, background: COLORS.red.bg, borderColor: COLORS.red.border }}
                                >
                                  <Icon d={Icons.cancel} size={11} color={COLORS.red.text} /> Reject
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => handleViewDetails(leave)}
                              style={{ ...btnGhost, height: 28, padding: '0 10px', fontSize: 11.5, color: COLORS.blue.text, background: COLORS.blue.bg, borderColor: COLORS.blue.border }}
                            >
                              <Icon d={Icons.eye} size={11} color={COLORS.blue.text} /> View
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </main>

      {/* ── Reject Dialog ─────────────────────────────────────────────────── */}
      {rejectDialogOpen && selectedLeave && (
        <DialogShell onClose={() => { setRejectDialogOpen(false); setRejectionReason(""); }}>
          <DialogHeader title="Reject leave request" onClose={() => { setRejectDialogOpen(false); setRejectionReason(""); }} />
          <div style={{ padding: 24 }}>
            <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 16 }}>
              Please provide a clear reason for rejecting this leave request from <strong>{getEmployeeName(selectedLeave)}</strong>.
            </p>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
              Rejection reason *
            </label>
            <textarea
              rows={4}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter detailed reason for rejection…"
              style={{
                ...inputStyle, height: 'auto', padding: 12, resize: 'vertical',
                fontFamily: font,
                borderColor: !rejectionReason.trim() ? COLORS.red.border : '#e5e7eb',
              }}
            />
            {!rejectionReason.trim() && (
              <div style={{ fontSize: 11.5, color: COLORS.red.text, marginTop: 6 }}>Rejection reason is required</div>
            )}
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => { setRejectDialogOpen(false); setRejectionReason(""); }}>Cancel</button>
            <button
              className="ds-btn-primary"
              style={{ ...btnPrimary, background: COLORS.red.text }}
              onClick={handleReject}
              disabled={!rejectionReason.trim()}
            >
              Reject leave
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Cancel Dialog ─────────────────────────────────────────────────── */}
      {cancelDialogOpen && selectedLeave && (
        <DialogShell onClose={() => { setCancelDialogOpen(false); setCancellationReason(""); }}>
          <DialogHeader title="Cancel leave request" onClose={() => { setCancelDialogOpen(false); setCancellationReason(""); }} />
          <div style={{ padding: 24 }}>
            <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 16 }}>
              Are you sure you want to cancel this leave request?
            </p>
            <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: '#9ca3af', marginBottom: 6 }}>
              Cancellation reason (optional)
            </label>
            <textarea
              rows={3}
              value={cancellationReason}
              onChange={(e) => setCancellationReason(e.target.value)}
              placeholder="Enter reason for cancellation…"
              style={{ ...inputStyle, height: 'auto', padding: 12, resize: 'vertical', fontFamily: font }}
            />
          </div>
          <DialogFooter>
            <button className="ds-btn-ghost" style={btnGhost} onClick={() => { setCancelDialogOpen(false); setCancellationReason(""); }}>Keep leave</button>
            <button
              className="ds-btn-primary"
              style={{ ...btnPrimary, background: COLORS.amber.text }}
              onClick={handleCancel}
            >
              Cancel leave
            </button>
          </DialogFooter>
        </DialogShell>
      )}

      {/* ── Detail Dialog ─────────────────────────────────────────────────── */}
      {detailDialogOpen && selectedLeave && (
        <DialogShell onClose={() => setDetailDialogOpen(false)} maxWidth={800}>
          <DialogHeader title="📋 Leave request details" onClose={() => setDetailDialogOpen(false)} />
          <div style={{ padding: 24, maxHeight: '65vh', overflowY: 'auto' }}>
            <DetailSection title="Employee information">
              <DetailItem label="Name" value={getEmployeeName(selectedLeave)} />
              <DetailItem label="Email" value={selectedLeave.employee?.email} />
              <DetailItem label="Employee ID" value={selectedLeave.employee?.employeeId} />
            </DetailSection>

            <DetailSection title="Leave details">
              <DetailItem label="Type" value={
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  padding: '2px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                  background: getLeaveTypeConfig(selectedLeave.leaveType).color, color: '#fff',
                }}>
                  {getLeaveTypeConfig(selectedLeave.leaveType).icon}
                  {getLeaveTypeConfig(selectedLeave.leaveType).label}
                </span>
              } />
              <DetailItem label="Duration" value={(selectedLeave.leaveDuration || 'full').toUpperCase()} />
              <DetailItem label="Total days" value={selectedLeave.totalDays} />
            </DetailSection>

            <DetailSection title="Dates">
              <DetailItem label="Start date" value={formatDate(selectedLeave.startDate)} />
              <DetailItem label="End date" value={formatDate(selectedLeave.endDate)} />
              <DetailItem label="Applied on" value={formatDate(selectedLeave.appliedOn)} />
            </DetailSection>

            <DetailSection title="Status">
              <DetailItem label="Current status" value={
                <Badge tone={getStatusConfig(selectedLeave.status).tone} dot>
                  {getStatusConfig(selectedLeave.status).label}
                </Badge>
              } />
              {selectedLeave.approvedBy && <DetailItem label="Approved by" value={selectedLeave.approvedBy.fullName} />}
              {selectedLeave.rejectedBy && <DetailItem label="Rejected by" value={selectedLeave.rejectedBy.fullName} />}
            </DetailSection>

            <DetailSection title="Reason" fullWidth>
              <div style={{
                padding: 14, borderRadius: 8, border: '0.5px solid #f3f4f6',
                background: '#f9fafb', fontSize: 13, color: '#374151',
                fontStyle: selectedLeave.reason ? 'normal' : 'italic',
              }}>
                {selectedLeave.reason || 'No reason provided'}
              </div>
            </DetailSection>
          </div>
          <DialogFooter>
            <button className="ds-btn-primary" style={btnPrimary} onClick={() => setDetailDialogOpen(false)}>Close details</button>
          </DialogFooter>
        </DialogShell>
      )}
    </div>
  );
}

// ─── Dialog Shell Components ────────────────────────────────────────────────
const DialogShell = ({ children, onClose, maxWidth = 560 }) => (
  <div
    onClick={onClose}
    style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 20,
    }}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        background: CARD_BG, borderRadius: 12, maxWidth, width: '100%',
        maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
        border: '0.5px solid #f3f4f6', boxShadow: '0 20px 40px rgba(15,23,42,0.16)',
        animation: 'fadeUp 0.2s ease',
      }}
    >
      {children}
    </div>
  </div>
);

const DialogHeader = ({ title, onClose }) => (
  <div style={{ padding: '18px 24px', borderBottom: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1d29' }}>{title}</div>
    <button
      onClick={onClose}
      style={{
        background: '#f3f4f6', border: 'none', color: '#374151', cursor: 'pointer',
        fontSize: 18, width: 32, height: 32, borderRadius: 8,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >×</button>
  </div>
);

const DialogFooter = ({ children }) => (
  <div style={{ padding: '14px 24px', borderTop: '0.5px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
    {children}
  </div>
);

// ─── Detail Section Helpers ─────────────────────────────────────────────────
const DetailSection = ({ title, children, fullWidth }) => (
  <div style={{ marginBottom: 24, gridColumn: fullWidth ? '1 / -1' : 'auto' }}>
    <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#9ca3af', marginBottom: 12 }}>
      {title}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
      {children}
    </div>
  </div>
);

const DetailItem = ({ label, value }) => (
  <div style={{ background: '#f9fafb', padding: 12, borderRadius: 8, border: '0.5px solid #f3f4f6' }}>
    <div style={{ fontSize: 10.5, fontWeight: 600, color: '#9ca3af', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
      {label}
    </div>
    <div style={{ fontSize: 13, color: '#1a1d29', fontWeight: 500 }}>
      {value || 'N/A'}
    </div>
  </div>
);