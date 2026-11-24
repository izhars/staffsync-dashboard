// src/api/ShiftApi.js
import ApiBase from './ApiBase';
import { BASE_URL } from './config';

class ShiftApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/shifts`);
  }

  // ────────────────────────────────────────────────────────────────
  // CRUD Operations
  // ────────────────────────────────────────────────────────────────

  /** 
   * GET /shifts
   * Fetch all shifts with optional filters
   * @param {Object} params - Query parameters
   * @param {boolean} [params.isActive] - Filter by active status
   * @param {string} [params.type] - Filter by shift type (fixed, flexible, rotational, night)
   * @param {string} [params.departmentId] - Filter by department
   * @param {boolean} [params.includeInactive] - Include inactive shifts
   */
  async getShifts(params = {}) {
    const queryString = new URLSearchParams(
      Object.entries(params).filter(([_, v]) => v !== undefined && v !== null)
    ).toString();
    
    const url = queryString 
      ? `${BASE_URL}/shifts?${queryString}` 
      : `${BASE_URL}/shifts`;

    const result = await this.fetchWithErrorHandling(url, {
      method: 'GET',
    });

    return result.data;
  }

  /** 
   * GET /shifts/:id
   * Fetch a single shift by ID
   * @param {string} id - Shift ID
   */
  async getShift(id) {
    const url = `${BASE_URL}/shifts/${id}`;

    const result = await this.fetchWithErrorHandling(url, {
      method: 'GET',
    });

    return result.data;
  }

  /** 
   * POST /shifts
   * Create a new shift
   * @param {Object} shiftData - Shift data
   */
  async createShift(shiftData) {
    const url = `${BASE_URL}/shifts`;

    const result = await this.fetchWithErrorHandling(url, {
      method: 'POST',
      body: JSON.stringify(shiftData),
    });

    return result.data;
  }

  /** 
   * PUT /shifts/:id
   * Update an existing shift
   * @param {string} id - Shift ID
   * @param {Object} shiftData - Updated shift data
   */
  async updateShift(id, shiftData) {
    const url = `${BASE_URL}/shifts/${id}`;

    const result = await this.fetchWithErrorHandling(url, {
      method: 'PUT',
      body: JSON.stringify(shiftData),
    });

    return result.data;
  }

  /** 
   * DELETE /shifts/:id
   * Delete a shift (soft delete if assigned to users)
   * @param {string} id - Shift ID
   */
  async deleteShift(id) {
    const url = `${BASE_URL}/shifts/${id}`;

    const result = await this.fetchWithErrorHandling(url, {
      method: 'DELETE',
    });

    return result.data;
  }

  // ────────────────────────────────────────────────────────────────
  // Assignment Operations
  // ────────────────────────────────────────────────────────────────

  /** 
   * PATCH /shifts/assign
   * Assign a shift to multiple users
   * @param {Object} data - Assignment data
   * @param {string[]} data.userIds - Array of user IDs
   * @param {string} data.shiftId - Shift ID to assign
   * @param {string} [data.effectiveFrom] - Effective date (ISO string)
   */
  async assignShift(data) {
    const url = `${BASE_URL}/shifts/assign`;

    const result = await this.fetchWithErrorHandling(url, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });

    return result.data;
  }

  /** 
   * PATCH /shifts/unassign
   * Remove shift from users (falls back to default shift)
   * @param {Object} data - Unassignment data
   * @param {string[]} data.userIds - Array of user IDs
   */
  async unassignShift(data) {
    const url = `${BASE_URL}/shifts/unassign`;

    const result = await this.fetchWithErrorHandling(url, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });

    return result.data;
  }

  /** 
   * GET /shifts/:id/users
   * Get all users assigned to a shift
   * @param {string} id - Shift ID
   */
  async getShiftUsers(id) {
    const url = `${BASE_URL}/shifts/${id}/users`;

    const result = await this.fetchWithErrorHandling(url, {
      method: 'GET',
    });

    return result.data;
  }

  /** 
   * GET /shifts/available
   * Get shifts available for the current user (based on dept/designation)
   */
  async getAvailableShifts() {
    const url = `${BASE_URL}/shifts/available`;

    const result = await this.fetchWithErrorHandling(url, {
      method: 'GET',
    });

    return result.data;
  }

  // ────────────────────────────────────────────────────────────────
  // Utility Operations
  // ────────────────────────────────────────────────────────────────

  /** 
   * PATCH /shifts/:id/set-default
   * Set a shift as the default shift
   * @param {string} id - Shift ID
   */
  async setDefaultShift(id) {
    const url = `${BASE_URL}/shifts/${id}/set-default`;

    const result = await this.fetchWithErrorHandling(url, {
      method: 'PATCH',
    });

    return result.data;
  }

  /** 
   * GET /shifts/stats
   * Get shift statistics (employee counts per shift)
   */
  async getShiftStats() {
    const url = `${BASE_URL}/shifts/stats`;

    const result = await this.fetchWithErrorHandling(url, {
      method: 'GET',
    });

    return result.data;
  }
}

const shiftApi = new ShiftApi();

export default shiftApi;