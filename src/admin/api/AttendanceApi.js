// src/api/AttendanceApi.js
import ApiBase from "./ApiBase";
import { BASE_URL } from "./config";

class AttendanceApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/attendance`);
  }

  async checkIn(locationData) {
    return this.fetchWithErrorHandling(`${this.endpoint}/check-in`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.getAuthToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(locationData),
    });
  }

  async checkOut(locationData) {
    return this.fetchWithErrorHandling(`${this.endpoint}/check-out`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.getAuthToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(locationData),
    });
  }

  async getMyTodayAttendance() {
    return this.fetchWithErrorHandling(`${this.endpoint}/today`, {
      method: "GET",
      headers: { Authorization: `Bearer ${this.getAuthToken()}` },
    });
  }

  async getMyAttendance(params = {}) {
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([, value]) => value !== undefined && value !== null && value !== ""
        )
      );
      const qs = new URLSearchParams(cleanParams).toString();
      const url = `${this.endpoint}/my-attendance${qs ? `?${qs}` : ""}`;
      return await this.fetchWithErrorHandling(url, { method: "GET" });
    } catch (error) {
      console.error("❌ [getMyAttendance] Error:", error);
      return { success: false, message: error.message, attendance: [] };
    }
  }

  async getAttendanceRecords(employeeId, params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.month) queryParams.append("month", params.month);
      if (params.year) queryParams.append("year", params.year);
      if (params.startDate) queryParams.append("startDate", params.startDate);
      if (params.endDate) queryParams.append("endDate", params.endDate);

      const queryString = queryParams.toString();
      const baseUrl = employeeId ? `${this.endpoint}/${employeeId}` : this.endpoint;
      const fullUrl = queryString ? `${baseUrl}?${queryString}` : baseUrl;

      return await this.fetchWithErrorHandling(fullUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          "Content-Type": "application/json",
        },
      });
    } catch (error) {
      console.error("❌ [getAttendanceRecords] Error:", error);
      throw error;
    }
  }

  async markAttendance(attendanceData) {
    return this.fetchWithErrorHandling(this.endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.getAuthToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(attendanceData),
    });
  }

  async getTodayAttendance() {
    try {
      const url = `${this.endpoint}/today-all`;
      return await this.fetchWithErrorHandling(url, { method: "GET" });
    } catch (error) {
      console.error("Error fetching today's attendance:", error);
      return { success: false, message: error.message };
    }
  }

  async getAttendanceByDate(date) {
    try {
      const formattedDate = date || this.getCurrentDate();
      const url = `${this.endpoint}/attendance-all?date=${formattedDate}`;
      return await this.fetchWithErrorHandling(url, { method: "GET" });
    } catch (error) {
      console.error("❌ [getAttendanceByDate] Error fetching attendance:", error);
      return { success: false, message: error.message };
    }
  }

  async getEmployeeAttendance(employeeId) {
    try {
      const url = `${this.endpoint}/employee/${employeeId}`;
      return await this.fetchWithErrorHandling(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          "Content-Type": "application/json",
        },
      });
    } catch (error) {
      console.error("❌ Error fetching employee attendance:", error);
      return { success: false, message: error.message };
    }
  }

  async getAttendanceSummary(date) {
    try {
      const formattedDate = date || new Date().toISOString().split("T")[0];
      const url = `${this.endpoint}/summary?date=${formattedDate}`;
      return await this.fetchWithErrorHandling(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          "Content-Type": "application/json",
        },
      });
    } catch (error) {
      return {
        success: false,
        message: error.message || "Failed to fetch attendance summary",
      };
    }
  }

  // ✅ Export monthly attendance — parse server error JSON on failure
  async exportMonthlyAttendance({ month, year, format = "xlsx", department } = {}) {
    const queryParams = new URLSearchParams({ month, year, format });
    if (department) queryParams.append("department", department);

    const url = `${this.endpoint}/export-monthly?${queryParams.toString()}`;
    const token = this.getAuthToken();

    const response = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      let msg = "Failed to export attendance";
      try {
        const data = await response.json();
        if (data?.message) msg = data.message;
      } catch {
        /* response wasn't JSON */
      }
      throw new Error(msg);
    }

    const blob = await response.blob();
    const contentDisposition = response.headers.get("Content-Disposition");
    let fileName = `Attendance_Report.${format}`;

    if (contentDisposition) {
      const match = contentDisposition.match(/filename="?([^"]+)"?/);
      if (match) fileName = match[1];
    }

    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(link.href);

    return { success: true, fileName };
  }

  // ─── Attendance Regularization APIs ─────────────────────────────────

  async requestRegularization(data) {
    try {
      return await this.fetchWithErrorHandling(`${this.endpoint}/regularization`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
    } catch (error) {
      console.error("❌ [requestRegularization] Error:", error);
      return { success: false, message: error.message };
    }
  }

  async getMyRegularizations(params = {}) {
    try {
      const qs = new URLSearchParams(params).toString();
      const url = `${this.endpoint}/regularization/my${qs ? `?${qs}` : ""}`;
      return await this.fetchWithErrorHandling(url, { method: "GET" });
    } catch (error) {
      console.error("❌ [getMyRegularizations] Error:", error);
      return { success: false, message: error.message, regularizations: [] };
    }
  }

  async getAllRegularizations(params = {}) {
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(
          ([, value]) => value !== undefined && value !== null && value !== ""
        )
      );
      const qs = new URLSearchParams(cleanParams).toString();
      const url = `${this.endpoint}/regularization/all${qs ? `?${qs}` : ""}`;
      return await this.fetchWithErrorHandling(url, { method: "GET" });
    } catch (error) {
      console.error("❌ [getAllRegularizations] Error:", error);
      return { success: false, message: error.message, regularizations: [] };
    }
  }

  async reviewRegularization(regularizationId, { status, reviewRemarks } = {}) {
    try {
      const url = `${this.endpoint}/regularization/${regularizationId}/status`;
      return await this.fetchWithErrorHandling(url, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status, reviewRemarks }),
      });
    } catch (error) {
      console.error("❌ [reviewRegularization] Error:", error);
      return { success: false, message: error.message };
    }
  }

  async adminRegularize(data) {
    try {
      return await this.fetchWithErrorHandling(`${this.endpoint}/regularization/admin`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.getAuthToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
    } catch (error) {
      console.error("❌ [adminRegularize] Error:", error);
      return { success: false, message: error.message };
    }
  }
}

export default new AttendanceApi();