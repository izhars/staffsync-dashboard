// src/pages/AllDayAttendance.js
import React, { useState, useEffect, useContext, useMemo } from "react";
import { AdminContext } from "../context/AdminContext";
import AttendanceApi from "../api/AttendanceApi";
import { useNavigate } from "react-router-dom";
import { format, parseISO, isToday, isYesterday } from "date-fns";
import LocationCell from "../component/LocationCell";
import {
  GlobalStyles, Card, SectionLabel, Badge, IconChip, InfoRow, StatRow,
  ProgressBar, btnGhost, btnPrimary, inputStyle, selectStyle,
  Skeleton, Spinner, COLORS, PAGE_BG, CARD_BG, PRIMARY, PRIMARY_HOVER,
  font, mono,
} from "../designSystem";

const ALLOWED_ROLES = ["hr_admin", "hr", "admin", "superadmin", "manager"];
const EXPORT_ROLES = ["hr_admin", "hr", "admin", "superadmin", "manager"];

/* ─── Inline SVG Icon Set ──────────────────────────────────────────────── */
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M23 21v-2a4 4 0 00-3-3.87", "M16 3.13a4 4 0 010 7.75"],
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  location: ["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z", "M12 13a3 3 0 100-6 3 3 0 000 6z"],
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  download: ["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"],
  printer: ["M6 9V2h12v7", "M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2", "M6 14h12v8H6z"],
  trash: ["M3 6h18", "M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6", "M10 11v6M14 11v6"],
  arrowLeft: ["M19 12H5", "M12 19l-7-7 7-7"],
  arrowRight: ["M5 12h14", "M12 5l7 7-7 7"],
  briefcase: ["M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z", "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
  eye: ["M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z", "M12 15a3 3 0 100-6 3 3 0 000 6z"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  logout: ["M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4", "M16 17l5-5-5-5", "M21 12H9"],
  login: ["M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4", "M10 17l5-5-5-5", "M15 12H3"],
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  monitor: ["M20 3H4a2 2 0 00-2 2v11a2 2 0 002 2h16a2 2 0 002-2V5a2 2 0 00-2-2z", "M8 21h8", "M12 17v4"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
  smartphone: ["M17 2H7a2 2 0 00-2 2v16a2 2 0 002 2h10a2 2 0 002-2V4a2 2 0 00-2-2z", "M12 18h.01"],
  mail: ["M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z", "M22 6l-10 7L2 6"],
  userCheck: ["M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M8.5 11a4 4 0 100-8 4 4 0 000 8z", "M17 11l2 2 4-4"],
  coffee: ["M18 8h1a4 4 0 010 8h-1", "M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z", "M6 1v3M10 1v3M14 1v3"],
  layers: ["M12 2L2 7l10 5 10-5-10-5z", "M2 17l10 5 10-5", "M2 12l10 5 10-5"],
};

/* ─── Helpers ──────────────────────────────────────────────────────────── */
const fmtTime = (t) => {
  if (!t) return "—";
  try {
    const d = t.includes("T") ? parseISO(t) : new Date(t.replace(" ", "T"));
    return format(d, "HH:mm");
  } catch { return "—"; }
};

const fmtWorkHours = (h) => {
  if (!h || h === 0) return "0h 0m";
  const total = Math.round(h * 60);
  return `${Math.floor(total / 60)}h ${total % 60}m`;
};

const fmtDisplayDate = (d) => {
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "EEEE, MMMM d, yyyy");
};

const initials = (n) =>
  n ? n.split(" ").map((x) => x[0]).join("").toUpperCase().slice(0, 2) : "?";

const deptColor = (d) => {
  const m = {
    IT: "#6366F1", "HUMAN RESOURCES": "#22c55e", ADMINISTRATION: "#f59e0b",
    FINANCE: "#ef4444", MARKETING: "#8b5cf6", SALES: "#06b6d4",
    OPERATIONS: "#84cc16", SUPPORT: "#f97316",
  };
  return m[(d || "").toUpperCase()] || "#64748b";
};

const statusTone = (status) =>
  ({ present: "green", absent: "red", "on-leave": "amber", "half-day": "amber" }[status] || "slate");

const statusLabel = (status) =>
  ({ present: "Present", absent: "Absent", "on-leave": "On Leave", "half-day": "Half Day" }[status] || status);

const roleTone = (role) =>
  ({ hr_admin: "purple", hr: "purple", admin: "red", employee: "blue", manager: "amber" }[role] || "slate");

/* ─── Metric Card ──────────────────────────────────────────────────────── */
const MetricCard = ({ label, value, icon, tone = "blue", sub, progress }) => (
  <Card style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div>
        <div style={{ fontSize: 10.5, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", color: "#9ca3af", marginBottom: 8 }}>
          {label}
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, color: "#1a1d29", fontFamily: mono, lineHeight: 1 }}>
          {value}
        </div>
        {sub && <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 8, fontWeight: 500 }}>{sub}</div>}
      </div>
      <IconChip tone={tone} size={38}>
        <Icon d={icon} size={18} color={COLORS[tone]?.text || PRIMARY} />
      </IconChip>
    </div>
    {progress !== undefined && <ProgressBar value={progress} tone={tone} />}
  </Card>
);

/* ─── Main Component ──────────────────────────────────────────────────── */
const AllDayAttendance = () => {
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};
  const navigate = useNavigate();

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [dateRange, setDateRange] = useState("today");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [stats, setStats] = useState({
    totalEmployees: 0, presentCount: 0, absentCount: 0, lateCount: 0,
    onLeaveCount: 0, weeklyOffCount: 0, comboOffCount: 0,
  });

  /* ─── Regularization state ──────────────────────────────────────────── */
  const [showRegModal, setShowRegModal] = useState(false);
  const [regularizations, setRegularizations] = useState([]);
  const [regLoading, setRegLoading] = useState(false);
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewRemarks, setReviewRemarks] = useState({});
  const [regSuccessMsg, setRegSuccessMsg] = useState("");

  /* ─── Role gating ────────────────────────────────────────────────────── */
  const role = (admin?.role || "").toLowerCase();
  const canAccessPage = ALLOWED_ROLES.includes(role);
  const canExport = EXPORT_ROLES.includes(role);

  const fetchRegularizations = async () => {
    try {
      setRegLoading(true);
      const res = await AttendanceApi.getAllRegularizations({ status: "pending" });
      if (res?.success) {
        setRegularizations(res.regularizations || []);
      }
    } catch (err) {
      console.error("Failed to fetch regularizations:", err);
    } finally {
      setRegLoading(false);
    }
  };

  useEffect(() => {
    if (canAccessPage) {
      fetchRegularizations();
    }
  }, [canAccessPage]);

  const handleReview = async (id, status) => {
    try {
      setReviewingId(id);
      const remarks = reviewRemarks[id] || "";
      const res = await AttendanceApi.reviewRegularization(id, { status, reviewRemarks: remarks });
      if (res?.success) {
        setRegSuccessMsg(`Request ${status} successfully!`);
        setTimeout(() => setRegSuccessMsg(""), 3500);
        await fetchRegularizations();
        await fetchAttendance(selectedDate);
      }
    } catch (err) {
      console.error("Review error:", err);
    } finally {
      setReviewingId(null);
    }
  };

  /* ─── Fetch ──────────────────────────────────────────────────────────── */
  const fetchAttendance = async (date) => {
    setLoading(true);
    try {
      const formattedDate = format(date, "yyyy-MM-dd");
      const result = await AttendanceApi.getAttendanceByDate(formattedDate);
      const responseData = result.data || result;

      if (result.success) {
        const arr = responseData.attendance || [];
        const present = arr.filter((r) => r.status === "present").length;
        const onLeave = arr.filter((r) => r.status === "on-leave").length;
        const late = arr.filter((r) => r.isLate).length;
        const total = responseData.totalEmployees || arr.length;

        // Prefer backend-supplied absentCount; fall back to math
        const absent =
          responseData.absentCount != null
            ? responseData.absentCount
            : Math.max(0, total - present - onLeave);

        setAttendanceData(arr);
        setStats({
          totalEmployees: total,
          presentCount: present,
          absentCount: absent,
          lateCount: late,
          onLeaveCount: onLeave,
          weeklyOffCount: responseData.weeklyOffCount || 0,
          comboOffCount: responseData.comboOffCount || 0,
        });
      } else {
        setAttendanceData([]);
        setStats({
          totalEmployees: 0, presentCount: 0, absentCount: 0, lateCount: 0,
          onLeaveCount: 0, weeklyOffCount: 0, comboOffCount: 0,
        });
      }
    } catch (err) {
      console.error("Error fetching attendance data:", err);
      setAttendanceData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAttendance(selectedDate);
    setTimeout(() => setRefreshing(false), 800);
  };

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (mounted && canAccessPage) fetchAttendance(selectedDate);
  }, [selectedDate, mounted, canAccessPage]);

  /* ─── Date range shortcuts ───────────────────────────────────────────── */
  useEffect(() => {
    const today = new Date();
    if (dateRange === "today") setSelectedDate(today);
    else if (dateRange === "yesterday") {
      const d = new Date(today); d.setDate(d.getDate() - 1); setSelectedDate(d);
    }
    // NOTE: "tomorrow" removed
  }, [dateRange]);

  /* ─── Export (HR Admin only) ─────────────────────────────────────────── */
  const handleExport = async () => {
    if (!canExport) {
      alert("Only HR Admin can export attendance.");
      return;
    }
    try {
      setExportLoading(true);
      await AttendanceApi.exportMonthlyAttendance({
        month: selectedDate.getMonth() + 1,
        year: selectedDate.getFullYear(),
        format: "xlsx",
      });
    } catch (error) {
      alert("Export failed: " + error.message);
    } finally {
      setExportLoading(false);
    }
  };

  /* ─── Filters ────────────────────────────────────────────────────────── */
  const filteredData = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return attendanceData.filter((r) => {
      const matchSearch =
        r.employee?.name?.toLowerCase().includes(q) ||
        r.employee?.fullName?.toLowerCase().includes(q) ||
        r.employee?.employeeId?.toLowerCase().includes(q) ||
        r.employee?.department?.toLowerCase().includes(q) ||
        r.employee?.email?.toLowerCase().includes(q) ||
        r.employee?.role?.toLowerCase().includes(q);
      const matchStatus = statusFilter === "all" || r.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [attendanceData, searchTerm, statusFilter]);

  const clearFilters = () => { setSearchTerm(""); setStatusFilter("all"); };

  /* ─── Early returns ──────────────────────────────────────────────────── */
  if (!mounted || adminLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <Spinner size={32} />
      </div>
    );
  }

  /* ─── Page-level guard: HR Admin only ────────────────────────────────── */
  if (!admin?.role || !canAccessPage) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <div style={{ textAlign: "center" }}>
          <IconChip tone="red" size={52}><Icon d={Icons.warning} size={26} color={COLORS.red.text} /></IconChip>
          <div style={{ marginTop: 16, fontSize: 17, fontWeight: 700, color: "#1a1d29" }}>
            {!admin?.role ? "Access Denied" : "Restricted Access"}
          </div>
          <div style={{ marginTop: 6, fontSize: 13, color: "#9ca3af" }}>
            {!admin?.role
              ? "You are not authorized to access this page."
              : "Only HR Admin can view this page."}
          </div>
        </div>
      </div>
    );
  }

  /* ─── Derived values ─────────────────────────────────────────────────── */
  const attendancePct =
    stats.totalEmployees > 0
      ? Math.min(100, (stats.presentCount / stats.totalEmployees) * 100)
      : 0;

  const dateBadgeTone = isToday(selectedDate) ? "green" : isYesterday(selectedDate) ? "amber" : "slate";

  const statusOptions = [
    { value: "all", label: "All Statuses" },
    { value: "present", label: "Present" },
    { value: "absent", label: "Absent" },
    { value: "on-leave", label: "On Leave" },
    { value: "half-day", label: "Half Day" },
  ];

  // NOTE: "Tomorrow" removed from shortcuts
  const dateShortcuts = [
    { value: "yesterday", label: "Yesterday", icon: Icons.arrowLeft },
    { value: "today", label: "Today", icon: Icons.calendar },
  ];

  /* ─── Render ─────────────────────────────────────────────────────────── */
  return (
    <div className="ds-root" style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font }}>
      <GlobalStyles />

      {/* ── Sticky wrapper — full-width, PAGE_BG so scrolled content is hidden ── */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          background: PAGE_BG,
          padding: "12px 12px 0",
        }}
      >
        {/* Inner rounded card */}
        <div
          style={{
            background: CARD_BG,
            border: "0.5px solid #f3f4f6",
            borderRadius: 14,
            boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)",
          }}
        >
          <div style={{ padding: "12px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <IconChip tone="blue" size={28}>
                <Icon d={Icons.calendar} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1d29" }}>Daily attendance</div>
                <div style={{ fontSize: 12, color: "#9ca3af" }}>{fmtDisplayDate(selectedDate)}</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                className="ds-btn-ghost"
                style={{
                  ...btnGhost,
                  height: 32,
                  padding: "0 12px",
                  fontSize: 12,
                  position: "relative",
                  borderColor: regularizations.length > 0 ? COLORS.amber.border : undefined,
                  background: regularizations.length > 0 ? COLORS.amber.bg : undefined,
                }}
                onClick={() => {
                  setShowRegModal(true);
                  fetchRegularizations();
                }}
                title="Review pending regularization requests"
              >
                <Icon d={Icons.clock} size={13} color={COLORS.amber.text} />
                Regularization
                {regularizations.length > 0 && (
                  <span
                    style={{
                      background: COLORS.amber.text,
                      color: "#fff",
                      borderRadius: 10,
                      padding: "1px 6px",
                      fontSize: 10,
                      fontWeight: 700,
                      marginLeft: 4,
                    }}
                  >
                    {regularizations.length}
                  </span>
                )}
              </button>
              <Badge tone={dateBadgeTone} dot>{format(selectedDate, "MMM d, yyyy")}</Badge>
              <button
                className="ds-btn-ghost"
                style={{ ...btnGhost, height: 32, padding: "0 12px", fontSize: 12 }}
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

      <main style={{ padding: "20px 12px 48px" }}>

        {/* ── Date Shortcuts + Quick Actions ───────────────────────────── */}
        <Card style={{ padding: "14px 18px", marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
            <div style={{ display: "flex", gap: 4, background: "#f9fafb", padding: 4, borderRadius: 10, border: "0.5px solid #f3f4f6" }}>
              {dateShortcuts.map((opt) => {
                const active = dateRange === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => setDateRange(opt.value)}
                    style={{
                      ...btnGhost,
                      height: 30, padding: "0 12px",
                      background: active ? PRIMARY : "transparent",
                      color: active ? "#fff" : "#6b7280",
                      border: active ? `0.5px solid ${PRIMARY}` : "0.5px solid transparent",
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    <Icon d={opt.icon} size={13} color={active ? "#fff" : "#6b7280"} />
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="ds-btn-ghost" style={{ ...btnGhost, height: 32, padding: "0 12px", fontSize: 12 }} onClick={() => window.print()}>
                <Icon d={Icons.printer} size={13} /> Print
              </button>

              {canExport && (
                <button
                  className="ds-btn-primary"
                  style={{ ...btnPrimary, height: 32, padding: "0 14px", fontSize: 12, opacity: exportLoading ? 0.55 : 1 }}
                  onClick={handleExport}
                  disabled={exportLoading}
                >
                  {exportLoading ? <Spinner size={12} color="#fff" accent="#fff" /> : <Icon d={Icons.download} size={12} />}
                  {exportLoading
                    ? "Exporting…"
                    : `Export ${format(selectedDate, "MMM yyyy")}`}
                </button>
              )}
            </div>
          </div>
        </Card>

        {/* ── Metrics ────────────────────────────────────────────────── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 20 }}>
          <MetricCard label="Total Employees" value={stats.totalEmployees} icon={Icons.users} tone="blue"
            sub="Registered employees" progress={100} />
          <MetricCard label="Present" value={stats.presentCount} icon={Icons.check} tone="green"
            sub={`${attendancePct.toFixed(0)}% attendance`} progress={attendancePct} />
          <MetricCard label="On Leave" value={stats.onLeaveCount} icon={Icons.calendar} tone="amber"
            sub="Approved leave" />
          <MetricCard label="Absent" value={stats.absentCount} icon={Icons.cancel} tone="red"
            sub="Without leave" />
          <MetricCard label="Late Arrivals" value={stats.lateCount} icon={Icons.clock} tone="amber"
            sub="Arrived after cutoff" />
          <MetricCard label="Weekly Off" value={stats.weeklyOffCount} icon={Icons.coffee} tone="slate"
            sub="Scheduled weekly off" />
          <MetricCard label="Combo Off" value={stats.comboOffCount} icon={Icons.layers} tone="purple"
            sub="Combo off day" />
        </div>

        {/* ── Controls ───────────────────────────────────────────────── */}
        <Card style={{ padding: 20, marginBottom: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16, alignItems: "end" }}>

            {/* Date picker — local-time parse */}
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                Select Date
              </label>
              <input
                type="date"
                className="ds-input"
                value={format(selectedDate, "yyyy-MM-dd")}
                onChange={(e) => {
                  const [y, m, d] = e.target.value.split("-").map(Number);
                  if (y && m && d) {
                    setSelectedDate(new Date(y, m - 1, d));
                    setDateRange("custom");
                  }
                }}
                style={inputStyle}
              />
            </div>

            {/* Search */}
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                Search Employees
              </label>
              <div style={{ position: "relative" }}>
                <Icon d={Icons.search} size={14} color="#9ca3af"
                  style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
                <input
                  type="text"
                  className="ds-input"
                  placeholder="Name, ID, email, role, or department…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ ...inputStyle, paddingLeft: 34 }}
                />
              </div>
            </div>

            {/* Status filter */}
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 }}>
                Filter by Status
              </label>
              <select
                className="ds-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={selectStyle}
              >
                {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {(searchTerm || statusFilter !== "all") && (
            <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
              <button className="ds-btn-ghost" style={btnGhost} onClick={clearFilters}>
                <Icon d={Icons.trash} size={13} /> Clear Filters
              </button>
            </div>
          )}
        </Card>

        {/* ── Filter Summary ─────────────────────────────────────────── */}
        {(searchTerm || statusFilter !== "all") && (
          <div style={{
            background: "#f9fafb", padding: "10px 16px", borderRadius: 10,
            marginBottom: 16, fontSize: 12.5, color: "#6b7280",
            border: "0.5px solid #f3f4f6", display: "flex", alignItems: "center", gap: 8,
          }}>
            <Icon d={Icons.eye} size={13} color="#9ca3af" />
            Showing <strong style={{ color: "#1a1d29", margin: "0 4px", fontFamily: mono }}>{filteredData.length}</strong>
            of <strong style={{ color: "#1a1d29", margin: "0 4px", fontFamily: mono }}>{attendanceData.length}</strong> records
            {searchTerm && <> matching <em style={{ color: "#1a1d29" }}>"{searchTerm}"</em></>}
            {statusFilter !== "all" && <> with status <em style={{ color: "#1a1d29" }}>{statusLabel(statusFilter)}</em></>}
          </div>
        )}

        {/* ── Table ──────────────────────────────────────────────────── */}
        {loading ? (
          <Card style={{ padding: 60, textAlign: "center" }}>
            <Spinner size={30} />
            <div style={{ marginTop: 14, fontSize: 14, fontWeight: 600, color: "#374151" }}>
              Loading Attendance Data
            </div>
            <div style={{ marginTop: 4, fontSize: 12.5, color: "#9ca3af" }}>
              Fetching records for {fmtDisplayDate(selectedDate)}…
            </div>
          </Card>
        ) : (
          <Card style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1500 }}>
                <thead>
                  <tr style={{ background: "#fafafa" }}>
                    {[
                      { label: "Employee", w: 240 },
                      { label: "Role", w: 100 },
                      { label: "Status", w: 110 },
                      { label: "Check In", w: 100 },
                      { label: "Check Out", w: 100 },
                      { label: "Work Hours", w: 100 },
                      { label: "Late By", w: 110 },
                      { label: "Short By", w: 110 },
                      { label: "Verify", w: 130 },
                      { label: "Device", w: 150 },
                      { label: "Location", w: 200 },
                      { label: "Flags", w: 160 },
                    ].map((h) => (
                      <th key={h.label} style={{
                        textAlign: "left", padding: "12px 16px",
                        fontSize: 10.5, fontWeight: 600, textTransform: "uppercase",
                        letterSpacing: "0.06em", color: "#9ca3af",
                        borderBottom: "0.5px solid #f3f4f6",
                        whiteSpace: "nowrap", width: h.w,
                      }}>{h.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredData.length > 0 ? (
                    filteredData.map((record, idx) => {
                      const tone = statusTone(record.status);
                      const dc = deptColor(record.employee?.department);
                      const empId = record.employee?.id || record.employee?._id;

                      const deviceLabel = (() => {
                        const d = record.checkIn?.deviceInfo;
                        if (!d) return "—";
                        try {
                          const p = JSON.parse(d);
                          const browser = (p.userAgent || "").split(" ")[0] || "";
                          const isMobile = p.isMobile ? "Mobile" : "Desktop";
                          return `${isMobile} · ${browser}`;
                        } catch { return d; }
                      })();

                      return (
                        <tr
                          key={empId || idx}
                          style={{ borderBottom: "0.5px solid #f3f4f6", transition: "background 0.12s" }}
                          onMouseEnter={(e) => (e.currentTarget.style.background = "#fafafa")}
                          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                        >
                          {/* Employee */}
                          <td style={{ padding: "14px 16px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                              <div style={{
                                width: 38, height: 38, borderRadius: 10, background: dc,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                color: "#fff", fontSize: 12, fontWeight: 700, flexShrink: 0,
                              }}>
                                {initials(record.employee?.fullName || record.employee?.name)}
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div
                                  onClick={() => empId && navigate(`/admin/employee-attendance/${empId}`)}
                                  style={{
                                    fontSize: 13, fontWeight: 600, color: "#1a1d29",
                                    cursor: empId ? "pointer" : "default",
                                    marginBottom: 2, transition: "color 0.12s",
                                  }}
                                  onMouseEnter={(e) => { if (empId) e.target.style.color = PRIMARY; }}
                                  onMouseLeave={(e) => { e.target.style.color = "#1a1d29"; }}
                                >
                                  {record.employee?.fullName || record.employee?.name || "—"}
                                </div>
                                <div style={{ fontSize: 11, color: "#9ca3af", fontFamily: mono }}>
                                  {record.employee?.employeeId || "—"}
                                </div>
                                {record.employee?.email && (
                                  <div style={{ fontSize: 10.5, color: "#9ca3af", display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                                    <Icon d={Icons.mail} size={10} color="#9ca3af" />
                                    {record.employee.email}
                                  </div>
                                )}
                                {record.employee?.department && (
                                  <div style={{ fontSize: 10.5, color: "#9ca3af", display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                                    <Icon d={Icons.briefcase} size={10} color="#9ca3af" />
                                    {record.employee.department}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Role */}
                          <td style={{ padding: "14px 16px" }}>
                            {record.employee?.role ? (
                              <Badge tone={roleTone(record.employee.role)}>
                                <Icon d={Icons.shield} size={10} />
                                {record.employee.role}
                              </Badge>
                            ) : "—"}
                          </td>

                          {/* Status */}
                          <td style={{ padding: "14px 16px" }}>
                            <Badge tone={tone} dot>
                              {statusLabel(record.status)}
                            </Badge>
                          </td>

                          {/* Check In */}
                          <td style={{ padding: "14px 16px" }}>
                            <div
                              title={`Full: ${record.checkIn?.time || "—"}`}
                              style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#1a1d29", fontFamily: mono }}
                            >
                              <Icon d={Icons.login} size={12} color={COLORS.green.text} />
                              {fmtTime(record.checkIn?.time)}
                            </div>
                          </td>

                          {/* Check Out */}
                          <td style={{ padding: "14px 16px" }}>
                            <div
                              title={`Full: ${record.checkOut?.time || "—"}`}
                              style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#1a1d29", fontFamily: mono }}
                            >
                              <Icon d={Icons.logout} size={12} color={record.checkOut?.time ? COLORS.red.text : "#d1d5db"} />
                              {fmtTime(record.checkOut?.time)}
                            </div>
                          </td>

                          {/* Work Hours */}
                          <td style={{ padding: "14px 16px" }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: "#1a1d29", fontFamily: mono }}>
                              {fmtWorkHours(record.workHours)}
                            </span>
                          </td>

                          {/* Late By */}
                          <td style={{ padding: "14px 16px" }}>
                            {record.isLate ? (
                              <Badge tone="amber">
                                <Icon d={Icons.warning} size={10} color={COLORS.amber.text} />
                                {record.lateBy ? `${record.lateBy}m late` : "Late"}
                              </Badge>
                            ) : (
                              <Badge tone="green">
                                <Icon d={Icons.check} size={10} color={COLORS.green.text} />
                                On time
                              </Badge>
                            )}
                          </td>

                          {/* Short By */}
                          <td style={{ padding: "14px 16px" }}>
                            {record.isShortAttendance ? (
                              <Badge tone="red">
                                <Icon d={Icons.warning} size={10} color={COLORS.red.text} />
                                {record.shortByMinutes ? `${record.shortByMinutes}m short` : "Short"}
                              </Badge>
                            ) : (
                              <Badge tone="green">
                                <Icon d={Icons.check} size={10} color={COLORS.green.text} />
                                Full day
                              </Badge>
                            )}
                          </td>

                          {/* Verification Method */}
                          <td style={{ padding: "14px 16px" }}>
                            <span style={{
                              display: "inline-flex", alignItems: "center", gap: 6,
                              background: "#f9fafb", padding: "5px 8px", borderRadius: 6,
                              fontSize: 11, fontWeight: 500, color: "#6b7280",
                              fontFamily: mono,
                            }}>
                              <Icon
                                d={record.checkIn?.verificationMethod === "GPS" ? Icons.location : Icons.shield}
                                size={10}
                                color="#9ca3af"
                              />
                              {record.checkIn?.verificationMethod === "REGULARIZED"
                                ? "Regularized"
                                : record.checkIn?.verificationMethod || "—"}
                            </span>
                          </td>

                          {/* Device */}
                          <td style={{ padding: "14px 16px" }}>
                            <span style={{
                              display: "inline-flex", alignItems: "center", gap: 6,
                              background: "#f9fafb", padding: "5px 8px", borderRadius: 6,
                              fontSize: 11, fontWeight: 500, color: "#6b7280",
                              maxWidth: 140, overflow: "hidden",
                              textOverflow: "ellipsis", whiteSpace: "nowrap",
                              fontFamily: mono,
                            }}>
                              <Icon
                                d={record.checkIn?.punchedFrom === "mobile" ? Icons.smartphone : Icons.monitor}
                                size={10}
                                color="#9ca3af"
                              />
                              {deviceLabel}
                            </span>
                          </td>

                          {/* Location */}
                          <td style={{ padding: "14px 16px" }}>
                            <LocationCell
                              address={record.checkIn?.location?.address || "No location"}
                              matchedLocationName={record.checkIn?.location?.matchedLocationName}
                              distanceFromOffice={record.checkIn?.location?.distanceFromOffice}
                            />
                          </td>

                          {/* Flags */}
                          <td style={{ padding: "14px 16px" }}>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              {record.missedCheckout && (
                                <Badge tone="red">
                                  <Icon d={Icons.warning} size={10} color={COLORS.red.text} />
                                  Missed Out
                                </Badge>
                              )}
                              {record.checkIn?.isGpsBypassed && (
                                <Badge tone="amber">
                                  <Icon d={Icons.warning} size={10} color={COLORS.amber.text} />
                                  GPS Bypassed
                                </Badge>
                              )}
                              {(record.checkIn?.isFallbackPunch || record.checkOut?.isFallbackPunch) && (
                                <Badge
                                  tone="amber"
                                  title={record.checkIn?.fallbackReason || record.checkOut?.fallbackReason || "Location-only face fallback"}
                                >
                                  <Icon d={Icons.location} size={10} color={COLORS.amber.text} />
                                  Face Fallback
                                </Badge>
                              )}
                              {record.regularization?.isRegularized && (
                                <Badge
                                  tone="blue"
                                  title={record.regularization.reason || "HR-approved regularization"}
                                >
                                  <Icon d={Icons.check} size={10} color={COLORS.blue.text} />
                                  Regularized
                                </Badge>
                              )}
                              {!record.missedCheckout && !record.checkIn?.isGpsBypassed && !record.checkIn?.isFallbackPunch && !record.checkOut?.isFallbackPunch && !record.regularization?.isRegularized && (
                                <span style={{ fontSize: 11.5, color: "#9ca3af" }}>—</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={12} style={{ padding: "60px 20px", textAlign: "center" }}>
                        <IconChip tone="slate" size={48}>
                          <Icon d={Icons.search} size={22} color="#9ca3af" />
                        </IconChip>
                        <div style={{ marginTop: 14, fontSize: 15, fontWeight: 600, color: "#374151" }}>
                          No Records Found
                        </div>
                        <div style={{ marginTop: 4, fontSize: 12.5, color: "#9ca3af", maxWidth: 400, margin: "4px auto 0" }}>
                          {attendanceData.length === 0
                            ? `No attendance records found for ${fmtDisplayDate(selectedDate).toLowerCase()}.`
                            : "No records match your current filters."}
                        </div>
                        {(searchTerm || statusFilter !== "all") && (
                          <button
                            className="ds-btn-primary"
                            style={{ ...btnPrimary, marginTop: 16 }}
                            onClick={clearFilters}
                          >
                            <Icon d={Icons.refresh} size={13} color="#fff" />
                            Clear Filters
                          </button>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* ── Regularization Review Modal ──────────────────────────────── */}
        {showRegModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15, 23, 42, 0.45)",
              backdropFilter: "blur(4px)",
              zIndex: 999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <div
              style={{
                background: CARD_BG,
                borderRadius: 16,
                boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)",
                width: "100%",
                maxWidth: 750,
                maxHeight: "85vh",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                border: "0.5px solid #f3f4f6",
              }}
            >
              {/* Modal Header */}
              <div
                style={{
                  padding: "16px 22px",
                  borderBottom: "0.5px solid #f3f4f6",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <IconChip tone="amber" size={32}>
                    <Icon d={Icons.clock} size={15} color={COLORS.amber.text} />
                  </IconChip>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "#1a1d29" }}>
                      Attendance Regularization Requests
                    </div>
                    <div style={{ fontSize: 11.5, color: "#9ca3af" }}>
                      Review and approve employee missed punches or check-in adjustments
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setShowRegModal(false)}
                  style={{
                    background: "none",
                    border: "none",
                    fontSize: 20,
                    cursor: "pointer",
                    color: "#9ca3af",
                  }}
                >
                  ×
                </button>
              </div>

              {/* Success Banner */}
              {regSuccessMsg && (
                <div
                  style={{
                    background: COLORS.green.bg,
                    borderBottom: `0.5px solid ${COLORS.green.border}`,
                    color: COLORS.green.text,
                    padding: "10px 22px",
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  {regSuccessMsg}
                </div>
              )}

              {/* Modal Body */}
              <div style={{ padding: 22, overflowY: "auto", flex: 1 }}>
                {regLoading ? (
                  <div style={{ minHeight: 180, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 10, color: "#9ca3af", fontSize: 13 }}>
                    <Spinner size={24} />
                    Loading regularization requests…
                  </div>
                ) : regularizations.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "40px 20px" }}>
                    <IconChip tone="slate" size={44}>
                      <Icon d={Icons.check} size={20} color={COLORS.green.text} />
                    </IconChip>
                    <div style={{ marginTop: 12, fontSize: 15, fontWeight: 600, color: "#1a1d29" }}>
                      No Pending Regularizations
                    </div>
                    <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>
                      All attendance regularization requests have been reviewed.
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {regularizations.map((reg) => {
                      const emp = reg.employee || {};
                      const isReviewing = reviewingId === reg._id;
                      const formattedDate = reg.date
                        ? format(new Date(reg.date), "EEE, dd MMM yyyy")
                        : "—";
                      const inTimeStr = reg.requestedCheckIn
                        ? format(new Date(reg.requestedCheckIn), "hh:mm a")
                        : "—";
                      const outTimeStr = reg.requestedCheckOut
                        ? format(new Date(reg.requestedCheckOut), "hh:mm a")
                        : "—";

                      return (
                        <div
                          key={reg._id}
                          style={{
                            border: "0.5px solid #e5e7eb",
                            borderRadius: 12,
                            padding: 16,
                            background: "#fafbfc",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span style={{ fontWeight: 700, fontSize: 13.5, color: "#1a1d29" }}>
                                  {emp.firstName} {emp.lastName}
                                </span>
                                <Badge tone="slate">{emp.employeeId || "No ID"}</Badge>
                                {emp.department && <Badge tone="blue">{emp.department.name || emp.department}</Badge>}
                              </div>
                              <div style={{ fontSize: 12, color: "#4b5563", marginTop: 4 }}>
                                Target Date: <strong style={{ color: "#1a1d29" }}>{formattedDate}</strong>
                              </div>
                            </div>
                            <Badge tone="amber">Pending Review</Badge>
                          </div>

                          <div style={{ display: "flex", gap: 16, marginTop: 10, background: CARD_BG, padding: "8px 12px", borderRadius: 8, border: "0.5px solid #f3f4f6" }}>
                            <div style={{ fontSize: 12 }}>
                              <span style={{ color: "#9ca3af" }}>Req. Check-in: </span>
                              <strong style={{ color: COLORS.green.text, fontFamily: mono }}>{inTimeStr}</strong>
                            </div>
                            <div style={{ fontSize: 12 }}>
                              <span style={{ color: "#9ca3af" }}>Req. Check-out: </span>
                              <strong style={{ color: COLORS.red.text, fontFamily: mono }}>{outTimeStr}</strong>
                            </div>
                          </div>

                          <div style={{ marginTop: 8, fontSize: 12, color: "#374151" }}>
                            <span style={{ color: "#9ca3af", fontWeight: 600 }}>Reason: </span>
                            {reg.reason}
                          </div>

                          <div style={{ marginTop: 12, display: "flex", gap: 10, alignItems: "center" }}>
                            <input
                              type="text"
                              placeholder="Review remarks (optional)…"
                              value={reviewRemarks[reg._id] || ""}
                              onChange={(e) =>
                                setReviewRemarks({ ...reviewRemarks, [reg._id]: e.target.value })
                              }
                              style={{ ...inputStyle, height: 32, fontSize: 12, flex: 1 }}
                            />
                            <button
                              style={{
                                ...btnGhost,
                                height: 32,
                                padding: "0 14px",
                                background: COLORS.green.bg,
                                color: COLORS.green.text,
                                borderColor: COLORS.green.border,
                                fontSize: 12,
                                fontWeight: 700,
                              }}
                              disabled={isReviewing}
                              onClick={() => handleReview(reg._id, "approved")}
                            >
                              {isReviewing ? "Saving…" : "Approve"}
                            </button>
                            <button
                              style={{
                                ...btnGhost,
                                height: 32,
                                padding: "0 14px",
                                background: COLORS.red.bg,
                                color: COLORS.red.text,
                                borderColor: COLORS.red.border,
                                fontSize: 12,
                                fontWeight: 700,
                              }}
                              disabled={isReviewing}
                              onClick={() => handleReview(reg._id, "rejected")}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div
                style={{
                  padding: "12px 22px",
                  borderTop: "0.5px solid #f3f4f6",
                  background: "#fafbfc",
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <button
                  className="ds-btn-ghost"
                  style={{ ...btnGhost, height: 32, padding: "0 14px" }}
                  onClick={() => setShowRegModal(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AllDayAttendance;