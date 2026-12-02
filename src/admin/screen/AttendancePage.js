import React, { useContext, useEffect, useState, useRef } from "react";
import AttendanceApi from "../api/AttendanceApi";
import { AdminContext } from "../context/AdminContext";
import { useTheme } from '../context/ThemeContext';
import {
  GlobalStyles, Card, SectionLabel, Badge, IconChip, InfoRow, StatRow,
  ProgressBar, btnGhost, btnPrimary, inputStyle, selectStyle,
  Skeleton, Spinner, COLORS, PAGE_BG, CARD_BG, PRIMARY, font, mono,
} from "../designSystem";

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  check: "M20 6L9 17l-5-5",
  cancel: "M18 6L6 18M6 6l12 12",
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  location: ["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z", "M12 13a3 3 0 100-6 3 3 0 000 6z"],
  mail: ["M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z", "M22 6l-10 7L2 6"],
  badge: ["M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"],
  briefcase: ["M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z", "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
  login: ["M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4", "M10 17l5-5-5-5", "M15 12H3"],
  logout: ["M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4", "M16 17l5-5-5-5", "M21 12H9"],
  timer: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  trending: "M23 6l-9.5 9.5-5-5L1 18",
  warning: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  map: ["M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z", "M8 2v16", "M16 6v16"],
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M23 21v-2a4 4 0 00-3-3.87", "M16 3.13a4 4 0 010 7.75"],
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  userX: ["M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M8.5 11a4 4 0 100-8 4 4 0 000 8z", "M18 8l5 5M23 8l-5 5"],
  palm: ["M12 22V12", "M12 12c-2-2-5-2-7-1 1-3 4-4 7-3 3-1 6 0 7 3-2-1-5-1-7 1z"],
  sun: ["M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42", "M12 7a5 5 0 100 10 5 5 0 000-10z"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
  smartphone: ["M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2z", "M12 18h.01"],
  monitor: ["M4 3h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1z", "M8 21h8M12 17v4"],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmtTime = (t) => {
  if (!t) return "—";
  try { return new Date(t).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }); }
  catch { return "—"; }
};
const fmtDate = (t) => {
  if (!t) return "—";
  try { return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  catch { return "—"; }
};
const fmtDateTime = (t) => ({ date: fmtDate(t), time: fmtTime(t) });

// NEW: convert fractional hours → "Xh Ym"
const fmtHours = (h) => {
  if (h == null || isNaN(h)) return "0m";
  const totalMin = Math.round(h * 60);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hrs && mins) return `${hrs}h ${mins}m`;
  if (hrs) return `${hrs}h`;
  return `${mins}m`;
};

// NEW: convert minutes → "Xh Ym"
const fmtMinutes = (m) => {
  if (m == null || isNaN(m)) return "0m";
  const hrs = Math.floor(m / 60);
  const mins = m % 60;
  if (hrs && mins) return `${hrs}h ${mins}m`;
  if (hrs) return `${hrs}h`;
  return `${mins}m`;
};

const initials = (n) => n ? n.split(" ").map(x => x[0]).join("").toUpperCase().slice(0, 2) : "?";
const deptColor = (d) => {
  const m = {
    IT: "#6366F1", "INFORMATION TECHNOLOGY": "#6366F1", "HUMAN RESOURCES": "#22c55e",
    ADMINISTRATION: "#f59e0b", FINANCE: "#ef4444", MARKETING: "#8b5cf6", SALES: "#06b6d4",
    OPERATIONS: "#84cc16", SUPPORT: "#f97316"
  };
  return m[(d || "").toUpperCase()] || "#64748b";
};
const gmapsUrl = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;

// NEW: verification method label + icon
const verificationLabel = (v) => ({
  GPS: "GPS",
  OFFICE_NETWORK: "Office Network",
  BIOMETRIC: "Biometric",
  FACE_GPS: "Face + GPS",
  FACE_ONLY: "Face",
  REGULARIZED: "Regularized",
  MANUAL: "Manual",
}[v] || v || "—");

// NEW: parse HR Admin's deviceInfo (JSON string) or return plain string
const parseDevice = (di) => {
  if (!di) return null;
  if (typeof di === "object") return di;
  try { return JSON.parse(di); } catch { return { raw: di }; }
};

// ─── Sub-components ───────────────────────────────────────────────────────────
const StatusBadge = ({ status, isLate }) => {
  if (status === "present") {
    return <Badge tone={isLate ? "amber" : "green"} dot>{isLate ? "Late" : "Present"}</Badge>;
  }
  return <Badge tone="red" dot>Absent</Badge>;
};

const MetricCard = ({ label, value, icon, tone = "blue", sub, progress }) => (
  <Card style={{ padding: "16px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "#9ca3af", marginBottom: 6 }}>
          {label}
        </div>
        <div style={{ fontSize: 24, fontWeight: 700, color: "#1a1d29", fontFamily: mono, lineHeight: 1 }}>
          {value}
        </div>
        {sub && <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 6, fontWeight: 500 }}>{sub}</div>}
      </div>
      <IconChip tone={tone} size={36}>
        <Icon d={icon} size={18} color={COLORS[tone]?.text || PRIMARY} />
      </IconChip>
    </div>
    {progress !== undefined && <ProgressBar value={progress} tone={tone} />}
  </Card>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const AttendancePage = () => {
  const [mounted, setMounted] = useState(false);
  const { admin, loading: adminLoading } = useContext(AdminContext) || {};

  const [attendance, setAttendance] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [summary, setSummary] = useState({});
  const [stats, setStats] = useState({
    total: 0, present: 0, absent: 0, late: 0, onTime: 0,
    avgWorkHours: 0, totalWorkHours: 0,
    onLeave: 0, weeklyOff: 0, comboOff: 0, shortAttendance: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterTab, setFilterTab] = useState("all");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [dialogReady, setDialogReady] = useState(false);
  // NEW: which location to show in dialog
  const [locationMode, setLocationMode] = useState("checkIn"); // "checkIn" | "checkOut"

  const tableRef = useRef(null);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => { if (admin && mounted) fetchAttendance(); }, [admin, mounted]);
  useEffect(() => { applyFilters(); }, [attendance, searchTerm, filterTab]);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const res = await AttendanceApi.getTodayAttendance();
      if (res.success) {
        const data = res.data;
        const list = data.attendance || [];
        const present = data.presentCount || 0;
        const total = data.totalEmployees || 0;
        const late = list.filter(a => a.isLate).length;
        const onTime = list.filter(a => a.status === "present" && !a.isLate).length;
        const shortAttendance = list.filter(a => a.isShortAttendance).length;
        const totalHrs = list.reduce((s, a) => s + (a.workHours || 0), 0);
        const avgHrs = present > 0 ? totalHrs / present : 0;
        // NEW: use API's own counts if present
        const onLeave = data.onLeaveCount || 0;
        const weeklyOff = data.weeklyOffCount || 0;
        const comboOff = data.comboOffCount || 0;
        const absent = data.absentCount != null ? data.absentCount : (total - present);

        setAttendance(list);
        setSummary({
          date: data.date || new Date().toISOString().split("T")[0],
          total, present, absent, late, onTime,
          onLeave, weeklyOff, comboOff, shortAttendance,
          avgWorkHours: avgHrs.toFixed(1), totalWorkHours: totalHrs.toFixed(1),
        });
        setStats({
          total, present, absent, late, onTime,
          onLeave, weeklyOff, comboOff, shortAttendance,
          avgWorkHours: +avgHrs.toFixed(1), totalWorkHours: +totalHrs.toFixed(1),
        });
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAttendance();
    setTimeout(() => setRefreshing(false), 800);
  };

  const applyFilters = () => {
    let f = attendance;
    if (filterTab === "present") f = f.filter(a => a.status === "present");
    else if (filterTab === "absent") f = f.filter(a => a.status === "absent");
    else if (filterTab === "late") f = f.filter(a => a.isLate);
    else if (filterTab === "ontime") f = f.filter(a => a.status === "present" && !a.isLate);
    // NEW tabs
    else if (filterTab === "onleave") f = f.filter(a => a.status === "onLeave" || a.status === "on_leave");
    else if (filterTab === "weeklyoff") f = f.filter(a => a.status === "weeklyOff" || a.status === "weekly_off");
    else if (filterTab === "combooff") f = f.filter(a => a.status === "comboOff" || a.status === "combo_off");
    else if (filterTab === "short") f = f.filter(a => a.isShortAttendance);

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      f = f.filter(a =>
        a.employee?.name?.toLowerCase().includes(q) ||
        a.employee?.email?.toLowerCase().includes(q) ||
        a.employee?.department?.toLowerCase().includes(q) ||
        a.employee?.employeeId?.toLowerCase().includes(q)
      );
    }
    setFiltered(f);
  };

  // NEW: open dialog with a chosen mode (checkIn / checkOut)
  const openLocation = (a, mode = "checkIn") => {
    setSelectedEmployee(a);
    setLocationMode(mode);
    setDialogReady(true);
    setLocationDialogOpen(true);
  };
  const closeLocation = () => {
    setDialogReady(false);
    setTimeout(() => setLocationDialogOpen(false), 200);
  };

  const pct = (n) => summary.total > 0 ? (n / summary.total) * 100 : 0;

  // ─── Guards ───────────────────────────────────────────────────────────────
  if (!mounted || adminLoading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <Spinner size={32} />
      </div>
    );
  }

  if (!admin) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: PAGE_BG }}>
        <GlobalStyles />
        <div style={{ textAlign: "center" }}>
          <IconChip tone="red" size={48}><Icon d={Icons.warning} size={24} color={COLORS.red.text} /></IconChip>
          <div style={{ marginTop: 16, fontSize: 15, fontWeight: 600, color: "#1a1d29" }}>Access Restricted</div>
          <div style={{ marginTop: 4, fontSize: 13, color: "#9ca3af" }}>You are not authorized to view this page.</div>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  const tabs = [
    { id: "all", label: "All", count: attendance.length, tone: "slate" },
    { id: "present", label: "Present", count: summary.present, tone: "green" },
    { id: "absent", label: "Absent", count: summary.absent, tone: "red" },
    { id: "late", label: "Late", count: summary.late, tone: "amber" },
    { id: "ontime", label: "On-Time", count: summary.onTime, tone: "blue" },
    // NEW tabs
    { id: "onleave", label: "On Leave", count: summary.onLeave, tone: "purple" },
    { id: "weeklyoff", label: "Weekly Off", count: summary.weeklyOff, tone: "slate" },
    { id: "combooff", label: "Combo Off", count: summary.comboOff, tone: "slate" },
    { id: "short", label: "Short", count: summary.shortAttendance, tone: "amber" },
  ];

  const activeLoc = selectedEmployee
    ? (locationMode === "checkIn" ? selectedEmployee.checkIn?.location : selectedEmployee.checkOut?.location)
    : null;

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
                <Icon d={Icons.chart} size={14} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1d29' }}>Attendance dashboard</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>
                  {new Date(summary.date || Date.now()).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Badge tone="blue" dot>Live · {new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</Badge>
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

        {/* ── Metric Cards ──────────────────────────────────────────────────── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 20 }}>
          <MetricCard label="Total Employees" value={stats.total} icon={Icons.users} tone="blue" progress={100} />
          <MetricCard label="Present Today" value={stats.present} icon={Icons.check} tone="green" progress={pct(stats.present)} sub={`${pct(stats.present).toFixed(0)}% attendance`} />
          {/* NEW: Absent card */}
          <MetricCard label="Absent Today" value={stats.absent} icon={Icons.userX} tone="red" progress={pct(stats.absent)} sub={stats.absent > 0 ? `${pct(stats.absent).toFixed(1)}% of total` : "No absences"} />
          <MetricCard label="Late Arrivals" value={stats.late} icon={Icons.clock} tone="amber" progress={pct(stats.late)} sub={stats.late > 0 ? `${pct(stats.late).toFixed(1)}% of total` : "No late arrivals"} />
          <MetricCard label="Total Work Hours" value={fmtHours(stats.totalWorkHours)} icon={Icons.timer} tone="purple" sub={`Avg: ${fmtHours(stats.avgWorkHours)} / employee`} />
          <MetricCard label="On-Time Arrivals" value={stats.onTime} icon={Icons.trending} tone="green" sub={stats.present > 0 ? `${((stats.onTime / stats.present) * 100).toFixed(1)}% punctuality` : "—"} />
          {/* NEW: On Leave / Weekly Off / Combo Off / Short Attendance cards */}
          <MetricCard label="On Leave" value={stats.onLeave} icon={Icons.palm} tone="purple" sub={stats.onLeave > 0 ? `${stats.onLeave} employee${stats.onLeave > 1 ? "s" : ""}` : "None"} />
          <MetricCard label="Weekly Off" value={stats.weeklyOff} icon={Icons.sun} tone="slate" sub={stats.weeklyOff > 0 ? `${stats.weeklyOff} employee${stats.weeklyOff > 1 ? "s" : ""}` : "None"} />
          <MetricCard label="Combo Off" value={stats.comboOff} icon={Icons.calendar} tone="slate" sub={stats.comboOff > 0 ? `${stats.comboOff} employee${stats.comboOff > 1 ? "s" : ""}` : "None"} />
          <MetricCard label="Short Attendance" value={stats.shortAttendance} icon={Icons.warning} tone="amber" sub={stats.shortAttendance > 0 ? "Incomplete shift" : "All complete"} />
        </div>

        {/* ── Filters ───────────────────────────────────────────────────────── */}
        <Card style={{ padding: "16px 18px", marginBottom: 16 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 240 }}>
              <Icon d={Icons.search} size={15} color="#9ca3af" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
              <input
                className="ds-input"
                style={{ ...inputStyle, paddingLeft: 34 }}
                placeholder="Search by name, email, ID, or department…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {tabs.map(t => {
                const active = filterTab === t.id;
                const c = COLORS[t.tone] || COLORS.slate;
                return (
                  <button
                    key={t.id}
                    onClick={() => setFilterTab(t.id)}
                    style={{
                      ...btnGhost,
                      height: 32,
                      padding: "0 12px",
                      background: active ? c.bg : "#fff",
                      color: active ? c.text : "#6b7280",
                      border: `0.5px solid ${active ? c.border : "#e5e7eb"}`,
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    {t.label}
                    <span style={{
                      marginLeft: 6, padding: "1px 6px", borderRadius: 4,
                      background: active ? c.text : "#f3f4f6",
                      color: active ? "#fff" : "#6b7280",
                      fontSize: 10, fontWeight: 600, fontFamily: mono,
                    }}>
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* ── Table ─────────────────────────────────────────────────────────── */}
        <Card style={{ padding: 0, overflow: "hidden" }}>
          {loading ? (
            <div style={{ padding: 60, textAlign: "center" }}>
              <Spinner size={28} />
              <div style={{ marginTop: 12, fontSize: 13, color: "#9ca3af" }}>Loading attendance…</div>
            </div>
          ) : (
            <div ref={tableRef} style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1100 }}>
                <thead>
                  <tr style={{ background: "#fafafa" }}>
                    {["Employee Details", "Department", "Status", "Check-In", "Check-Out", "Work Hours", "Verification"].map(h => (
                      <th key={h} style={{
                        textAlign: "left", padding: "12px 16px", fontSize: 10.5,
                        fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em",
                        color: "#9ca3af", borderBottom: "0.5px solid #f3f4f6", whiteSpace: "nowrap",
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a, i) => {
                    const dc = deptColor(a.employee?.department);
                    const ci = fmtDateTime(a.checkIn?.time);
                    const co = fmtDateTime(a.checkOut?.time);
                    const ciDevice = parseDevice(a.checkIn?.deviceInfo);
                    const coDevice = parseDevice(a.checkOut?.deviceInfo);
                    return (
                      <tr key={a.employee?.id || i}
                        style={{ borderBottom: "0.5px solid #f3f4f6", transition: "background 0.12s" }}
                        onMouseEnter={(e) => e.currentTarget.style.background = "#fafafa"}
                        onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                      >
                        {/* Employee */}
                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <div style={{
                              width: 38, height: 38, borderRadius: 10, background: dc,
                              display: "flex", alignItems: "center", justifyContent: "center",
                              color: "#fff", fontSize: 12, fontWeight: 700, flexShrink: 0,
                            }}>
                              {initials(a.employee?.name)}
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 600, color: "#1a1d29", marginBottom: 2, display: "flex", alignItems: "center", gap: 6 }}>
                                {a.employee?.name || "N/A"}
                                {/* NEW: role badge */}
                                {a.employee?.role && (
                                  <span style={{
                                    fontSize: 9, fontWeight: 700, textTransform: "uppercase",
                                    letterSpacing: "0.05em", padding: "1px 5px", borderRadius: 4,
                                    background: a.employee.role === "hr" ? COLORS.purple?.bg || "#f3e8ff" : "#f3f4f6",
                                    color: a.employee.role === "hr" ? COLORS.purple?.text || "#7c3aed" : "#6b7280",
                                  }}>
                                    {a.employee.role}
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: 11, color: "#9ca3af", display: "flex", alignItems: "center", gap: 4 }}>
                                <Icon d={Icons.badge} size={11} color="#9ca3af" />
                                {a.employee?.employeeId || "N/A"}
                              </div>
                              <div style={{ fontSize: 11, color: "#9ca3af", display: "flex", alignItems: "center", gap: 4 }}>
                                <Icon d={Icons.mail} size={11} color="#9ca3af" />
                                {a.employee?.email || "N/A"}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Department */}
                        <td style={{ padding: "14px 16px" }}>
                          <Badge tone="slate">
                            <span style={{ width: 6, height: 6, borderRadius: "50%", background: dc, display: "inline-block" }} />
                            {a.employee?.department || "N/A"}
                          </Badge>
                        </td>

                        {/* Status */}
                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                            <StatusBadge status={a.status} isLate={a.isLate} />
                            {a.isLate && (
                              <Badge tone="amber">
                                <Icon d={Icons.warning} size={10} color={COLORS.amber.text} />
                                {fmtMinutes(a.lateBy)} late
                              </Badge>
                            )}
                            {/* NEW: short attendance badge */}
                            {a.isShortAttendance && (
                              <Badge tone="amber">
                                <Icon d={Icons.warning} size={10} color={COLORS.amber.text} />
                                Short by {fmtMinutes(a.shortByMinutes)}
                              </Badge>
                            )}
                            {/* NEW: missed checkout */}
                            {a.missedCheckout && (
                              <Badge tone="red">
                                <Icon d={Icons.warning} size={10} color={COLORS.red.text} />
                                Missed checkout
                              </Badge>
                            )}
                          </div>
                        </td>

                        {/* Check-In */}
                        <td style={{ padding: "14px 16px" }}>
                          {a.checkIn?.time ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#1a1d29", fontFamily: mono }}>
                                <Icon d={Icons.login} size={13} color={COLORS.green.text} />
                                {fmtTime(a.checkIn.time)}
                              </div>
                              <div style={{ fontSize: 11, color: "#9ca3af" }}>{ci.date}</div>
                              {a.checkIn?.location && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); openLocation(a, "checkIn"); }}
                                  style={{
                                    background: "none", border: "none", padding: 0,
                                    fontSize: 11, color: PRIMARY, fontWeight: 600,
                                    cursor: "pointer", display: "flex", alignItems: "center", gap: 4,
                                    fontFamily: font,
                                  }}
                                >
                                  <Icon d={Icons.location} size={11} color={PRIMARY} />
                                  View Location
                                </button>
                              )}
                              {/* NEW: punched-from + device hint */}
                              <div style={{ fontSize: 10.5, color: "#9ca3af", display: "flex", alignItems: "center", gap: 4 }}>
                                <Icon d={a.checkIn?.punchedFrom === "desktop" ? Icons.monitor : Icons.smartphone} size={11} color="#9ca3af" />
                                {a.checkIn?.punchedFrom || "—"}
                                {ciDevice?.userAgent && (
                                  <span title={ciDevice.userAgent}>
                                    · {ciDevice.platform || "desktop"}
                                  </span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span style={{ fontSize: 12, color: "#d1d5db", fontStyle: "italic" }}>No check-in</span>
                          )}
                        </td>

                        {/* Check-Out */}
                        <td style={{ padding: "14px 16px" }}>
                          {a.checkOut?.time ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#1a1d29", fontFamily: mono }}>
                                <Icon d={Icons.logout} size={13} color={COLORS.red.text} />
                                {fmtTime(a.checkOut.time)}
                              </div>
                              <div style={{ fontSize: 11, color: "#9ca3af" }}>{co.date}</div>
                              {/* NEW: check-out location button */}
                              {a.checkOut?.location && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); openLocation(a, "checkOut"); }}
                                  style={{
                                    background: "none", border: "none", padding: 0,
                                    fontSize: 11, color: PRIMARY, fontWeight: 600,
                                    cursor: "pointer", display: "flex", alignItems: "center", gap: 4,
                                    fontFamily: font,
                                  }}
                                >
                                  <Icon d={Icons.location} size={11} color={PRIMARY} />
                                  View Location
                                </button>
                              )}
                              <div style={{ fontSize: 10.5, color: "#9ca3af", display: "flex", alignItems: "center", gap: 4 }}>
                                <Icon d={a.checkOut?.punchedFrom === "desktop" ? Icons.monitor : Icons.smartphone} size={11} color="#9ca3af" />
                                {a.checkOut?.punchedFrom || "—"}
                                {coDevice?.platform && <span>· {coDevice.platform}</span>}
                              </div>
                            </div>
                          ) : a.status === "present" ? (
                            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: PRIMARY, fontWeight: 600 }}>
                              <Icon d={Icons.clock} size={13} color={PRIMARY} />
                              Still Working
                            </div>
                          ) : (
                            <span style={{ fontSize: 12, color: "#d1d5db", fontStyle: "italic" }}>No check-out</span>
                          )}
                        </td>

                        {/* Work Hours */}
                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#1a1d29", fontFamily: mono }}>
                              <Icon d={Icons.timer} size={13} color="#9ca3af" />
                              {fmtHours(a.workHours)}
                            </div>
                            {a.workHours > 8 && (
                              <Badge tone="blue">
                                <Icon d={Icons.trending} size={10} color={COLORS.blue.text} />
                                Overtime
                              </Badge>
                            )}
                          </div>
                        </td>

                        {/* NEW: Verification column */}
                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                            <Badge tone={a.checkIn?.verificationMethod === "GPS" ? "green" : "blue"}>
                              <Icon d={Icons.shield} size={10} color={a.checkIn?.verificationMethod === "GPS" ? COLORS.green.text : COLORS.blue.text} />
                              {verificationLabel(a.checkIn?.verificationMethod)}
                            </Badge>
                            {a.checkOut?.verificationMethod && a.checkOut.verificationMethod !== a.checkIn?.verificationMethod && (
                              <Badge tone="blue">
                                <Icon d={Icons.shield} size={10} color={COLORS.blue.text} />
                                Out: {verificationLabel(a.checkOut.verificationMethod)}
                              </Badge>
                            )}
                            {a.regularization?.isRegularized && (
                              <Badge tone="teal" title={a.regularization.reason || "Attendance regularized"}>
                                <Icon d={Icons.check} size={10} color={COLORS.teal?.text || COLORS.green.text} />
                                Regularized
                              </Badge>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filtered.length === 0 && (
                <div style={{ padding: 60, textAlign: "center" }}>
                  <div style={{ display: "inline-flex", marginBottom: 12 }}>
                    <IconChip tone="slate" size={48}><Icon d={Icons.search} size={22} color="#9ca3af" /></IconChip>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                    No matching records found
                  </div>
                  <div style={{ fontSize: 12.5, color: "#9ca3af" }}>
                    {searchTerm ? "Try adjusting your search criteria" : "No attendance data available for the selected filters"}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      </main>

      {/* ── Location Dialog (horizontal / wide layout) ────────────────────── */}
      {locationDialogOpen && (
        <div
          onClick={closeLocation}
          style={{
            position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.5)",
            backdropFilter: "blur(2px)", zIndex: 1000,
            display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
            opacity: dialogReady ? 1 : 0, transition: "opacity 0.2s ease",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: CARD_BG, borderRadius: 14,
              width: "100%", maxWidth: 960,          // ← wider, landscape
              maxHeight: "85vh",                      // ← never exceed viewport height
              display: "flex", flexDirection: "column",
              boxShadow: "0 20px 60px rgba(0,0,0,0.2)", overflow: "hidden",
              transform: dialogReady ? "scale(1)" : "scale(0.96)",
              transition: "transform 0.2s ease",
            }}
          >
            {/* Dialog Header + toggle */}
            <div style={{
              padding: "16px 20px", borderBottom: "0.5px solid #f3f4f6",
              display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", flexShrink: 0,
            }}>
              <IconChip tone="blue" size={32}>
                <Icon d={Icons.location} size={16} color={COLORS.blue.text} />
              </IconChip>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1d29", flex: 1 }}>
                {locationMode === "checkIn" ? "Check-in Location" : "Check-out Location"}
              </div>
              <div style={{ display: "flex", gap: 4 }}>
                {["checkIn", "checkOut"].map(m => {
                  const has = selectedEmployee?.[m]?.location;
                  const active = locationMode === m;
                  return (
                    <button
                      key={m}
                      disabled={!has}
                      onClick={() => setLocationMode(m)}
                      style={{
                        ...btnGhost,
                        height: 28, padding: "0 10px", fontSize: 11,
                        background: active ? COLORS.blue.bg : "#fff",
                        color: active ? COLORS.blue.text : (has ? "#6b7280" : "#d1d5db"),
                        border: `0.5px solid ${active ? COLORS.blue.border : "#e5e7eb"}`,
                        fontWeight: active ? 600 : 500,
                        cursor: has ? "pointer" : "not-allowed",
                        opacity: has ? 1 : 0.6,
                      }}
                    >
                      {m === "checkIn" ? "Check-In" : "Check-Out"}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dialog Body — two columns side by side */}
            {activeLoc ? (
              <div style={{
                padding: 20, overflowY: "auto", flex: 1,
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 24,
                alignItems: "start",
              }}>
                {/* ── LEFT COLUMN ─────────────────────────────────────────── */}
                <div>
                  <SectionLabel>Employee Information</SectionLabel>
                  <div style={{
                    fontSize: 13, fontWeight: 600, color: "#1a1d29", marginBottom: 4,
                    display: "flex", alignItems: "center", gap: 6,
                  }}>
                    {selectedEmployee.employee?.name}
                    {selectedEmployee.employee?.role && (
                      <span style={{
                        fontSize: 9, fontWeight: 700, textTransform: "uppercase",
                        letterSpacing: "0.05em", padding: "1px 5px", borderRadius: 4,
                        background: selectedEmployee.employee.role === "hr"
                          ? COLORS.purple?.bg || "#f3e8ff" : "#f3f4f6",
                        color: selectedEmployee.employee.role === "hr"
                          ? COLORS.purple?.text || "#7c3aed" : "#6b7280",
                      }}>
                        {selectedEmployee.employee.role}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: "#6b7280", fontFamily: mono }}>
                    {selectedEmployee.employee?.employeeId} · {selectedEmployee.employee?.department}
                  </div>

                  {/* Matched location + distance */}
                  {(activeLoc.matchedLocationName || activeLoc.distanceFromOffice != null) && (
                    <div style={{
                      marginTop: 16, padding: 12, background: "#f8fafc",
                      borderRadius: 10, border: "0.5px solid #e5e7eb",
                    }}>
                      {activeLoc.matchedLocationName && (
                        <div style={{
                          fontSize: 12.5, color: "#1a1d29", fontWeight: 600,
                          display: "flex", alignItems: "center", gap: 6,
                        }}>
                          <Icon d={Icons.location} size={13} color={PRIMARY} />
                          Matched: {activeLoc.matchedLocationName}
                        </div>
                      )}
                      {activeLoc.distanceFromOffice != null && (
                        <div style={{ fontSize: 11.5, color: "#6b7280", marginTop: 4 }}>
                          Distance from office: <strong>{activeLoc.distanceFromOffice} m</strong>
                          {activeLoc.distanceFromOffice <= 100 && (
                            <span style={{ color: COLORS.green.text, marginLeft: 6 }}>✓ Within geofence</span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ marginTop: 20 }}>
                    <SectionLabel>Location Coordinates</SectionLabel>
                    <InfoRow label="Latitude" value={activeLoc.latitude ?? "—"} isMono />
                    <InfoRow label="Longitude" value={activeLoc.longitude ?? "—"} isMono />
                  </div>

                  <div style={{ marginTop: 20 }}>
                    <SectionLabel>{locationMode === "checkIn" ? "Check-in" : "Check-out"} Time</SectionLabel>
                    <div style={{ fontSize: 12.5, color: "#374151" }}>
                      {fmtDate(selectedEmployee?.[locationMode]?.time)} at {fmtTime(selectedEmployee?.[locationMode]?.time)}
                    </div>
                    {selectedEmployee?.[locationMode]?.rawTime && (
                      <div style={{ fontSize: 11, color: "#9ca3af", fontFamily: mono, marginTop: 4 }}>
                        Raw: {selectedEmployee[locationMode].rawTime}
                      </div>
                    )}
                  </div>
                </div>

                {/* ── RIGHT COLUMN ────────────────────────────────────────── */}
                <div>
                  <SectionLabel>Full Address</SectionLabel>
                  <div style={{
                    fontSize: 12.5, color: "#374151", lineHeight: 1.5,
                    padding: 12, background: "#f9fafb", borderRadius: 10,
                    border: "0.5px solid #f3f4f6",
                  }}>
                    {activeLoc.address || "—"}
                  </div>

                  <div style={{ marginTop: 20 }}>
                    <SectionLabel>Verification Details</SectionLabel>
                    <InfoRow label="Method" value={verificationLabel(selectedEmployee?.[locationMode]?.verificationMethod)} />
                    <InfoRow label="Punched From" value={selectedEmployee?.[locationMode]?.punchedFrom || "—"} />
                    {(() => {
                      const dev = parseDevice(selectedEmployee?.[locationMode]?.deviceInfo);
                      if (!dev) return null;
                      const summary = dev.raw
                        ? dev.raw
                        : [dev.platform, dev.language, dev.timezone, dev.screenResolution]
                          .filter(Boolean).join(" · ");
                      return summary ? <InfoRow label="Device" value={summary} /> : null;
                    })()}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ padding: 40, textAlign: "center", color: "#9ca3af", fontSize: 13, flex: 1 }}>
                No location data available for this {locationMode === "checkIn" ? "check-in" : "check-out"}.
              </div>
            )}

            {/* Dialog Footer */}
            <div style={{
              padding: "14px 20px", borderTop: "0.5px solid #f3f4f6",
              display: "flex", justifyContent: "flex-end", gap: 10, flexShrink: 0,
            }}>
              <button className="ds-btn-ghost" style={btnGhost} onClick={closeLocation}>
                Close
              </button>
              {activeLoc?.latitude != null && activeLoc?.longitude != null && (
                <a
                  className="ds-btn-primary"
                  style={{ ...btnPrimary, textDecoration: "none" }}
                  href={gmapsUrl(activeLoc.latitude, activeLoc.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon d={Icons.map} size={13} color="#fff" />
                  Open in Google Maps
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendancePage;