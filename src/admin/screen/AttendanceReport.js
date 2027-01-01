// src/pages/AttendanceReport.js
import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { jsPDF } from "jspdf";
import ExcelJS from "exceljs";
import AttendanceReportApi from "../api/AttendanceReportApi";
import DepartmentsApi from "../api/DepartmentsApi";
import EmployeesApi from "../api/EmployeesApi";

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icon = ({ d, size = 16, color = "currentColor", style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0, ...style }}
  >
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);

const Icons = {
  check: "M20 6L9 17l-5-5",
  x: ["M18 6L6 18", "M6 6l12 12"],
  half: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 2v20"],
  leave: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  clock: ["M12 2a10 10 0 100 20 10 10 0 000-20z", "M12 6v6l4 2"],
  hourglass: [
    "M6 2h12",
    "M6 22h12",
    "M6 2v4a6 6 0 006 6 6 6 0 006-6V2",
    "M6 22v-4a6 6 0 016-6 6 6 0 016 6v4",
  ],
  calendar:
    "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  refresh: [
    "M23 4v6h-6",
    "M1 20v-6h6",
    "M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15",
  ],
  alert: [
    "M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z",
    "M12 9v4",
    "M12 17h.01",
  ],
  users: [
    "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2",
    "M9 11a4 4 0 100-8 4 4 0 000 8z",
    "M23 21v-2a4 4 0 00-3-3.87",
    "M16 3.13a4 4 0 010 7.75",
  ],
  building: [
    "M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2z",
    "M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2",
  ],
  chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  inbox: [
    "M22 12h-6l-2 3h-4l-2-3H2",
    "M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z",
  ],
  search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  download: [
    "M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4",
    "M7 10l5 5 5-5",
    "M12 15V3",
  ],
  user: [
    "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2",
    "M12 11a4 4 0 100-8 4 4 0 000 8z",
  ],
  arrowLeft: ["M19 12H5", "M12 19l-7-7 7-7"],
  fileText: [
    "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z",
    "M14 2v6h6",
    "M16 13H8",
    "M16 17H8",
  ],
  fileSpreadsheet: [
    "M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z",
    "M14 2v6h6",
    "M8 13h8",
    "M8 17h8",
    "M12 13v8",
  ],
};

// ─── Design Tokens ──────────────────────────────────────────────────────────
const PAGE_BG = "#f7f8fa";
const CARD_BG = "#ffffff";
const PRIMARY = "#2563eb";
const mono = "'SF Mono', 'Fira Code', monospace";
const font = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

const COLORS = {
  blue: { bg: "#eff6ff", text: "#2563eb", border: "#bfdbfe" },
  green: { bg: "#ecfdf3", text: "#15803d", border: "#bbf7d0" },
  red: { bg: "#fef2f2", text: "#dc2626", border: "#fecaca" },
  amber: { bg: "#fffbeb", text: "#ca8a04", border: "#fde68a" },
  purple: { bg: "#f5f3ff", text: "#7c3aed", border: "#ddd6fe" },
  slate: { bg: "#f8fafc", text: "#64748b", border: "#e2e8f0" },
};

const cardStyle = {
  background: CARD_BG,
  border: "0.5px solid #f3f4f6",
  borderRadius: 14,
  boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
};

const inputStyle = {
  width: "100%",
  height: 38,
  boxSizing: "border-box",
  border: "0.5px solid #e5e7eb",
  borderRadius: 8,
  padding: "0 12px",
  background: CARD_BG,
  color: "#1a1d29",
  fontSize: 13,
  outline: "none",
  fontFamily: font,
};

const btnGhost = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  height: 34,
  padding: "0 14px",
  borderRadius: 8,
  border: "0.5px solid #e5e7eb",
  background: CARD_BG,
  color: "#374151",
  fontSize: 12.5,
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: font,
  transition: "all 0.15s ease",
};

const btnPrimary = {
  ...btnGhost,
  background: PRIMARY,
  borderColor: PRIMARY,
  color: "#ffffff",
};

// ─── Small Components ───────────────────────────────────────────────────────
const IconChip = ({ tone = "slate", size = 40, children }) => (
  <div
    style={{
      width: size,
      height: size,
      minWidth: size,
      borderRadius: size * 0.28,
      background: COLORS[tone]?.bg || COLORS.slate.bg,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    {children}
  </div>
);

const Badge = ({ tone = "slate", children, dot, style }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 5,
      padding: "4px 9px",
      borderRadius: 6,
      background: COLORS[tone]?.bg || COLORS.slate.bg,
      color: COLORS[tone]?.text || COLORS.slate.text,
      fontSize: 11,
      fontWeight: 600,
      border: `0.5px solid ${COLORS[tone]?.border || COLORS.slate.border}`,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {dot && (
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: COLORS[tone]?.text,
        }}
      />
    )}
    {children}
  </span>
);

const Spinner = ({ size = 24 }) => (
  <div
    style={{
      width: size,
      height: size,
      border: "2.5px solid #e5e7eb",
      borderTop: `2.5px solid ${PRIMARY}`,
      borderRadius: "50%",
      animation: "attendanceSpin 0.7s linear infinite",
    }}
  />
);

const StatCard = ({ label, value, icon, tone, sub }) => (
  <div style={{ ...cardStyle, padding: 18 }}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12,
      }}
    >
      <IconChip tone={tone} size={34}>
        <Icon d={icon} size={16} color={COLORS[tone].text} />
      </IconChip>
    </div>
    <div
      style={{
        fontSize: 22,
        fontWeight: 700,
        color: "#1a1d29",
        fontFamily: mono,
        lineHeight: 1,
        marginBottom: 4,
      }}
    >
      {value}
    </div>
    <div
      style={{
        fontSize: 12.5,
        fontWeight: 600,
        color: "#374151",
        marginBottom: 2,
      }}
    >
      {label}
    </div>
    <div style={{ fontSize: 11, color: "#9ca3af" }}>{sub}</div>
  </div>
);

// ─── Constants ──────────────────────────────────────────────────────────────
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
].map((label, i) => ({ value: i + 1, label }));

const formatHours = (hours) => {
  const totalMinutes = Math.round(Number(hours || 0) * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
};

const getStatusTone = (status) => {
  switch (status) {
    case "present":
      return "green";
    case "absent":
      return "red";
    case "half-day":
      return "amber";
    case "on-leave":
      return "blue";
    case "weekly-off":
      return "slate";
    case "holiday":
    case "public-holiday":
      return "purple";
    case "combo-off":
      return "amber";
    case "upcoming":
      return "slate";
    default:
      return "slate";
  }
};

const getStatusLabel = (status) => {
  switch (status) {
    case "present":
      return "Present";
    case "absent":
      return "Absent";
    case "half-day":
      return "Half Day";
    case "on-leave":
      return "On Leave";
    case "weekly-off":
      return "Weekly Off";
    case "holiday":
    case "public-holiday":
      return "Holiday";
    case "combo-off":
      return "Combo Off";
    case "upcoming":
      return "Upcoming";
    case "not-joined":
      return "Not Joined";
    default:
      return status || "—";
  }
};

// ─── Main Component ─────────────────────────────────────────────────────────
const AttendanceReport = () => {
  const navigate = useNavigate();
  const currentDate = new Date();

  // Mode: "bulk" | "individual"
  const [viewMode, setViewMode] = useState("bulk");

  // Date filters: standard month/year vs custom range
  const [filterMode, setFilterMode] = useState("month_year"); // "month_year" | "custom_range"
  const [month, setMonth] = useState(currentDate.getMonth() + 1);
  const [year, setYear] = useState(currentDate.getFullYear());
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Entity filters
  const [department, setDepartment] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Loaded metadata
  const [departments, setDepartments] = useState([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(false);
  const [allEmployees, setAllEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);

  // Report state
  const [report, setReport] = useState([]);
  const [serverSummary, setServerSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Export states
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Generate selectable years: current year - 8 to current year + 2
  const years = useMemo(() => {
    const curY = currentDate.getFullYear();
    const arr = [];
    for (let y = curY + 2; y >= curY - 8; y--) {
      arr.push(y);
    }
    return arr;
  }, []);

  // ─── Load departments & employees on mount ───────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setDepartmentsLoading(true);
        const res = await DepartmentsApi.getAll(true);
        if (!cancelled && res?.success) {
          setDepartments(res.departments || []);
        }
      } catch (err) {
        console.error("Failed to load departments:", err);
      } finally {
        if (!cancelled) setDepartmentsLoading(false);
      }
    })();

    (async () => {
      try {
        setEmployeesLoading(true);
        const res = await EmployeesApi.getAllEmployees();
        if (!cancelled && res?.success) {
          setAllEmployees(res.employees || []);
        }
      } catch (err) {
        console.error("Failed to load employees:", err);
      } finally {
        if (!cancelled) setEmployeesLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // ─── Fetch report ─────────────────────────────────────────────────────────
  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};

      if (filterMode === "custom_range" && startDate && endDate) {
        params.startDate = startDate;
        params.endDate = endDate;
      } else {
        params.month = month;
        params.year = year;
      }

      if (department.trim()) params.department = department.trim();
      if (employeeId.trim()) params.employeeId = employeeId.trim();

      // Include date-wise breakdown automatically if individual mode or specific employee selected
      if (viewMode === "individual" || employeeId.trim()) {
        params.includeDateWise = "true";
      }

      const response = await AttendanceReportApi.getAttendanceReport(params);

      if (response?.success) {
        setReport(response.report || []);
        setServerSummary(response.summary || null);
      } else {
        setReport([]);
        setServerSummary(null);
        setError(response?.message || "Failed to load attendance report.");
      }
    } catch (err) {
      console.error("Attendance report error:", err);
      setReport([]);
      setServerSummary(null);
      setError(err?.message || "Something went wrong while loading attendance report.");
    } finally {
      setLoading(false);
    }
  }, [filterMode, month, year, startDate, endDate, department, employeeId, viewMode]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  // ─── Filtered reports for search query ────────────────────────────────────
  const filteredReport = useMemo(() => {
    if (!searchQuery.trim()) return report;
    const q = searchQuery.toLowerCase().trim();
    return report.filter((item) => {
      const emp = item.employee || {};
      const name = (emp.name || "").toLowerCase();
      const empCode = (emp.employeeId || "").toLowerCase();
      const dept = (emp.department || "").toLowerCase();
      return name.includes(q) || empCode.includes(q) || dept.includes(q);
    });
  }, [report, searchQuery]);

  // ─── Selected employee for individual view ────────────────────────────────
  const selectedEmployeeReport = useMemo(() => {
    if (viewMode !== "individual") return null;
    if (employeeId) {
      return report.find((r) => (r.employee?._id || r.employee?.id) === employeeId) || report[0] || null;
    }
    return report[0] || null;
  }, [report, viewMode, employeeId]);

  // ─── Summary Calculation (Aggregated from Report or Server) ───────────────
  const summary = useMemo(() => {
    if (viewMode === "individual" && selectedEmployeeReport) {
      const s = selectedEmployeeReport.stats || {};
      return {
        totalEmployees: 1,
        workingDays: Number(s.workingDays || 0),
        present: Number(s.present || 0),
        absent: Number(s.absent || 0),
        halfDay: Number(s.halfDay || 0),
        onLeave: Number(s.onLeave || 0),
        weeklyOff: Number(s.weeklyOff || 0),
        publicHoliday: Number(s.publicHoliday || 0),
        comboOff: Number(s.comboOff || 0),
        lateCount: Number(s.lateCount || 0),
        totalWorkHours: Number(s.totalWorkHours || 0),
        avgAttendancePercentage: s.attendancePercentage || "0.0",
      };
    }

    if (serverSummary) {
      return serverSummary;
    }

    return report.reduce(
      (acc, item) => {
        const s = item.stats || {};
        acc.workingDays += Number(s.workingDays || 0);
        acc.present += Number(s.present || 0);
        acc.absent += Number(s.absent || 0);
        acc.halfDay += Number(s.halfDay || 0);
        acc.onLeave += Number(s.onLeave || 0);
        acc.weeklyOff += Number(s.weeklyOff || 0);
        acc.publicHoliday += Number(s.publicHoliday || 0);
        acc.comboOff += Number(s.comboOff || 0);
        acc.lateCount += Number(s.lateCount || 0);
        acc.totalWorkHours += Number(s.totalWorkHours || 0);
        return acc;
      },
      {
        totalEmployees: report.length,
        workingDays: 0,
        present: 0,
        absent: 0,
        halfDay: 0,
        onLeave: 0,
        weeklyOff: 0,
        publicHoliday: 0,
        comboOff: 0,
        lateCount: 0,
        totalWorkHours: 0,
        avgAttendancePercentage: "0.0",
      }
    );
  }, [report, serverSummary, viewMode, selectedEmployeeReport]);

  const selectedMonthName =
    MONTHS.find((m) => m.value === Number(month))?.label || "";

  const periodLabel = useMemo(() => {
    if (filterMode === "custom_range" && startDate && endDate) {
      return `${startDate} to ${endDate}`;
    }
    return `${selectedMonthName} ${year}`;
  }, [filterMode, startDate, endDate, selectedMonthName, year]);

  const hasActiveFilters =
    department.trim() !== "" ||
    employeeId.trim() !== "" ||
    filterMode === "custom_range" ||
    Number(month) !== currentDate.getMonth() + 1 ||
    Number(year) !== currentDate.getFullYear() ||
    searchQuery.trim() !== "";

  const resetFilters = () => {
    setFilterMode("month_year");
    setMonth(currentDate.getMonth() + 1);
    setYear(currentDate.getFullYear());
    setStartDate("");
    setEndDate("");
    setDepartment("");
    setEmployeeId("");
    setSearchQuery("");
  };

  // ─── Select Employee and switch to individual view ─────────────────────────
  const handleViewEmployeeDetail = (targetEmpId) => {
    setEmployeeId(targetEmpId);
    setViewMode("individual");
  };

  // ─── Excel Export Handler ──────────────────────────────────────────────────
  const handleExportExcel = async () => {
    try {
      setExportingExcel(true);
      setError("");

      if (viewMode === "individual" && selectedEmployeeReport) {
        // Export individual date-wise details
        const emp = selectedEmployeeReport.employee || {};
        const dateWise = selectedEmployeeReport.dateWise || [];

        if (dateWise.length > 0) {
          const rows = dateWise.map((d) => ({
            Date: d.formattedDate || d.dateStr,
            Day: d.dayName,
            Status: getStatusLabel(d.status),
            "Check In": d.checkIn || "—",
            "Check Out": d.checkOut || "—",
            "Late By (Mins)": d.lateBy || 0,
            "Work Hours": d.workHours || 0,
            Notes: d.notes || "",
          }));

          const wb = new ExcelJS.Workbook();
          const ws = wb.addWorksheet("Attendance");
          const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
          if (headers.length > 0) {
            ws.addRow(headers);
            rows.forEach((r) => ws.addRow(headers.map((h) => r[h] ?? "")));
          }
          const buffer = await wb.xlsx.writeBuffer();
          const blob = new Blob([buffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          const safeEmpId = emp.employeeId || emp.name || "Employee";
          a.href = url;
          a.download = `Attendance_${safeEmpId}_${month}_${year}.xlsx`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        } else {
          // Fallback to API export
          await AttendanceReportApi.exportMonthlyAttendance({
            month,
            year,
            department,
            employeeId: emp._id || emp.id,
            format: "xlsx",
          });
        }
      } else {
        // Bulk Export: try server-side ExcelJS first, fallback to client XLSX
        try {
          await AttendanceReportApi.exportMonthlyAttendance({
            month,
            year,
            department,
            format: "xlsx",
          });
        } catch (apiErr) {
          console.warn("Server-side excel export failed, falling back to client-side:", apiErr);
          const rows = report.map((item) => {
            const emp = item.employee || {};
            const stats = item.stats || {};
            const row = {
              "Employee ID": emp.employeeId || "—",
              "Employee Name": emp.name || "—",
              Department: emp.department || "—",
              Designation: emp.designation || "—",
              "Working Days": stats.workingDays ?? 0,
              Present: stats.present ?? 0,
              Absent: stats.absent ?? 0,
              "Half Day": stats.halfDay ?? 0,
              "On Leave": stats.onLeave ?? 0,
              "Weekly Off": stats.weeklyOff ?? 0,
              "Public Holiday": stats.publicHoliday ?? 0,
              "Combo Off": stats.comboOff ?? 0,
              "Late Count": stats.lateCount ?? 0,
              "Total Work Hours": stats.totalWorkHours ?? 0,
              "Attendance %": `${stats.attendancePercentage ?? 0}%`,
            };
            (item.dateWise || []).forEach((d, idx) => {
              const dk = d.dateStr ? String(d.dateStr).slice(-2) : String(idx + 1).padStart(2, "0");
              row[dk] = getDayCode(d.status);
            });
            return row;
          });

          const baseCols = [
            "Employee ID", "Employee Name", "Department", "Designation",
            "Working Days", "Present", "Absent", "Half Day", "On Leave",
            "Weekly Off", "Public Holiday", "Combo Off", "Late Count",
            "Total Work Hours", "Attendance %",
          ];
          const dayCols = (report[0]?.dateWise || []).map((d, idx) =>
            d.dateStr ? String(d.dateStr).slice(-2) : String(idx + 1).padStart(2, "0")
          );
          const allHeaders = [...baseCols, ...dayCols];
          const wb = new ExcelJS.Workbook();
          const ws = wb.addWorksheet("Attendance Report");
          ws.addRow(allHeaders);
          rows.forEach((r) => ws.addRow(allHeaders.map((h) => r[h] ?? "")));
          const buffer = await wb.xlsx.writeBuffer();
          const blob = new Blob([buffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `Attendance_Report_${month}_${year}.xlsx`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        }
      }
    } catch (err) {
      console.error("Excel export failed:", err);
      setError(err?.message || "Failed to export Excel report.");
    } finally {
      setExportingExcel(false);
    }
  };

  const getDayCode = (status) => {
    const s = String(status || "").toLowerCase();
    if (s === "present") return "P";
    if (s === "absent") return "A";
    if (s === "half-day") return "H";
    if (s === "on-leave") return "L";
    if (s === "weekly-off") return "W";
    if (s === "public-holiday") return "PH";
    if (s === "combo-off") return "C";
    return "-";
  };

  const drawDayBoxesStrip = (doc, dateWise, startX, startY, availWidth, { showDayHeader = true, boxH = 14 } = {}) => {
    const days = Array.isArray(dateWise) ? dateWise : [];
    const count = days.length || new Date(year, month, 0).getDate();
    const gap = 2;
    const boxW = Math.min(24, (availWidth - (count - 1) * gap) / count);
    let curY = startY;

    if (showDayHeader) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      for (let i = 0; i < count; i++) {
        const bx = startX + i * (boxW + gap);
        const dayNum = days[i]?.dateStr
          ? String(days[i].dateStr).slice(-2)
          : String(i + 1).padStart(2, "0");
        doc.text(dayNum, bx + boxW / 2, curY + 7, { align: "center" });
      }
      curY += 10;
    }

    for (let i = 0; i < count; i++) {
      const bx = startX + i * (boxW + gap);
      const code = days[i] ? getDayCode(days[i].status) : "-";

      if (code === "P") {
        // Smooth green rounded box (no harsh half-half split)
        doc.setFillColor(22, 163, 74);
        doc.setDrawColor(21, 128, 61);
        doc.roundedRect(bx, curY, boxW, boxH, 2.5, 2.5, "FD");
        doc.setTextColor(255, 255, 255);
      } else if (code === "A") {
        // Smooth red rounded box (no harsh half-half split)
        doc.setFillColor(220, 38, 38);
        doc.setDrawColor(185, 28, 28);
        doc.roundedRect(bx, curY, boxW, boxH, 2.5, 2.5, "FD");
        doc.setTextColor(255, 255, 255);
      } else if (code === "H") {
        doc.setFillColor(254, 243, 199);
        doc.roundedRect(bx, curY, boxW, boxH, 2.5, 2.5, "F");
        doc.setTextColor(0, 0, 0);
      } else if (code === "L") {
        doc.setFillColor(219, 234, 254);
        doc.roundedRect(bx, curY, boxW, boxH, 2.5, 2.5, "F");
        doc.setTextColor(0, 0, 0);
      } else if (code === "PH") {
        doc.setFillColor(243, 232, 255);
        doc.roundedRect(bx, curY, boxW, boxH, 2.5, 2.5, "F");
        doc.setTextColor(0, 0, 0);
      } else if (code === "C") {
        doc.setFillColor(204, 251, 241);
        doc.roundedRect(bx, curY, boxW, boxH, 2.5, 2.5, "F");
        doc.setTextColor(0, 0, 0);
      } else if (code === "W") {
        doc.setFillColor(226, 232, 240);
        doc.roundedRect(bx, curY, boxW, boxH, 2.5, 2.5, "F");
        doc.setTextColor(0, 0, 0);
      } else {
        doc.setFillColor(241, 245, 249);
        doc.roundedRect(bx, curY, boxW, boxH, 2.5, 2.5, "F");
        doc.setTextColor(0, 0, 0);
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(code.length > 1 ? 5.8 : 7);
      doc.text(code, bx + boxW / 2, curY + boxH * 0.68, { align: "center" });
    }

    return curY + boxH;
  };

  // ─── PDF Export Handler ───────────────────────────────────────────────────
  const handleExportPdf = async () => {
    try {
      setExportingPdf(true);
      setError("");

      if (viewMode === "individual" && selectedEmployeeReport) {
        // ── Individual PDF ─────────────────────────────────────────────
        const emp = selectedEmployeeReport.employee || {};
        const stats = selectedEmployeeReport.stats || {};
        const dateWise = selectedEmployeeReport.dateWise || [];

        const doc = new jsPDF({
          orientation: "portrait",
          unit: "pt",
          format: "a4",
        });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        let y = 36;

        // Header Banner
        doc.setFillColor(37, 99, 235);
        doc.rect(36, y, pageWidth - 72, 48, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(255, 255, 255);
        doc.text("SCAIL HRMS - Employee Attendance Report", 48, y + 26);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text(`Period: ${periodLabel}`, 48, y + 40);
        y += 62;

        // Employee Info Box
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(36, y, pageWidth - 72, 54, 4, 4, "FD");

        doc.setTextColor(26, 29, 41);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text(emp.name || "Employee Name", 48, y + 20);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(100, 116, 139);
        doc.text(
          `ID: ${emp.employeeId || "—"}  |  Dept: ${emp.department || "—"}  |  Designation: ${emp.designation || "—"}`,
          48,
          y + 36
        );

        y += 68;

        // Summary Statistics Row
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(26, 29, 41);
        doc.text("Monthly Attendance Summary", 36, y);
        y += 12;

        const summaryItems = [
          { label: "Working Days", val: String(stats.workingDays ?? 0) },
          { label: "Present", val: String(stats.present ?? 0) },
          { label: "Absent", val: String(stats.absent ?? 0) },
          { label: "Half Day", val: String(stats.halfDay ?? 0) },
          { label: "On Leave", val: String(stats.onLeave ?? 0) },
          { label: "Weekly Off", val: String(stats.weeklyOff ?? 0) },
          { label: "Late Arrivals", val: String(stats.lateCount ?? 0) },
          { label: "Att. %", val: `${stats.attendancePercentage ?? 0}%` },
        ];

        const boxWidth = (pageWidth - 72 - 7 * 6) / 8;
        summaryItems.forEach((item, idx) => {
          const bx = 36 + idx * (boxWidth + 6);
          doc.setFillColor(241, 245, 249);
          doc.roundedRect(bx, y, boxWidth, 38, 3, 3, "F");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(11);
          doc.setTextColor(37, 99, 235);
          doc.text(item.val, bx + boxWidth / 2, y + 17, { align: "center" });
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text(item.label, bx + boxWidth / 2, y + 30, { align: "center" });
        });

        y += 50;

        // Compact Day-Wise Visualization Strip (1–31)
        if (dateWise.length > 0) {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9.5);
          doc.setTextColor(26, 29, 41);
          doc.text("Day-Wise Attendance Strip (P=Present, A=Absent, H=Half, L=Leave, W=Off, PH=Holiday)", 36, y);
          y += 8;
          y = drawDayBoxesStrip(doc, dateWise, 36, y, pageWidth - 72, {
            showDayHeader: true,
            boxH: 13,
          });
          y += 14;
        }

        // Date-wise Table
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(26, 29, 41);
        doc.text("Daily Attendance Breakdown", 36, y);
        y += 10;

        const cols = [
          { name: "Date", w: 75 },
          { name: "Day", w: 45 },
          { name: "Status", w: 75 },
          { name: "Check In", w: 65 },
          { name: "Check Out", w: 65 },
          { name: "Late By", w: 55 },
          { name: "Work Hours", w: 65 },
          { name: "Notes", w: 80 },
        ];

        // Draw Table Header
        const drawHeader = (currY) => {
          doc.setFillColor(37, 99, 235);
          doc.rect(36, currY, pageWidth - 72, 20, "F");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(8);
          doc.setTextColor(255, 255, 255);
          let cx = 40;
          cols.forEach((col) => {
            doc.text(col.name, cx, currY + 13);
            cx += col.w;
          });
          return currY + 20;
        };

        y = drawHeader(y);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);

        dateWise.forEach((d, idx) => {
          if (y + 18 > pageHeight - 36) {
            doc.addPage();
            y = 36;
            y = drawHeader(y);
          }

          if (idx % 2 === 1) {
            doc.setFillColor(248, 250, 252);
            doc.rect(36, y, pageWidth - 72, 18, "F");
          }

          doc.setTextColor(26, 29, 41);
          let cx = 40;

          // Date
          doc.text(d.formattedDate || d.dateStr || "—", cx, y + 12);
          cx += cols[0].w;

          // Day
          doc.text(d.dayName || "—", cx, y + 12);
          cx += cols[1].w;

          // Status with color
          const statusLbl = getStatusLabel(d.status);
          if (d.status === "present") doc.setTextColor(21, 128, 61);
          else if (d.status === "absent") doc.setTextColor(220, 38, 38);
          else if (d.status === "half-day") doc.setTextColor(202, 138, 4);
          else if (d.status === "on-leave") doc.setTextColor(37, 99, 235);
          else doc.setTextColor(100, 116, 139);

          doc.setFont("helvetica", "bold");
          doc.text(statusLbl, cx, y + 12);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(26, 29, 41);
          cx += cols[2].w;

          // Check In
          doc.text(d.checkIn || "—", cx, y + 12);
          cx += cols[3].w;

          // Check Out
          doc.text(d.checkOut || "—", cx, y + 12);
          cx += cols[4].w;

          // Late By
          doc.text(d.lateBy ? `${d.lateBy}m` : "—", cx, y + 12);
          cx += cols[5].w;

          // Work Hours
          doc.text(d.workHours ? formatHours(d.workHours) : "0h 00m", cx, y + 12);
          cx += cols[6].w;

          // Notes
          const noteStr = (d.notes || d.leaveType || d.holidayName || "—").slice(0, 18);
          doc.text(noteStr, cx, y + 12);

          y += 18;
        });

        // Footer with generation timestamp
        doc.setFontSize(7.5);
        doc.setTextColor(156, 163, 175);
        doc.text(
          `Generated by SCAIL HRMS on ${new Date().toLocaleString()}`,
          36,
          pageHeight - 20
        );

        doc.save(`SCAIL_HRMS_Attendance_${emp.employeeId || emp.name}_${month}_${year}.pdf`);
      } else {
        // ── Bulk PDF (Landscape — all employees together with day-wise boxes) ──
        let bulkReport = report;
        if (bulkReport.length > 0 && !Array.isArray(bulkReport[0]?.dateWise)) {
          try {
            const params = { includeDateWise: "true" };
            if (filterMode === "monthly") {
              params.month = month;
              params.year = year;
            } else {
              params.startDate = startDate;
              params.endDate = endDate;
            }
            if (department.trim()) params.department = department.trim();
            if (employeeId.trim()) params.employeeId = employeeId.trim();
            const fullRes = await AttendanceReportApi.getAttendanceReport(params);
            if (fullRes?.success && Array.isArray(fullRes.report)) {
              bulkReport = fullRes.report;
            }
          } catch (e) {
            console.warn("Could not hydrate dateWise for bulk PDF:", e);
          }
        }

        const doc = new jsPDF({
          orientation: "landscape",
          unit: "pt",
          format: "a4",
        });

        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        let y = 30;

        // Title Header
        doc.setFillColor(37, 99, 235);
        doc.rect(36, y, pageWidth - 72, 42, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(15);
        doc.setTextColor(255, 255, 255);
        doc.text("SCAIL HRMS - Monthly Attendance Report", 48, y + 23);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.text(
          `Period: ${periodLabel}  |  Department: ${department ? (departments.find((d) => d._id === department)?.name || department) : "All Departments"}  |  Total Employees: ${bulkReport.length}`,
          48,
          y + 36
        );

        y += 48;

        // Summary Metric Strip + Legend
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(36, y, pageWidth - 72, 34, 4, 4, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(37, 99, 235);

        const summaryText = `Working Days: ${summary.workingDays ?? 0}   |   Present: ${summary.present ?? 0}   |   Absent: ${summary.absent ?? 0}   |   Half Day: ${summary.halfDay ?? 0}   |   On Leave: ${summary.onLeave ?? 0}   |   Weekly Off: ${summary.weeklyOff ?? 0}   |   Late: ${summary.lateCount ?? 0}   |   Hours: ${formatHours(summary.totalWorkHours)}`;
        doc.text(summaryText, pageWidth / 2, y + 14, { align: "center" });

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(71, 85, 105);
        doc.text(
          "Day Boxes: P = Present (Green)   |   A = Absent (Red)   |   H = Half Day   |   L = On Leave   |   W = Weekly Off   |   PH = Holiday   |   C = Combo Off   |   - = Future / Pre-Joining",
          pageWidth / 2,
          y + 27,
          { align: "center" }
        );
        y += 40;

        // Bulk Columns
        const bCols = [
          { name: "Emp ID", w: 60 },
          { name: "Employee Name", w: 140 },
          { name: "Department", w: 90 },
          { name: "Working Days", w: 65 },
          { name: "Present", w: 50 },
          { name: "Absent", w: 50 },
          { name: "Half Day", w: 50 },
          { name: "On Leave", w: 55 },
          { name: "Weekly Off", w: 60 },
          { name: "Late", w: 45 },
          { name: "Work Hours", w: 65 },
          { name: "Att. %", w: 50 },
        ];

        const drawBulkHeader = (currY) => {
          doc.setFillColor(37, 99, 235);
          doc.rect(36, currY, pageWidth - 72, 20, "F");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(8);
          doc.setTextColor(255, 255, 255);
          let cx = 40;
          bCols.forEach((col) => {
            doc.text(col.name, cx, currY + 13);
            cx += col.w;
          });
          // Day numbers header row (01..31) right under summary header
          const headerDays = bulkReport[0]?.dateWise || [];
          const count = headerDays.length || new Date(year, month, 0).getDate();
          const avail = pageWidth - 72;
          const gap = 2;
          const boxW = Math.min(24, (avail - (count - 1) * gap) / count);
          doc.setFillColor(241, 245, 249);
          doc.rect(36, currY + 20, avail, 12, "F");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(6.5);
          doc.setTextColor(71, 85, 105);
          for (let i = 0; i < count; i++) {
            const bx = 36 + i * (boxW + gap);
            const dayNum = headerDays[i]?.dateStr
              ? String(headerDays[i].dateStr).slice(-2)
              : String(i + 1).padStart(2, "0");
            doc.text(dayNum, bx + boxW / 2, currY + 28, { align: "center" });
          }
          return currY + 34;
        };

        y = drawBulkHeader(y);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);

        bulkReport.forEach((item, idx) => {
          const hasDays = Array.isArray(item.dateWise) && item.dateWise.length > 0;
          const rowHeight = hasDays ? 36 : 18;
          if (y + rowHeight > pageHeight - 28) {
            doc.addPage();
            y = 30;
            y = drawBulkHeader(y);
          }

          if (idx % 2 === 1) {
            doc.setFillColor(248, 250, 252);
            doc.rect(36, y, pageWidth - 72, rowHeight - 2, "F");
          }

          doc.setTextColor(26, 29, 41);
          const emp = item.employee || {};
          const stats = item.stats || {};
          let cx = 40;

          // Emp ID
          doc.text(emp.employeeId || "—", cx, y + 12);
          cx += bCols[0].w;

          // Name
          doc.setFont("helvetica", "bold");
          doc.text((emp.name || "—").slice(0, 26), cx, y + 12);
          doc.setFont("helvetica", "normal");
          cx += bCols[1].w;

          // Department
          doc.text((emp.department || "—").slice(0, 16), cx, y + 12);
          cx += bCols[2].w;

          // Working Days
          doc.text(String(stats.workingDays ?? 0), cx, y + 12);
          cx += bCols[3].w;

          // Present
          doc.setTextColor(21, 128, 61);
          doc.text(String(stats.present ?? 0), cx, y + 12);
          cx += bCols[4].w;

          // Absent
          doc.setTextColor(220, 38, 38);
          doc.text(String(stats.absent ?? 0), cx, y + 12);
          cx += bCols[5].w;

          // Half Day
          doc.setTextColor(202, 138, 4);
          doc.text(String(stats.halfDay ?? 0), cx, y + 12);
          cx += bCols[6].w;

          // Leave
          doc.setTextColor(37, 99, 235);
          doc.text(String(stats.onLeave ?? 0), cx, y + 12);
          cx += bCols[7].w;

          // Weekly Off
          doc.setTextColor(100, 116, 139);
          doc.text(String(stats.weeklyOff ?? 0), cx, y + 12);
          cx += bCols[8].w;

          // Late
          doc.setTextColor(202, 138, 4);
          doc.text(String(stats.lateCount ?? 0), cx, y + 12);
          cx += bCols[9].w;

          // Work Hours
          doc.setTextColor(26, 29, 41);
          doc.text(formatHours(stats.totalWorkHours), cx, y + 12);
          cx += bCols[10].w;

          // Att. %
          doc.setFont("helvetica", "bold");
          doc.setTextColor(37, 99, 235);
          doc.text(`${stats.attendancePercentage ?? 0}%`, cx, y + 12);
          doc.setFont("helvetica", "normal");

          if (hasDays) {
            drawDayBoxesStrip(doc, item.dateWise, 36, y + 16, pageWidth - 72, {
              showDayHeader: false,
              boxH: 13,
            });
          }

          y += rowHeight;
        });

        doc.setFontSize(7.5);
        doc.setTextColor(156, 163, 175);
        doc.text(
          `Generated by SCAIL HRMS on ${new Date().toLocaleString()}`,
          36,
          pageHeight - 16
        );

        doc.save(`SCAIL_HRMS_Attendance_Report_${month}_${year}.pdf`);
      }
    } catch (err) {
      console.error("PDF export failed:", err);
      setError(err?.message || "Failed to generate PDF report.");
    } finally {
      setExportingPdf(false);
    }
  };

  // ─── Metrics Grid Config ──────────────────────────────────────────────────
  const metrics = [
    {
      label: "Working Days",
      value: summary.workingDays ?? 0,
      icon: Icons.calendar,
      tone: "slate",
      sub: "Workable days in period",
    },
    {
      label: "Present",
      value: summary.present ?? 0,
      icon: Icons.check,
      tone: "green",
      sub: "Days attended",
    },
    {
      label: "Absent",
      value: summary.absent ?? 0,
      icon: Icons.x,
      tone: "red",
      sub: "Unexcused absences",
    },
    {
      label: "Half Day",
      value: summary.halfDay ?? 0,
      icon: Icons.half,
      tone: "amber",
      sub: "Half-day shifts",
    },
    {
      label: "On Leave",
      value: summary.onLeave ?? 0,
      icon: Icons.leave,
      tone: "blue",
      sub: "Approved leave days",
    },
    {
      label: "Weekly Off",
      value: summary.weeklyOff ?? 0,
      icon: Icons.clock,
      tone: "purple",
      sub: "Scheduled weekend offs",
    },
    {
      label: "Late Arrivals",
      value: summary.lateCount ?? 0,
      icon: Icons.clock,
      tone: "amber",
      sub: "Punched after shift start",
    },
    {
      label: "Total Work Hours",
      value: formatHours(summary.totalWorkHours),
      icon: Icons.hourglass,
      tone: "slate",
      sub: "Cumulative tracked time",
    },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: PAGE_BG,
        fontFamily: font,
        color: "#1a1d29",
      }}
    >
      <style>{`
        @keyframes attendanceSpin { to { transform: rotate(360deg); } }
        .att-row-hover { transition: background 0.12s ease; }
        .att-row-hover:hover { background: #fafbfc; }
        .mode-tab-btn {
          transition: all 0.15s ease;
          border: none;
          background: none;
          cursor: pointer;
          font-family: ${font};
        }
      `}</style>

      {/* ── Sticky Top Bar ──────────────────────────────────────────────── */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          background: PAGE_BG,
          padding: "12px 12px 0",
        }}
      >
        <div
          style={{
            background: CARD_BG,
            border: "0.5px solid #f3f4f6",
            borderRadius: 14,
            boxShadow:
              "0 1px 3px rgba(15,23,42,0.04), 0 8px 24px rgba(15,23,42,0.04)",
          }}
        >
          <div
            style={{
              padding: "12px 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            {/* Title & Mode Switcher */}
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <IconChip tone="blue" size={32}>
                <Icon d={Icons.calendar} size={16} color={COLORS.blue.text} />
              </IconChip>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 15, fontWeight: 700, color: "#1a1d29" }}>
                    Attendance Reports
                  </span>
                  <div
                    style={{
                      display: "inline-flex",
                      background: "#f1f5f9",
                      padding: "2px 3px",
                      borderRadius: 8,
                      gap: 2,
                    }}
                  >
                    <button
                      className="mode-tab-btn"
                      onClick={() => setViewMode("bulk")}
                      style={{
                        padding: "4px 10px",
                        fontSize: 11.5,
                        fontWeight: 600,
                        borderRadius: 6,
                        background: viewMode === "bulk" ? CARD_BG : "transparent",
                        color: viewMode === "bulk" ? PRIMARY : "#64748b",
                        boxShadow:
                          viewMode === "bulk"
                            ? "0 1px 2px rgba(0,0,0,0.06)"
                            : "none",
                      }}
                    >
                      Bulk Report
                    </button>
                    <button
                      className="mode-tab-btn"
                      onClick={() => setViewMode("individual")}
                      style={{
                        padding: "4px 10px",
                        fontSize: 11.5,
                        fontWeight: 600,
                        borderRadius: 6,
                        background: viewMode === "individual" ? CARD_BG : "transparent",
                        color: viewMode === "individual" ? PRIMARY : "#64748b",
                        boxShadow:
                          viewMode === "individual"
                            ? "0 1px 2px rgba(0,0,0,0.06)"
                            : "none",
                      }}
                    >
                      Individual Report
                    </button>
                  </div>
                </div>
                <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 2 }}>
                  {viewMode === "bulk"
                    ? `Consolidated attendance report across ${report.length} employee${report.length !== 1 ? "s" : ""}`
                    : `Individual date-wise attendance details for ${selectedEmployeeReport?.employee?.name || "selected employee"}`}
                </div>
              </div>
            </div>

            {/* Actions: Export PDF, Export Excel, Refresh */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <button
                style={{ ...btnGhost, opacity: exportingExcel ? 0.6 : 1 }}
                onClick={handleExportExcel}
                disabled={exportingExcel || loading}
                title="Export report as Excel spreadsheet"
              >
                {exportingExcel ? (
                  <Spinner size={12} />
                ) : (
                  <Icon d={Icons.fileSpreadsheet} size={14} color="#16a34a" />
                )}
                {exportingExcel ? "Exporting…" : "Export Excel"}
              </button>

              <button
                style={{ ...btnGhost, opacity: exportingPdf ? 0.6 : 1 }}
                onClick={handleExportPdf}
                disabled={exportingPdf || loading}
                title="Export formatted report as PDF"
              >
                {exportingPdf ? (
                  <Spinner size={12} />
                ) : (
                  <Icon d={Icons.fileText} size={14} color="#dc2626" />
                )}
                {exportingPdf ? "Generating…" : "Export PDF"}
              </button>

              <button
                style={{ ...btnGhost, opacity: loading ? 0.6 : 1 }}
                onClick={fetchReport}
                disabled={loading}
              >
                {loading ? <Spinner size={12} /> : <Icon d={Icons.refresh} size={12} />}
                {loading ? "Loading…" : "Refresh"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <main style={{ padding: "20px 12px 48px" }}>
        {/* ── Filters Section ─────────────────────────────────────────── */}
        <div style={{ ...cardStyle, padding: 18, marginBottom: 20 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Filter Period:
              </span>
              <button
                className="mode-tab-btn"
                onClick={() => setFilterMode("month_year")}
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  padding: "3px 8px",
                  borderRadius: 6,
                  background: filterMode === "month_year" ? COLORS.blue.bg : "transparent",
                  color: filterMode === "month_year" ? PRIMARY : "#64748b",
                }}
              >
                Month & Year
              </button>
              <button
                className="mode-tab-btn"
                onClick={() => setFilterMode("custom_range")}
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  padding: "3px 8px",
                  borderRadius: 6,
                  background: filterMode === "custom_range" ? COLORS.blue.bg : "transparent",
                  color: filterMode === "custom_range" ? PRIMARY : "#64748b",
                }}
              >
                Custom Date Range
              </button>
            </div>

            {hasActiveFilters && (
              <button
                style={{ ...btnGhost, height: 26, padding: "0 8px", fontSize: 11 }}
                onClick={resetFilters}
              >
                Reset all filters
              </button>
            )}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 12,
              alignItems: "end",
            }}
          >
            {/* Standard Month/Year Filter */}
            {filterMode === "month_year" ? (
              <>
                <div>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#64748b", marginBottom: 5 }}>
                    Month
                  </label>
                  <select
                    value={month}
                    onChange={(e) => setMonth(Number(e.target.value))}
                    style={{ ...inputStyle, cursor: "pointer" }}
                  >
                    {MONTHS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#64748b", marginBottom: 5 }}>
                    Year
                  </label>
                  <select
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    style={{ ...inputStyle, cursor: "pointer" }}
                  >
                    {years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#64748b", marginBottom: 5 }}>
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#64748b", marginBottom: 5 }}>
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </>
            )}

            {/* Department Filter */}
            <div>
              <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#64748b", marginBottom: 5 }}>
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                style={{ ...inputStyle, cursor: "pointer" }}
                disabled={departmentsLoading}
              >
                <option value="">
                  {departmentsLoading ? "Loading departments…" : "All Departments"}
                </option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} {d.code ? `(${d.code})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Employee Filter */}
            <div>
              <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "#64748b", marginBottom: 5 }}>
                Employee
              </label>
              <select
                value={employeeId}
                onChange={(e) => {
                  const val = e.target.value;
                  setEmployeeId(val);
                  if (val) {
                    setViewMode("individual");
                  }
                }}
                style={{ ...inputStyle, cursor: "pointer" }}
                disabled={employeesLoading}
              >
                <option value="">
                  {employeesLoading ? "Loading employees…" : "All Employees"}
                </option>
                {allEmployees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.firstName} {emp.lastName} {emp.employeeId ? `(${emp.employeeId})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Badges row */}
          <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Badge tone="slate">
              <Icon d={Icons.calendar} size={10} color={COLORS.slate.text} />
              {periodLabel}
            </Badge>

            {department && (
              <Badge tone="blue">
                <Icon d={Icons.building} size={10} color={COLORS.blue.text} />
                {departments.find((d) => d._id === department)?.name || department}
              </Badge>
            )}

            {employeeId && (
              <Badge tone="green">
                <Icon d={Icons.user} size={10} color={COLORS.green.text} />
                {allEmployees.find((e) => e._id === employeeId)?.firstName || "Selected Employee"}
              </Badge>
            )}

            <Badge tone="purple">
              {viewMode === "bulk" ? "Mode: Bulk Overview" : "Mode: Individual Date-wise"}
            </Badge>
          </div>
        </div>

        {/* ── Error Banner ────────────────────────────────────────────── */}
        {error && (
          <div
            style={{
              ...cardStyle,
              padding: 14,
              marginBottom: 20,
              display: "flex",
              alignItems: "center",
              gap: 12,
              borderColor: COLORS.red.border,
              background: COLORS.red.bg,
            }}
          >
            <Icon d={Icons.alert} size={16} color={COLORS.red.text} />
            <span style={{ color: COLORS.red.text, fontSize: 12.5, flex: 1 }}>{error}</span>
            <button
              onClick={() => setError("")}
              style={{
                background: "none",
                border: "none",
                color: COLORS.red.text,
                cursor: "pointer",
                fontSize: 16,
              }}
            >
              ×
            </button>
          </div>
        )}

        {/* ── Summary Stat Cards ──────────────────────────────────────── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
            marginBottom: 22,
          }}
        >
          {metrics.map((m, idx) => (
            <StatCard key={idx} {...m} />
          ))}
        </div>

        {/* ── VIEW MODE A: BULK EMPLOYEES REPORT ──────────────────────── */}
        {viewMode === "bulk" && (
          <div style={{ ...cardStyle, overflow: "hidden", marginBottom: 20 }}>
            {/* Table Header & Search */}
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "0.5px solid #f3f4f6",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 15,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <IconChip tone="blue" size={32}>
                  <Icon d={Icons.users} size={15} color={COLORS.blue.text} />
                </IconChip>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#1a1d29" }}>
                    Bulk Employee Attendance Summary
                  </div>
                  <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 2 }}>
                    Showing {filteredReport.length} of {report.length} employee{report.length !== 1 ? "s" : ""} · {periodLabel}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ position: "relative", minWidth: 220 }}>
                  <input
                    type="text"
                    placeholder="Search employee or ID…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ ...inputStyle, paddingLeft: 30, height: 32, fontSize: 12 }}
                  />
                  <div style={{ position: "absolute", left: 10, top: 8, pointerEvents: "none" }}>
                    <Icon d={Icons.search} size={13} color="#9ca3af" />
                  </div>
                </div>
                <Badge tone="green" dot>
                  {summary.present} total present
                </Badge>
              </div>
            </div>

            {/* Table Content */}
            {loading ? (
              <div
                style={{
                  minHeight: 280,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexDirection: "column",
                  gap: 12,
                  color: "#6b7280",
                  fontSize: 13,
                }}
              >
                <Spinner size={28} />
                Loading attendance report…
              </div>
            ) : filteredReport.length === 0 ? (
              <div
                style={{
                  minHeight: 260,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexDirection: "column",
                  textAlign: "center",
                  padding: 30,
                }}
              >
                <IconChip tone="slate" size={48}>
                  <Icon d={Icons.inbox} size={22} color="#9ca3af" />
                </IconChip>
                <h3 style={{ margin: "14px 0 6px 0", fontSize: 15, fontWeight: 600, color: "#1a1d29" }}>
                  No attendance records found
                </h3>
                <p style={{ margin: 0, color: "#9ca3af", fontSize: 12.5 }}>
                  Try selecting another month, year, or department filter.
                </p>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1050 }}>
                  <thead>
                    <tr>
                      {[
                        "Employee",
                        "Department",
                        "Working Days",
                        "Present",
                        "Absent",
                        "Half Day",
                        "Leave",
                        "Weekly Off",
                        "Late",
                        "Work Hours",
                        "Att. %",
                        "Action",
                      ].map((heading) => (
                        <th
                          key={heading}
                          style={{
                            background: "#fafbfc",
                            padding: "11px 14px",
                            textAlign: "left",
                            fontSize: 11,
                            textTransform: "uppercase",
                            letterSpacing: "0.05em",
                            color: "#9ca3af",
                            fontWeight: 700,
                            borderBottom: "0.5px solid #f3f4f6",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReport.map((item) => {
                      const emp = item.employee || {};
                      const stats = item.stats || {};
                      const initials = emp.name
                        ? emp.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()
                        : "NA";

                      const targetEmpId = emp.id || emp._id || emp.employeeId;
                      const attPct = parseFloat(stats.attendancePercentage || 0);
                      const pctTone = attPct >= 90 ? "green" : attPct >= 75 ? "blue" : attPct >= 50 ? "amber" : "red";

                      return (
                        <tr
                          key={targetEmpId}
                          className="att-row-hover"
                          style={{ borderBottom: "0.5px solid #f3f4f6" }}
                        >
                          {/* Employee */}
                          <td style={{ padding: "12px 14px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <div
                                style={{
                                  width: 34,
                                  height: 34,
                                  minWidth: 34,
                                  borderRadius: "50%",
                                  background: COLORS.blue.bg,
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  fontSize: 11,
                                  fontWeight: 700,
                                  color: COLORS.blue.text,
                                }}
                              >
                                {initials}
                              </div>
                              <div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: "#1a1d29" }}>
                                  {emp.name || "—"}
                                </div>
                                <div style={{ fontSize: 11, color: "#9ca3af", fontFamily: mono, marginTop: 2 }}>
                                  {emp.employeeId || "—"}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Department */}
                          <td style={{ padding: "12px 14px" }}>
                            <Badge tone="slate">
                              <Icon d={Icons.building} size={10} color={COLORS.slate.text} />
                              {emp.department || "—"}
                            </Badge>
                          </td>

                          {/* Working Days */}
                          <td style={{ padding: "12px 14px", fontWeight: 600, fontFamily: mono, fontSize: 13, color: "#374151" }}>
                            {stats.workingDays ?? 0}
                          </td>

                          {/* Present */}
                          <td style={{ padding: "12px 14px" }}>
                            <span style={{ color: COLORS.green.text, fontWeight: 700, fontSize: 13, fontFamily: mono }}>
                              {stats.present ?? 0}
                            </span>
                          </td>

                          {/* Absent */}
                          <td style={{ padding: "12px 14px" }}>
                            <span style={{ color: COLORS.red.text, fontWeight: 700, fontSize: 13, fontFamily: mono }}>
                              {stats.absent ?? 0}
                            </span>
                          </td>

                          {/* Half Day */}
                          <td style={{ padding: "12px 14px" }}>
                            <span style={{ color: COLORS.amber.text, fontWeight: 700, fontSize: 13, fontFamily: mono }}>
                              {stats.halfDay ?? 0}
                            </span>
                          </td>

                          {/* Leave */}
                          <td style={{ padding: "12px 14px" }}>
                            <span style={{ color: COLORS.blue.text, fontWeight: 700, fontSize: 13, fontFamily: mono }}>
                              {stats.onLeave ?? 0}
                            </span>
                          </td>

                          {/* Weekly Off */}
                          <td style={{ padding: "12px 14px" }}>
                            <span style={{ color: COLORS.purple.text, fontWeight: 700, fontSize: 13, fontFamily: mono }}>
                              {stats.weeklyOff ?? 0}
                            </span>
                          </td>

                          {/* Late */}
                          <td style={{ padding: "12px 14px" }}>
                            <span style={{ color: COLORS.amber.text, fontWeight: 700, fontSize: 13, fontFamily: mono }}>
                              {stats.lateCount ?? 0}
                            </span>
                          </td>

                          {/* Work Hours */}
                          <td style={{ padding: "12px 14px", fontSize: 12.5, fontWeight: 600, color: "#1a1d29", fontFamily: mono, whiteSpace: "nowrap" }}>
                            {formatHours(stats.totalWorkHours)}
                          </td>

                          {/* Attendance % */}
                          <td style={{ padding: "12px 14px" }}>
                            <Badge tone={pctTone}>
                              {stats.attendancePercentage ?? "0.0"}%
                            </Badge>
                          </td>

                          {/* Action */}
                          <td style={{ padding: "12px 14px" }}>
                            <button
                              style={{
                                ...btnGhost,
                                height: 28,
                                padding: "0 10px",
                                fontSize: 11.5,
                                color: PRIMARY,
                                borderColor: COLORS.blue.border,
                              }}
                              onClick={() => handleViewEmployeeDetail(targetEmpId)}
                              title="View individual date-wise attendance details"
                            >
                              Date-wise
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── VIEW MODE B: INDIVIDUAL EMPLOYEE REPORT ─────────────────── */}
        {viewMode === "individual" && (
          <div>
            {/* Employee Profile & Switcher Banner */}
            <div style={{ ...cardStyle, padding: 18, marginBottom: 20 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      minWidth: 48,
                      borderRadius: "50%",
                      background: COLORS.blue.bg,
                      color: PRIMARY,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 16,
                      fontWeight: 700,
                    }}
                  >
                    {selectedEmployeeReport?.employee?.name
                      ? selectedEmployeeReport.employee.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()
                      : "EM"}
                  </div>

                  <div>
                    <div style={{ fontSize: 17, fontWeight: 700, color: "#1a1d29" }}>
                      {selectedEmployeeReport?.employee?.name || "Select an Employee"}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
                      <Badge tone="slate">ID: {selectedEmployeeReport?.employee?.employeeId || "—"}</Badge>
                      <Badge tone="blue">Dept: {selectedEmployeeReport?.employee?.department || "—"}</Badge>
                      <Badge tone="purple">Role: {selectedEmployeeReport?.employee?.designation || "—"}</Badge>
                      {selectedEmployeeReport?.employee?.weekendType && (
                        <Badge tone="slate">Weekend: {selectedEmployeeReport.employee.weekendType}</Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <select
                    value={employeeId || selectedEmployeeReport?.employee?._id || ""}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    style={{ ...inputStyle, width: 220, cursor: "pointer" }}
                  >
                    {allEmployees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.firstName} {emp.lastName} ({emp.employeeId || "No ID"})
                      </option>
                    ))}
                  </select>

                  <button
                    style={btnGhost}
                    onClick={() => {
                      setViewMode("bulk");
                      setEmployeeId("");
                    }}
                  >
                    <Icon d={Icons.arrowLeft} size={13} />
                    Back to Bulk Report
                  </button>
                </div>
              </div>
            </div>

            {/* Date-wise Table Card */}
            <div style={{ ...cardStyle, overflow: "hidden", marginBottom: 20 }}>
              <div
                style={{
                  padding: "16px 20px",
                  borderBottom: "0.5px solid #f3f4f6",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 15,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <IconChip tone="green" size={32}>
                    <Icon d={Icons.calendar} size={15} color={COLORS.green.text} />
                  </IconChip>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#1a1d29" }}>
                      Date-wise Attendance Details
                    </div>
                    <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 2 }}>
                      Day-by-day punch records, shift status, and late hours for {periodLabel}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Badge tone="green" dot>
                    {summary.present} Present
                  </Badge>
                  <Badge tone="red">{summary.absent} Absent</Badge>
                  <Badge tone="blue">{summary.onLeave} Leave</Badge>
                  <Badge tone="slate">{summary.workingDays} Working Days</Badge>
                </div>
              </div>

              {loading ? (
                <div
                  style={{
                    minHeight: 280,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "column",
                    gap: 12,
                    color: "#6b7280",
                    fontSize: 13,
                  }}
                >
                  <Spinner size={28} />
                  Loading date-wise attendance records…
                </div>
              ) : !selectedEmployeeReport || (selectedEmployeeReport.dateWise || []).length === 0 ? (
                <div
                  style={{
                    minHeight: 260,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "column",
                    textAlign: "center",
                    padding: 30,
                  }}
                >
                  <IconChip tone="slate" size={48}>
                    <Icon d={Icons.inbox} size={22} color="#9ca3af" />
                  </IconChip>
                  <h3 style={{ margin: "14px 0 6px 0", fontSize: 15, fontWeight: 600, color: "#1a1d29" }}>
                    No date-wise records available
                  </h3>
                  <p style={{ margin: 0, color: "#9ca3af", fontSize: 12.5 }}>
                    No daily attendance logs were found for this employee in the selected period.
                  </p>
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
                    <thead>
                      <tr>
                        {[
                          "Date",
                          "Day",
                          "Status",
                          "In Time",
                          "Out Time",
                          "Late By",
                          "Work Hours",
                          "Notes / Reason",
                        ].map((heading) => (
                          <th
                            key={heading}
                            style={{
                              background: "#fafbfc",
                              padding: "11px 14px",
                              textAlign: "left",
                              fontSize: 11,
                              textTransform: "uppercase",
                              letterSpacing: "0.05em",
                              color: "#9ca3af",
                              fontWeight: 700,
                              borderBottom: "0.5px solid #f3f4f6",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(selectedEmployeeReport.dateWise || []).map((dayRecord, idx) => {
                        const statusTone = getStatusTone(dayRecord.status);
                        const statusText = getStatusLabel(dayRecord.status);

                        return (
                          <tr
                            key={dayRecord.dateStr || idx}
                            className="att-row-hover"
                            style={{ borderBottom: "0.5px solid #f3f4f6" }}
                          >
                            {/* Date */}
                            <td
                              style={{
                                padding: "12px 14px",
                                fontWeight: 600,
                                fontSize: 13,
                                color: "#1a1d29",
                                fontFamily: mono,
                              }}
                            >
                              {dayRecord.formattedDate || dayRecord.dateStr}
                            </td>

                            {/* Day */}
                            <td style={{ padding: "12px 14px", color: "#64748b", fontSize: 12.5 }}>
                              {dayRecord.dayName}
                            </td>

                            {/* Status */}
                            <td style={{ padding: "12px 14px" }}>
                              <Badge tone={statusTone} dot={dayRecord.status === "present"}>
                                {statusText}
                              </Badge>
                            </td>

                            {/* Check In */}
                            <td
                              style={{
                                padding: "12px 14px",
                                fontSize: 12.5,
                                color: dayRecord.checkIn ? "#1a1d29" : "#9ca3af",
                                fontFamily: mono,
                              }}
                            >
                              {dayRecord.checkIn || "—"}
                            </td>

                            {/* Check Out */}
                            <td
                              style={{
                                padding: "12px 14px",
                                fontSize: 12.5,
                                color: dayRecord.checkOut ? "#1a1d29" : "#9ca3af",
                                fontFamily: mono,
                              }}
                            >
                              {dayRecord.checkOut || "—"}
                            </td>

                            {/* Late By */}
                            <td style={{ padding: "12px 14px", fontFamily: mono }}>
                              {dayRecord.isLate && dayRecord.lateBy > 0 ? (
                                <span style={{ color: COLORS.amber.text, fontWeight: 700, fontSize: 12 }}>
                                  +{dayRecord.lateBy}m
                                </span>
                              ) : (
                                <span style={{ color: "#9ca3af", fontSize: 12 }}>—</span>
                              )}
                            </td>

                            {/* Work Hours */}
                            <td
                              style={{
                                padding: "12px 14px",
                                fontSize: 12.5,
                                fontWeight: 600,
                                color: dayRecord.workHours > 0 ? "#1a1d29" : "#9ca3af",
                                fontFamily: mono,
                              }}
                            >
                              {dayRecord.workHours > 0 ? formatHours(dayRecord.workHours) : "—"}
                            </td>

                            {/* Notes / Reason */}
                            <td style={{ padding: "12px 14px", fontSize: 12, color: "#64748b" }}>
                              {dayRecord.notes || dayRecord.holidayName || dayRecord.leaveType || "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Additional Attendance Breakdown ──────────────────────────── */}
        {!loading && report.length > 0 && (
          <div style={{ ...cardStyle, padding: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <IconChip tone="purple" size={30}>
                <Icon d={Icons.chart} size={14} color={COLORS.purple.text} />
              </IconChip>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#1a1d29" }}>
                  Detailed Breakdown & Averages
                </div>
                <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 2 }}>
                  Comprehensive overview of non-working days and average metrics
                </div>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                gap: 12,
              }}
            >
              {[
                ["Public Holidays", summary.publicHoliday ?? 0, "purple"],
                ["Combo Offs", summary.comboOff ?? 0, "amber"],
                ["Weekly Offs", summary.weeklyOff ?? 0, "slate"],
                ["Avg. Attendance", `${summary.avgAttendancePercentage ?? 0}%`, "blue"],
                ["Total Work Hours", formatHours(summary.totalWorkHours), "green"],
              ].map(([label, value, tone]) => (
                <div
                  key={label}
                  style={{
                    background: "#fafbfc",
                    border: "0.5px solid #f3f4f6",
                    borderRadius: 10,
                    padding: "14px 16px",
                  }}
                >
                  <div style={{ fontSize: 11.5, color: "#9ca3af", marginBottom: 6, fontWeight: 600 }}>
                    {label}
                  </div>
                  <strong style={{ fontSize: 18, color: COLORS[tone]?.text || "#1a1d29", fontFamily: mono }}>
                    {value}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AttendanceReport;
