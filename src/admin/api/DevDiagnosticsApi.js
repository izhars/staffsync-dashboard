// src/admin/api/DevDiagnosticsApi.js
import ApiBase from './ApiBase';
import { BASE_URL } from './config';

class DevDiagnosticsApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/dev`);
  }

  async getHealth() {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/health`, { method: 'GET' });
    return res.data;
  }

  async getDatabase() {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/database`, { method: 'GET' });
    return res.data;
  }

  async getApis(filters = {}) {
    const params = new URLSearchParams();
    if (filters.method) params.append('method', filters.method);
    if (filters.status) params.append('status', filters.status);
    if (filters.search) params.append('search', filters.search);
    const qs = params.toString();
    const url = qs ? `${this.endpoint}/apis?${qs}` : `${this.endpoint}/apis`;
    const res = await this.fetchWithErrorHandling(url, { method: 'GET' });
    return res.data;
  }

  async testApi(payload) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/api-test`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  }

  async getErrors(filters = {}) {
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.method) params.append('method', filters.method);
    if (filters.statusCode) params.append('statusCode', filters.statusCode);
    if (filters.limit) params.append('limit', filters.limit);
    const qs = params.toString();
    const url = qs ? `${this.endpoint}/errors?${qs}` : `${this.endpoint}/errors`;
    const res = await this.fetchWithErrorHandling(url, { method: 'GET' });
    return res.data;
  }

  async clearErrors() {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/errors`, { method: 'DELETE' });
    return res.data;
  }

  async getAuth() {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/auth`, { method: 'GET' });
    return res.data;
  }

  async getConfig() {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/config`, { method: 'GET' });
    return res.data;
  }

  async unlockWithPassword(password) {
    let deviceId = localStorage.getItem('web_device_id');
    if (!deviceId) {
      deviceId = 'web_' + (window.crypto?.randomUUID ? window.crypto.randomUUID() : Date.now());
      localStorage.setItem('web_device_id', deviceId);
    }
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/unlock`, {
      method: 'POST',
      body: JSON.stringify({ password, deviceId }),
    });
    return res.data?.data || res.data;
  }
}

const devDiagnosticsApi = new DevDiagnosticsApi();
export default devDiagnosticsApi;
