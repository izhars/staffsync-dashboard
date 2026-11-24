// src/admin/api/DepartmentsApi.js
import ApiBase from './ApiBase';
import { BASE_URL } from './config';

class DepartmentsApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/departments`);
  }

  // ✅ Fetch all departments (supports isActive: 'all', true, false and search)
  async getAll(isActive, search) {
    const params = new URLSearchParams();
    if (isActive !== undefined && isActive !== null) {
      params.append('isActive', isActive);
    }
    if (search && search.trim()) {
      params.append('search', search.trim());
    }

    const queryStr = params.toString();
    const url = queryStr ? `${this.endpoint}?${queryStr}` : this.endpoint;
    const res = await this.fetchWithErrorHandling(url, { method: 'GET' });

    return res.success
      ? {
          success: true,
          departments: res.data?.departments || [],
          count: res.data?.count || 0,
        }
      : {
          success: false,
          message: res.data?.message || 'No departments found',
          departments: [],
          count: 0,
        };
  }

  // ✅ Fetch single department with employees and analytics
  async getById(id) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: 'GET',
    });
    return res.success
      ? {
          success: true,
          department: res.data?.department,
          employees: res.data?.employees || [],
          stats: res.data?.stats || {},
        }
      : {
          success: false,
          message: res.data?.message || 'Failed to fetch department details',
          department: null,
          employees: [],
          stats: {},
        };
  }

  // ✅ Create department
  async create(data) {
    const res = await this.fetchWithErrorHandling(this.endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res;
  }

  // ✅ Update department
  async update(id, data) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return res;
  }

  // ✅ Delete department
  async delete(id) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: 'DELETE',
    });
    return res;
  }

  // ✅ Fetch active departments for select dropdowns
  async fetchDepartments() {
    return this.getAll(true);
  }

  // ✅ Toggle Department Active/Inactive (PATCH)
  async toggleStatus(id) {
    const res = await this.fetchWithErrorHandling(
      `${this.endpoint}/${id}/toggle-status`,
      { method: 'PATCH' }
    );
    return res;
  }

  // ✅ Get Department Stats Overview
  async getStatsOverview() {
    const res = await this.fetchWithErrorHandling(
      `${this.endpoint}/stats/overview`,
      { method: 'GET' }
    );
    return res.success
      ? { success: true, stats: res.data?.stats || {} }
      : { success: false, message: res.data?.message || 'Failed to fetch stats', stats: {} };
  }

  // ✅ Bulk transfer employees between departments
  async transferEmployees(sourceDeptId, targetDepartmentId, employeeIds = []) {
    const res = await this.fetchWithErrorHandling(
      `${this.endpoint}/${sourceDeptId}/transfer-employees`,
      {
        method: 'POST',
        body: JSON.stringify({ targetDepartmentId, employeeIds }),
      }
    );
    return res;
  }
}

export default new DepartmentsApi();
