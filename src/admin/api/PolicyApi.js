// src/admin/api/PolicyApi.js
import ApiBase from './ApiBase';
import { BASE_URL } from './config';

class PolicyApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/policies`);
  }

  // 🟩 Helper to unwrap ApiBase fetchWithErrorHandling response
  _unwrap(res, defaultMessage = '') {
    const body = res?.data;
    const isSuccess = Boolean(res?.success && (body?.success ?? true));
    const payload = body?.data !== undefined ? body.data : body;
    const message = body?.message || res?.message || defaultMessage;
    return {
      success: isSuccess,
      data: payload,
      message,
      ...(typeof body === 'object' && body !== null ? body : {}),
      ...(payload !== undefined ? { data: payload } : {}),
    };
  }

  // 🟩 Get all policies (with filters: category, status, search, mandatory)
  async getPolicies(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, val);
      }
    });
    const queryString = query.toString() ? `?${query.toString()}` : '';
    const res = await this.fetchWithErrorHandling(`${this.endpoint}${queryString}`, { method: 'GET' });
    const unwrapped = this._unwrap(res, 'Failed to fetch policies');
    const list = Array.isArray(unwrapped.data)
      ? unwrapped.data
      : Array.isArray(unwrapped.policies)
      ? unwrapped.policies
      : Array.isArray(res?.data)
      ? res.data
      : [];
    return {
      ...unwrapped,
      data: list,
      policies: list,
      count: unwrapped.count ?? list.length,
    };
  }

  // 🟩 Get policy by ID
  async getById(id) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}`, { method: 'GET' });
    return this._unwrap(res, 'Failed to fetch policy');
  }

  // 🟩 Create new policy
  async create(data) {
    const res = await this.fetchWithErrorHandling(this.endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return this._unwrap(res, 'Failed to create policy');
  }

  // 🟩 Update policy metadata
  async update(id, data) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return this._unwrap(res, 'Failed to update policy');
  }

  // 🟩 Publish new version
  async publishNewVersion(id, data) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}/new-version`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return this._unwrap(res, 'Failed to publish new version');
  }

  // 🟩 Update status (published / archived / draft)
  async updateStatus(id, status) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return this._unwrap(res, 'Failed to update policy status');
  }

  // 🟩 Soft delete policy
  async delete(id) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: 'DELETE',
    });
    return this._unwrap(res, 'Failed to delete policy');
  }

  // 🟩 Employee acknowledge policy
  async acknowledge(id, comments = '') {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}/acknowledge`, {
      method: 'POST',
      body: JSON.stringify({ comments }),
    });
    return this._unwrap(res, 'Failed to acknowledge policy');
  }

  // 🟩 Get policy acknowledgement report
  async getAcknowledgements(id, params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, val);
      }
    });
    const queryString = query.toString() ? `?${query.toString()}` : '';
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}/acknowledgements${queryString}`, {
      method: 'GET',
    });
    return this._unwrap(res, 'Failed to fetch policy report');
  }

  // 🟩 Get policy stats overview
  async getStatsOverview() {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/stats/overview`, {
      method: 'GET',
    });
    return this._unwrap(res, 'Failed to fetch policy stats');
  }

  // 🟩 Upload policy document file (PDF / DOC)
  async uploadDocument(file) {
    const formData = new FormData();
    formData.append('document', file);
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/upload-document`, {
      method: 'POST',
      body: formData,
    });
    return this._unwrap(res, 'Failed to upload document');
  }
}

export default new PolicyApi();
