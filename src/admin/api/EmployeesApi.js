// src/api/EmployeesApi.js
import ApiBase from './ApiBase';
import { BASE_URL } from './config';

class EmployeesApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/employees`);
  }

  async getAllEmployees(params = {}) {
    try {
      const qs = new URLSearchParams();
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) {
        qs.set('limit', String(params.limit));
      } else if (!params.page) {
        // Default to 500 for unpaginated employee pickers/dropdowns (200+ employees)
        qs.set('limit', '500');
      }
      if (params.search && String(params.search).trim()) qs.set('search', String(params.search).trim());
      if (params.designation && String(params.designation).trim()) qs.set('designation', String(params.designation).trim());
      if (params.status && params.status !== 'all') qs.set('status', params.status);
      if (params.department && params.department !== 'all') qs.set('department', params.department);
      if (params.isActive !== undefined) qs.set('isActive', String(params.isActive));

      const queryStr = qs.toString();
      const url = queryStr ? `${this.endpoint}?${queryStr}` : this.endpoint;
      const result = await this.fetchWithErrorHandling(url);
      return {
        success: result.success,
        employees: result.data?.employees || [],
        totalPages: result.data?.totalPages || 1,
        currentPage: result.data?.currentPage || 1,
        totalEmployees: result.data?.totalEmployees ?? (result.data?.employees?.length || 0),
        count: result.data?.count || 0,
        stats: result.data?.stats || null,
        ...result.data,
      };
    } catch (error) {
      return { success: false, message: error.message, employees: [], totalPages: 1, currentPage: 1, totalEmployees: 0 };
    }
  }

  // ✅ FIXED: Get last seen information for an employee
  async getLastSeen(employeeId) {
    if (!employeeId) return { success: false, message: "Employee ID is required" };

    try {
      const result = await this.fetchWithErrorHandling(`${this.endpoint}/${employeeId}/last-seen`);
      return result;
    } catch (error) {
      console.error('Error fetching last seen:', error);
      return { success: false, message: error.message };
    }
  }

  // ✅ NEW: Get availability status for an employee
  async getAvailability(employeeId) {
    if (!employeeId) return { success: false, message: "Employee ID is required" };

    try {
      const result = await this.fetchWithErrorHandling(`${this.endpoint}/${employeeId}/availability`);
      return result;
    } catch (error) {
      console.error('Error fetching availability:', error);
      return { success: false, message: error.message };
    }
  }

  // ✅ NEW: Update availability status for an employee
  async updateAvailability(employeeId, availabilityData) {
    if (!employeeId) return { success: false, message: "Employee ID is required" };

    try {
      const result = await this.fetchWithErrorHandling(
        `${this.endpoint}/${employeeId}/availability`,
        {
          method: "PUT",
          body: JSON.stringify(availabilityData)
        }
      );
      return result;
    } catch (error) {
      console.error('Error updating availability:', error);
      return { success: false, message: error.message };
    }
  }

  // ✅ NEW: Get availability STATUS (isAvailable, message, nextAvailableAt)
  async getAvailabilityStatus(employeeId) {
    if (!employeeId) return { success: false, message: "Employee ID is required" };

    try {
      const result = await this.fetchWithErrorHandling(
        `${this.endpoint}/${employeeId}/availability-status`
      );
      return result;
    } catch (error) {
      console.error('Error fetching availability status:', error);
      return { success: false, message: error.message };
    }
  }


  async getEmployeeInfo(id) {
    if (!id) return { success: false, message: "Employee ID is required" };
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`);
  }

  async createEmployee(employeeData) {
    return this.fetchWithErrorHandling(this.endpoint, {
      method: "POST",
      body: JSON.stringify(employeeData)
    });
  }

  async updateEmployee(id, employeeData) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: "PUT",
      body: JSON.stringify(employeeData)
    });
  }

  async deleteEmployee(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: "DELETE"
    });
  }

  async getProfileUpdateRequests(params = {}) {
    try {
      const qs = new URLSearchParams();
      if (params.status && params.status !== 'all') qs.set('status', params.status);
      const queryStr = qs.toString();
      const url = queryStr
        ? `${BASE_URL}/auth/profile-requests?${queryStr}`
        : `${BASE_URL}/auth/profile-requests`;
      const result = await this.fetchWithErrorHandling(url);
      const payload = result?.data || {};
      return {
        success: Boolean(result?.success && payload?.success !== false),
        requests: payload.requests || [],
        pendingCount: payload.pendingCount ?? 0,
        message: payload.message,
      };
    } catch (error) {
      console.error('Error fetching profile update requests:', error);
      return { success: false, requests: [], pendingCount: 0, message: error.message };
    }
  }

  async reviewProfileUpdateRequest(id, data) {
    try {
      const result = await this.fetchWithErrorHandling(`${BASE_URL}/auth/profile-requests/${id}/review`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
      const payload = result?.data || {};
      return {
        success: Boolean(result?.success && payload?.success !== false),
        request: payload.request,
        message: payload.message,
      };
    } catch (error) {
      console.error('Error reviewing profile update request:', error);
      return { success: false, message: error.message };
    }
  }

  async updateManagerAccess(id, { enabled, permissions }) {
    try {
      const result = await this.fetchWithErrorHandling(`${this.endpoint}/${id}/manager-access`, {
        method: "PATCH",
        body: JSON.stringify({ enabled, permissions }),
      });
      const payload = result?.data || {};
      return {
        success: Boolean(result?.success && payload?.success !== false),
        data: payload.data,
        message: payload.message,
      };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}

export default new EmployeesApi();