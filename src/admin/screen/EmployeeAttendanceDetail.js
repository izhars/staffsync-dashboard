// src/pages/EmployeeAttendanceDetail.js
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import AttendanceReportApi from "../api/AttendanceReportApi";
import {
  HoursComparisonChart,
  PunchInComparisonChart,
} from "../component/AttendanceTimingChart";

// ─── Shared design system ───────────────────────────────────────────────────
import {
  font,
  mono,
  COLORS,
  PAGE_BG,
  CARD_BG,
  PRIMARY,
  Badge,
  IconChip,
  Spinner,
  btnGhost,
} from "../designSystem"; // adjust path to match your tokens file location

// ─── Inline SVG Icons ───────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}>
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  arrowLeft: ["M19 12H5", "M12 19l-7-7 7-7"],
  check: "M20 6L9 17l-5-5",
  x: ["M18 6L6 18", "M6 6l12 12"],
  half: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 2v20"],
  leave: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  hourglass: ["M6 2h12", "M6 22h12", "M6 2v4a6 6 0 006 6 6 6 0 006-6V2", "M6 22v-4a6 6 0 016-6 6 6 0 016 6v4"],
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"],
  alert: ["M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z", "M12 9v4", "M12 17h.01"],
  users: ["M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2", "M9 11a4 4 0 100-8 4 4 0 000 8z", "M23 21v-2a4 4 0 00-3-3.87", "M16 3.13a4 4 0 010 7.75"],
  building: ["M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z", "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"],
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  chevronLeft: "M15 18l-6-6 6-6",
  chevronRight: "M9 18l6-6-6-6",
  mapPin: ["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z", "M12 10a3 3 0 100-6 3 3 0 000 6z"],
  logout: ["M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4", "M16 17l5-5-5-5", "M21 12H9"],
  gift: ["M20 12v10H4V12", "M2 7h20v5H2z", "M12 22V7", "M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7z", "M12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"],
  download: ["M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"],
  close: ["M18 6L6 18", "M6 6l12 12"],
};

// ─── Page-local card style (builds on shared tokens) ────────────────────────
const cardStyle = {
  background: CARD_BG,
  border: "0.5px solid #f3f4f6",
  borderRadius: 14,
  boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
};

// ─── Page-specific small component ──────────────────────────────────────────
const StatCard = ({ label, value, icon, tone, sub }) => {
  const c = COLORS[tone] || COLORS.slate;
  return (
    <div style={{ ...cardStyle, padding: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <IconChip tone={tone} size={32}>
          <Icon d={icon} size={15} color={c.text} />
        </IconChip>
      </div>
      <div style={{ fontSize: 20, fontWeight: 700, color: "#1a1d29", fontFamily: mono, lineHeight: 1, marginBottom: 4 }}>
        {value}
      </div>
      <div style={{ fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 10.5, color: "#9ca3af" }}>{sub}</div>
    </div>
  );
};

// ─── Constants ──────────────────────────────────────────────────────────────
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
].map((label, i) => ({ value: i + 1, label }));

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const formatHours = (hours) => {
  const totalMinutes = Math.round(Number(hours || 0) * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
};

const formatTime = (iso) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
};

// ─── Status → Visual Mapping ────────────────────────────────────────────────
const STATUS_META = {
  present: { tone: "green", label: "Present", icon: Icons.check },
  absent: { tone: "red", label: "Absent", icon: Icons.x },
  "half-day": { tone: "amber", label: "Half Day", icon: Icons.half },
  halfDay: { tone: "amber", label: "Half Day", icon: Icons.half },
  leave: { tone: "blue", label: "Leave", icon: Icons.leave },
  "on-leave": { tone: "blue", label: "On Leave", icon: Icons.leave },
  holiday: { tone: "purple", label: "Holiday", icon: Icons.calendar },
  "weekly-off": { tone: "slate", label: "Weekly Off", icon: Icons.clock },
  weeklyOff: { tone: "slate", label: "Weekly Off", icon: Icons.clock },
  "non-working": { tone: "slate", label: "Non Working", icon: Icons.clock },
  comboOff: { tone: "amber", label: "Combo Off", icon: Icons.hourglass },
  "combo-off": { tone: "amber", label: "Combo Off", icon: Icons.hourglass },
  "public-holiday": { tone: "purple", label: "Public Holiday", icon: Icons.calendar },
};

const getStatusMeta = (status) => {
  if (!status) return { tone: "slate", label: "Unknown", icon: Icons.clock };
  const key = String(status).toLowerCase();
  return STATUS_META[key] || STATUS_META[status] || { tone: "slate", label: status, icon: Icons.clock };
};

const HolidayCellContent = ({ rec, tone, c }) => {
  const img = rec?.holidayImage;
  const thumb = img?.thumbnail || img?.preview || img?.url || null;
  const [imageError, setImageError] = React.useState(false);

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        gap: 4,
        marginTop: 2,
        padding: 6,
        borderRadius: 8,
        background: "rgba(255, 255, 255, 0.45)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        border: `0.5px solid ${c.border}`,
        boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
        overflow: "hidden",
      }}
    >
      {thumb && !imageError && (
        <div
          style={{
            position: "absolute",
            inset: -12,
            backgroundImage: `url(${thumb})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: "blur(18px)",
            opacity: 0.12,
            zIndex: 0,
            pointerEvents: "none",
          }}
        />
      )}

      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
        {thumb && !imageError ? (
          <div style={{
            width: "100%", height: 48, borderRadius: 6, overflow: "hidden",
            background: "#f1f5f9", border: "0.5px solid rgba(0,0,0,0.06)",
          }}>
            <img
              src={thumb}
              alt={rec.holidayName || "Holiday"}
              onError={() => setImageError(true)}
              style={{ width: "100%", height: "100%", display: "block", objectFit: "cover", objectPosition: "center" }}
            />
          </div>
        ) : (
          <div style={{
            width: "100%", height: 48, borderRadius: 6,
            background: c.bg, border: `0.5px dashed ${c.border}`,
            display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden",
          }}>
            <Icon d={Icons.gift} size={18} color={c.text} />
          </div>
        )}

        <div style={{
          fontSize: 10.5, fontWeight: 700, color: c.text,
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.2,
        }}>
          {rec.holidayName || "Holiday"}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 3, alignItems: "center" }}>
          {rec.holidayType && (
            <span style={{
              fontSize: 8.5, fontWeight: 600, color: c.text,
              background: "rgba(255,255,255,0.7)", padding: "1px 5px", borderRadius: 6,
              border: `0.5px solid ${c.border}`, textTransform: "uppercase", letterSpacing: "0.02em",
            }}>
              {rec.holidayType}
            </span>
          )}

          {rec.holidayCategory && (
            <span style={{
              fontSize: 8.5, fontWeight: 600,
              color: rec.isRestrictedHoliday ? COLORS.amber.text : c.text,
              background: rec.isRestrictedHoliday ? COLORS.amber.bg : "rgba(255,255,255,0.7)",
              padding: "1px 5px", borderRadius: 6,
              border: `0.5px solid ${rec.isRestrictedHoliday ? COLORS.amber.border : c.border}`,
              textTransform: "uppercase", letterSpacing: "0.02em",
            }}>
              {rec.holidayCategory}
              {rec.holidayMaxAllowed ? ` · ${rec.holidayMaxAllowed}` : ""}
            </span>
          )}
        </div>

        {rec.holidayDescription && (
          <div style={{
            fontSize: 8.5, color: "#64748b", lineHeight: 1.25,
            display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
            overflow: "hidden", marginTop: 1,
          }}>
            {rec.holidayDescription}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Export Modal ───────────────────────────────────────────────────────────
const ExportModal = ({
  open, onClose, mode, setMode, month, setMonth, year, setYear, years, onConfirm, exporting, error,
}) => {
  if (!open) return null;

  const overlay = {
    position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)",
    zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center",
    padding: 16, backdropFilter: "blur(2px)", WebkitBackdropFilter: "blur(2px)",
  };

  const modal = {
    width: "100%", maxWidth: 440, background: CARD_BG, borderRadius: 16,
    boxShadow: "0 20px 50px rgba(15,23,42,0.18)", overflow: "hidden", fontFamily: font,
  };

  const labelStyle = {
    display: "block", fontSize: 11.5, fontWeight: 600, color: "#374151", marginBottom: 6,
  };

  const inputStyle = {
    width: "100%", height: 38, padding: "0 12px", borderRadius: 8,
    border: "0.5px solid #e5e7eb", background: "#fff", fontSize: 13,
    fontFamily: font, color: "#1a1d29", outline: "none", boxSizing: "border-box",
  };

  return (
    <div style={overlay} onClick={onClose}>
      <div style={modal} onClick={(e) => e.stopPropagation()}>
        <div style={{
          padding: "16px 20px", borderBottom: "0.5px solid #f3f4f6",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <IconChip tone="blue" size={32}>
              <Icon d={Icons.download} size={15} color={COLORS.blue.text} />
            </IconChip>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#1a1d29" }}>Export attendance</div>
              <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 2 }}>Download as Excel (.xlsx)</div>
            </div>
          </div>
          <button onClick={onClose} style={{
            width: 28, height: 28, borderRadius: 6, border: "none", background: "transparent",
            cursor: "pointer", color: "#6b7280", display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Icon d={Icons.close} size={14} />
          </button>
        </div>

        <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <span style={labelStyle}>Export range</span>
            <div style={{ display: "flex", gap: 6, background: "#f8fafc", padding: 3, borderRadius: 8 }}>
              {[{ key: "monthly", label: "Monthly" }, { key: "yearly", label: "Yearly" }].map((tab) => (
                <button key={tab.key} onClick={() => setMode(tab.key)} style={{
                  flex: 1, padding: "8px 12px", borderRadius: 6, border: "none",
                  background: mode === tab.key ? CARD_BG : "transparent",
                  color: mode === tab.key ? PRIMARY : "#64748b",
                  fontSize: 12.5, fontWeight: 600, cursor: "pointer", fontFamily: font,
                  boxShadow: mode === tab.key ? "0 1px 3px rgba(15,23,42,0.08)" : "none",
                  transition: "all 0.15s ease",
                }}>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {mode === "monthly" && (
            <div>
              <span style={labelStyle}>Month</span>
              <select value={month} onChange={(e) => setMonth(Number(e.target.value))} style={inputStyle}>
                {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
          )}

          <div>
            <span style={labelStyle}>Year</span>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} style={inputStyle}>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          {error && (
            <div style={{
              padding: 10, borderRadius: 8, background: COLORS.red.bg,
              border: `0.5px solid ${COLORS.red.border}`, color: COLORS.red.text,
              fontSize: 12, display: "flex", alignItems: "center", gap: 8,
            }}>
              <Icon d={Icons.alert} size={13} color={COLORS.red.text} />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div style={{
          padding: "12px 20px", borderTop: "0.5px solid #f3f4f6",
          display: "flex", justifyContent: "flex-end", gap: 8, background: "#fafbfc",
        }}>
          <button onClick={onClose} disabled={exporting} style={{ ...btnGhost, height: 36, padding: "0 16px" }}>
            Cancel
          </button>
          <button onClick={onConfirm} disabled={exporting} style={{
            ...btnGhost, height: 36, padding: "0 16px", background: PRIMARY, color: "#fff",
            borderColor: PRIMARY, opacity: exporting ? 0.7 : 1,
            cursor: exporting ? "wait" : "pointer",
          }}>
            {exporting ? <Spinner size={13} /> : <Icon d={Icons.download} size={13} color="#fff" />}
            {exporting ? "Exporting…" : "Download"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ─────────────────────────────────────────────────────────
const EmployeeAttendanceDetail = () => {
  const navigate = useNavigate();
  const { employeeId } = useParams();
  const location = useLocation();

  const routeState = location.state || {};
  const now = new Date();

  const [month, setMonth] = useState(routeState.month || now.getMonth() + 1);
  const [year, setYear] = useState(routeState.year || now.getFullYear());

  const [employee, setEmployee] = useState(routeState.employee || null);
  const [stats, setStats] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ── Export state ──────────────────────────────────────────────────────
  const [hoveredCell, setHoveredCell] = useState(null); // { rec, day, top, left }
  const [exportOpen, setExportOpen] = useState(false);
  const [exportMode, setExportMode] = useState("monthly");
  const [exportMonth, setExportMonth] = useState(month);
  const [exportYear, setExportYear] = useState(year);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - i);
  const selectedMonthName = MONTHS.find((m) => m.value === Number(month))?.label || "";

  // ─── Fetch employee attendance ─────────────────────────────────────────
  const fetchAttendance = async () => {
    if (!employeeId) return;
    try {
      setLoading(true);
      setError("");
      const response = await AttendanceReportApi.getEmployeeAttendance(employeeId, { month, year });
      if (response?.success) {
        setEmployee(response.employee || null);
        setStats(response.stats || null);
        setAttendance(response.attendance || []);
      } else {
        setAttendance([]);
        setStats(null);
        setError(response?.message || "Failed to load employee attendance.");
      }
    } catch (err) {
      console.error("Employee attendance error:", err);
      setAttendance([]);
      setStats(null);
      setError(err?.message || "Something went wrong while loading employee attendance.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!employeeId) return;
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setError("");
        const response = await AttendanceReportApi.getEmployeeAttendance(employeeId, { month, year });
        if (cancelled) return;
        if (response?.success) {
          setEmployee(response.employee || null);
          setStats(response.stats || null);
          setAttendance(response.attendance || []);
        } else {
          setAttendance([]);
          setStats(null);
          setError(response?.message || "Failed to load employee attendance.");
        }
      } catch (err) {
        if (cancelled) return;
        console.error("Employee attendance error:", err);
        setAttendance([]);
        setStats(null);
        setError(err?.message || "Something went wrong while loading employee attendance.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [employeeId, month, year]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAttendance();
    setTimeout(() => setRefreshing(false), 800);
  };

  const openExport = () => {
    setExportError("");
    setExportMode("monthly");
    setExportMonth(Number(month));
    setExportYear(Number(year));
    setExportOpen(true);
  };

  const handleExport = async () => {
    if (!employeeId) return;
    try {
      setExporting(true);
      setExportError("");
      await AttendanceReportApi.exportEmployeeAttendance(employeeId, {
        mode: exportMode,
        month: exportMode === "monthly" ? exportMonth : undefined,
        year: exportYear,
        format: "xlsx",
      });
      setExportOpen(false);
    } catch (err) {
      console.error("Export error:", err);
      setExportError(err?.message || "Failed to export attendance.");
    } finally {
      setExporting(false);
    }
  };

  // ─── Build calendar grid ───────────────────────────────────────────────
  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month - 1, 1);
    const daysInMonth = new Date(year, month, 0).getDate();
    const startWeekday = firstDay.getDay();

    const byDate = {};
    (attendance || []).forEach((rec) => {
      if (rec?.date) byDate[rec.date] = rec;
    });

    const cells = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push({ type: "blank", key: `blank-${i}` });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({
        type: "day",
        key: dateStr,
        day: d,
        date: dateStr,
        record: byDate[dateStr] || null,
      });
    }

    const remainder = cells.length % 7;
    if (remainder !== 0) {
      for (let i = 0; i < 7 - remainder; i++) {
        cells.push({ type: "blank", key: `blank-end-${i}` });
      }
    }

    return cells;
  }, [year, month, attendance]);

  // ─── Derived metrics ───────────────────────────────────────────────────
  const metrics = useMemo(() => {
    if (!stats) return [];
    return [
      { label: "Present", value: stats.present ?? 0, icon: Icons.check, tone: "green", sub: "Days present" },
      { label: "Absent", value: stats.absent ?? 0, icon: Icons.x, tone: "red", sub: "Days absent" },
      { label: "Half Day", value: stats.halfDay ?? 0, icon: Icons.half, tone: "amber", sub: "Half days" },
      { label: "On Leave", value: stats.onLeave ?? 0, icon: Icons.leave, tone: "blue", sub: "Approved leaves" },
      { label: "Late", value: stats.lateCount ?? 0, icon: Icons.clock, tone: "amber", sub: "Late check-ins" },
      { label: "Work Hours", value: formatHours(stats.totalWorkHours ?? 0), icon: Icons.hourglass, tone: "slate", sub: "Total hours" },
    ];
  }, [stats]);

  const officeTiming = useMemo(() => ({
    start: employee?.officeStartTime || "09:00",
    end: employee?.officeEndTime || "18:00",
  }), [employee]);

  const [chartView, setChartView] = useState("hours");

  const prevMonth = () => {
    if (month === 1) { setMonth(12); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 12) { setMonth(1); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };

  // ─── Render ────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: PAGE_BG, fontFamily: font, color: "#1a1d29" }}>
      <style>{`
        @keyframes attendanceSpin { to { transform: rotate(360deg); } }
        .cal-cell { transition: transform 0.1s ease, box-shadow 0.12s ease; }
        .cal-cell:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(15,23,42,0.06); }
      `}</style>

      {/* Full-width wrapper — mirrors AttendancePage's `main` padding (12px sides).
          No maxWidth / margin:auto so content stretches between sidebar and edge. */}
      <div style={{ padding: "0 12px" }}>

        {/* ── Sticky header ──────────────────────────────────────────── */}
        <div style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          paddingTop: 12,
          // PAGE_BG so scrolling content is hidden behind the sticky header
          background: PAGE_BG,
        }}>
          <div style={{
            background: CARD_BG,
            border: "0.5px solid #f3f4f6",
            borderRadius: 14,
            boxShadow: "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)",
          }}>
            <div style={{ padding: "12px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <button onClick={() => navigate(-1)} style={{ ...btnGhost, padding: "0 10px", height: 32 }} title="Back">
                  <Icon d={Icons.arrowLeft} size={14} />
                </button>
                <IconChip tone="blue" size={28}>
                  <Icon d={Icons.users} size={14} color={COLORS.blue.text} />
                </IconChip>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1d29" }}>
                    {employee?.email?.split("@")[0] || "Employee"} attendance
                  </div>
                  <div style={{ fontSize: 12, color: "#9ca3af" }}>
                    {employee?.employeeId || "—"}
                    {employee?.designation ? ` · ${employee.designation}` : ""}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <button onClick={prevMonth} style={{ ...btnGhost, padding: "0 10px", height: 32 }} title="Previous month">
                  <Icon d={Icons.chevronLeft} size={14} />
                </button>
                <Badge tone="blue">
                  <Icon d={Icons.calendar} size={10} color={COLORS.blue.text} />
                  {selectedMonthName} {year}
                </Badge>
                <button onClick={nextMonth} style={{ ...btnGhost, padding: "0 10px", height: 32 }} title="Next month">
                  <Icon d={Icons.chevronRight} size={14} />
                </button>
                <button onClick={handleRefresh} disabled={refreshing || loading} style={{ ...btnGhost, height: 32, padding: "0 12px", fontSize: 12 }}>
                  {refreshing ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                  {refreshing ? "Refreshing…" : "Refresh"}
                </button>
                <button onClick={openExport} style={{
                  ...btnGhost, height: 32, padding: "0 12px", fontSize: 12,
                  color: PRIMARY, borderColor: COLORS.blue.border, background: COLORS.blue.bg,
                }} title="Export attendance as Excel">
                  <Icon d={Icons.download} size={12} />
                  Export
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── Main content ──────────────────────────────────────────────
            No maxWidth / margin here — inherits the shared container.
            Horizontal padding comes from the container above.         */}
        <main style={{ padding: "20px 0 48px" }}>
          {/* Error */}
          {error && (
            <div style={{
              ...cardStyle, padding: 14, marginBottom: 20, display: "flex", alignItems: "center", gap: 12,
              borderColor: COLORS.red.border, background: COLORS.red.bg,
            }}>
              <Icon d={Icons.alert} size={16} color={COLORS.red.text} />
              <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
              <button onClick={() => setError("")} style={{ background: "none", border: "none", color: COLORS.red.text, cursor: "pointer", fontSize: 16 }}>×</button>
            </div>
          )}

          {/* Stat Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12, marginBottom: 22 }}>
            {metrics.map((m, idx) => <StatCard key={idx} {...m} />)}
          </div>

          {/* Calendar Card */}
          <div style={{ ...cardStyle, overflow: "hidden", marginBottom: 20 }}>
            <div style={{ padding: "16px 20px", borderBottom: "0.5px solid #f3f4f6", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 15, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <IconChip tone="purple" size={30}>
                  <Icon d={Icons.calendar} size={14} color={COLORS.purple.text} />
                </IconChip>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#1a1d29" }}>Monthly calendar</div>
                  <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 2 }}>Day-wise attendance for {selectedMonthName} {year}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <Badge tone="green">Present</Badge>
                <Badge tone="red">Absent</Badge>
                <Badge tone="amber">Half / Late</Badge>
                <Badge tone="blue">Leave</Badge>
                <Badge tone="purple">Holiday</Badge>
                <Badge tone="slate">Off</Badge>
              </div>
            </div>

            {loading ? (
              <div style={{ minHeight: 380, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, color: "#6b7280", fontSize: 13 }}>
                <Spinner size={28} />
                Loading attendance…
              </div>
            ) : (
              <div style={{ padding: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8, marginBottom: 8 }}>
                  {WEEKDAYS.map((wd) => (
                    <div key={wd} style={{
                      textAlign: "center", fontSize: 11, fontWeight: 700, color: "#9ca3af",
                      textTransform: "uppercase", letterSpacing: "0.05em", padding: "6px 0",
                    }}>
                      {wd}
                    </div>
                  ))}
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8 }}>
                  {calendarDays.map((cell) => {
                    if (cell.type === "blank") return <div key={cell.key} style={{ minHeight: 96 }} />;

                    const rec = cell.record;
                    const meta = rec ? getStatusMeta(rec.status) : null;
                    const tone = meta?.tone || "slate";
                    const c = COLORS[tone];
                    const isHoliday = rec && String(rec.status).toLowerCase() === "holiday";
                    const minHeight = isHoliday ? 150 : 96;
                    const hasPunch = Boolean(rec && (rec.checkIn?.time || rec.checkOut?.time));

                    return (
                      <div
                        key={cell.key}
                        className="cal-cell"
                        onMouseEnter={(e) => {
                          if (!hasPunch) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          const left = Math.min(
                            Math.max(rect.left, 12),
                            window.innerWidth - 312
                          );
                          const showAbove = rect.bottom + 180 > window.innerHeight;
                          setHoveredCell({
                            rec,
                            day: cell.day,
                            top: showAbove ? Math.max(12, rect.top - 10) : rect.bottom + 8,
                            showAbove,
                            left,
                          });
                        }}
                        onMouseLeave={() => {
                          if (hasPunch) setHoveredCell(null);
                        }}
                        style={{
                          minHeight, borderRadius: 10, padding: 10,
                          background: rec ? c.bg : "#fafafa",
                          border: `0.5px solid ${rec ? c.border : "#f3f4f6"}`,
                          display: "flex", flexDirection: "column", justifyContent: "space-between",
                          cursor: hasPunch ? "pointer" : "default",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: rec ? c.text : "#9ca3af", fontFamily: mono }}>
                            {cell.day}
                          </span>
                          {rec && <Icon d={meta.icon} size={12} color={c.text} />}
                        </div>

                        {rec ? (
                          isHoliday ? (
                            <HolidayCellContent rec={rec} tone={tone} c={c} />
                          ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                              <div style={{ fontSize: 10.5, fontWeight: 700, color: c.text, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                                {meta.label}
                              </div>
                              {rec.status === "present" && (
                                <>
                                  <div style={{ fontSize: 10, color: "#64748b", fontFamily: mono }}>
                                    {formatTime(rec.checkIn?.time)} – {formatTime(rec.checkOut?.time)}
                                  </div>
                                  <div style={{ fontSize: 10, color: "#64748b", fontFamily: mono }}>
                                    {formatHours(rec.workHours)}
                                  </div>
                                  {rec.isLate && (
                                    <div style={{ fontSize: 9.5, color: COLORS.amber.text, fontWeight: 700 }}>
                                      Late{rec.lateBy ? ` · ${rec.lateBy}m` : ""}
                                    </div>
                                  )}
                                </>
                              )}
                              {rec.status === "absent" && (
                                <div style={{ fontSize: 10, color: "#94a3b8" }}>No check-in</div>
                              )}
                            </div>
                          )
                        ) : (
                          <div style={{ fontSize: 10, color: "#cbd5e1" }}>—</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {hoveredCell &&
            createPortal(
              <div
                style={{
                  position: "fixed",
                  top: hoveredCell.top,
                  left: hoveredCell.left,
                  transform: hoveredCell.showAbove ? "translateY(-100%)" : "none",
                  width: 300,
                  background: "#0f172a",
                  color: "#f8fafc",
                  borderRadius: 12,
                  padding: "12px 14px",
                  boxShadow: "0 14px 32px rgba(15, 23, 42, 0.3)",
                  zIndex: 2500,
                  pointerEvents: "none",
                  fontSize: 12,
                  lineHeight: 1.45,
                  fontFamily: font,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 8, color: "#f8fafc", display: "flex", justifyContent: "space-between" }}>
                  <span>{hoveredCell.day} {selectedMonthName} {year}</span>
                  <span style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase" }}>
                    {hoveredCell.rec.status}
                  </span>
                </div>

                {/* Punch In */}
                <div style={{ marginBottom: 8, paddingBottom: 8, borderBottom: "1px solid rgba(148,163,184,0.2)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, color: "#4ade80", fontSize: 11 }}>
                    <span>IN · {formatTime(hoveredCell.rec.checkIn?.time)}</span>
                    {hoveredCell.rec.checkIn?.location?.distanceFromOffice != null && (
                      <span style={{ fontFamily: mono }}>{hoveredCell.rec.checkIn.location.distanceFromOffice}m</span>
                    )}
                  </div>
                  {hoveredCell.rec.checkIn?.location?.matchedLocationName && (
                    <div style={{ fontWeight: 600, color: "#93c5fd", marginTop: 2 }}>
                      {hoveredCell.rec.checkIn.location.matchedLocationName}
                    </div>
                  )}
                  <div style={{ color: "#cbd5e1", wordBreak: "break-word", marginTop: 1 }}>
                    {hoveredCell.rec.checkIn?.location?.address || "No location recorded"}
                  </div>
                </div>

                {/* Punch Out */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, color: "#f87171", fontSize: 11 }}>
                    <span>OUT · {formatTime(hoveredCell.rec.checkOut?.time)}</span>
                    {hoveredCell.rec.checkOut?.location?.distanceFromOffice != null && (
                      <span style={{ fontFamily: mono }}>{hoveredCell.rec.checkOut.location.distanceFromOffice}m</span>
                    )}
                  </div>
                  {hoveredCell.rec.checkOut?.time ? (
                    <>
                      {hoveredCell.rec.checkOut?.location?.matchedLocationName && (
                        <div style={{ fontWeight: 600, color: "#93c5fd", marginTop: 2 }}>
                          {hoveredCell.rec.checkOut.location.matchedLocationName}
                        </div>
                      )}
                      <div style={{ color: "#cbd5e1", wordBreak: "break-word", marginTop: 1 }}>
                        {hoveredCell.rec.checkOut?.location?.address || "No location recorded"}
                      </div>
                    </>
                  ) : (
                    <div style={{ color: "#94a3b8", marginTop: 1 }}>Not punched out</div>
                  )}
                </div>
              </div>,
              document.body
            )}

          {/* Timing analysis */}
          {!loading && attendance.length > 0 && (
            <div style={{ ...cardStyle, marginBottom: 20, overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", borderBottom: "0.5px solid #f3f4f6", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 15, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <IconChip tone="blue" size={30}>
                    <Icon d={Icons.chart} size={14} color={COLORS.blue.text} />
                  </IconChip>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#1a1d29" }}>Timing analysis</div>
                    <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 2 }}>
                      Office: {officeTiming.start} – {officeTiming.end} · {selectedMonthName} {year}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 4, background: "#f8fafc", padding: 3, borderRadius: 8 }}>
                  {[{ key: "hours", label: "Hours" }, { key: "punchin", label: "Punch-In" }].map((tab) => (
                    <button key={tab.key} onClick={() => setChartView(tab.key)} style={{
                      padding: "6px 14px", borderRadius: 6, border: "none",
                      background: chartView === tab.key ? CARD_BG : "transparent",
                      color: chartView === tab.key ? PRIMARY : "#64748b",
                      fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: font,
                      boxShadow: chartView === tab.key ? "0 1px 3px rgba(15,23,42,0.08)" : "none",
                      transition: "all 0.15s ease",
                    }}>
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {chartView === "hours" ? (
                <HoursComparisonChart
                  attendance={attendance}
                  officeStart={officeTiming.start}
                  officeEnd={officeTiming.end}
                  month={month}
                  year={year}
                />
              ) : (
                <PunchInComparisonChart attendance={attendance} officeStart={officeTiming.start} />
              )}
            </div>
          )}

          {/* Empty state */}
          {!loading && attendance.length === 0 && !error && (
            <div style={{ ...cardStyle, padding: 40, textAlign: "center" }}>
              <IconChip tone="slate" size={48}>
                <Icon d={Icons.calendar} size={22} color="#9ca3af" />
              </IconChip>
              <h3 style={{ margin: "16px 0 8px 0", fontSize: 16, fontWeight: 600, color: "#1a1d29" }}>No records found</h3>
              <p style={{ margin: 0, color: "#9ca3af", fontSize: 13 }}>No attendance data for {selectedMonthName} {year}.</p>
            </div>
          )}
        </main>
      </div>

      {/* Export modal — outside the container so it stays a full-screen overlay */}
      <ExportModal
        open={exportOpen}
        onClose={() => !exporting && setExportOpen(false)}
        mode={exportMode}
        setMode={setExportMode}
        month={exportMonth}
        setMonth={setExportMonth}
        year={exportYear}
        setYear={setExportYear}
        years={years}
        onConfirm={handleExport}
        exporting={exporting}
        error={exportError}
      />
    </div>
  );
};

export default EmployeeAttendanceDetail;