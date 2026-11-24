// api/AttendanceReportApi.js
import ApiBase from "../api/ApiBase";
import { BASE_URL } from "../api/config";

class AttendanceReportApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/attendance`);
  }

  async getAttendanceReport(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ""
      )
    );

    const qs = new URLSearchParams(cleanParams).toString();
    const url = `${this.endpoint}/report${qs ? `?${qs}` : ""}`;

    const res = await this.fetchWithErrorHandling(url, { method: "GET" });

    // Unwrap: ApiBase returns { success, data: { success, report, ... } }
    const body = res?.data ?? res;

    return {
      success: body?.success ?? res?.success ?? false,
      report: body?.report ?? [],
      summary: body?.summary ?? null,
      startDate: body?.startDate,
      endDate: body?.endDate,
      month: body?.month,
      year: body?.year,
      count: body?.count ?? 0,
      message: body?.message || res?.message,
    };
  }

  // ── Download bulk or single employee monthly attendance as Excel/CSV ──
  async exportMonthlyAttendance({ month, year, department, employeeId, format = "xlsx" } = {}) {
    const params = new URLSearchParams();
    if (month) params.set("month", month);
    if (year) params.set("year", year);
    if (department) params.set("department", department);
    if (employeeId) params.set("employeeId", employeeId);
    params.set("format", format);

    const token = localStorage.getItem("token");

    const res = await fetch(
      `${this.endpoint}/export-monthly?${params.toString()}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (!res.ok) {
      let msg = "Export failed";
      try {
        const data = await res.json();
        msg = data?.message || msg;
      } catch {
        // response wasn't JSON
      }
      throw new Error(msg);
    }

    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/);
    const fileName =
      match?.[1] ||
      `Attendance_Report_${month || "all"}_${year || "all"}.${format}`;

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }

  async getEmployeeAttendance(employeeId, params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ""
      )
    );

    const qs = new URLSearchParams(cleanParams).toString();
    const url = `${this.endpoint}/employee-attendance/${employeeId}${qs ? `?${qs}` : ""}`;

    const res = await this.fetchWithErrorHandling(url, { method: "GET" });
    const body = res?.data ?? res;

    return {
      success: body?.success ?? res?.success ?? false,
      employee: body?.employee ?? null,
      count: body?.count ?? 0,
      stats: body?.stats ?? null,
      attendance: body?.attendance ?? [],
      message: body?.message || res?.message,
    };
  }

  // ── NEW: download single employee attendance as Excel ────────────────
  // mode: "monthly" | "yearly"
  async exportEmployeeAttendance(
    employeeId,
    { mode = "monthly", month, year, format = "xlsx" } = {}
  ) {
    const params = new URLSearchParams();
    params.set("period", mode);
    if (mode === "monthly" && month) params.set("month", month);
    if (year) params.set("year", year);
    params.set("format", format);

    const token = localStorage.getItem("token"); // use your existing token key

    const res = await fetch(
      `${this.endpoint}/export-employee/${employeeId}?${params.toString()}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (!res.ok) {
      let msg = "Export failed";
      try {
        const data = await res.json();
        msg = data?.message || msg;
      } catch {
        // response wasn't JSON (e.g. HTML error page)
      }
      throw new Error(msg);
    }

    const blob = await res.blob();

    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/);
    const fileName =
      match?.[1] ||
      `Attendance_${employeeId}_${
        mode === "monthly" ? `${month}_${year}` : `YEAR_${year}`
      }.${format}`;

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }
}

export default new AttendanceReportApi();