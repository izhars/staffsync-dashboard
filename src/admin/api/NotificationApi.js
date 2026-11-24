// src/api/NotificationApi.js
import { BASE_URL } from './config';
import ApiBase from './ApiBase';

class NotificationApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/notifications`);
  }

  async getMyNotifications({ page = 1, limit = 10, type, read } = {}) {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    if (type) params.append('type', type);
    if (read !== undefined && read !== '') params.append('read', read);

    return this.fetchWithErrorHandling(`${this.endpoint}/me?${params}`);
  }

  async getCounts() {
    return this.fetchWithErrorHandling(`${this.endpoint}/counts`);
  }

  async markAsRead(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}/read`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
    });
  }

  async markAllAsRead() {
    return this.fetchWithErrorHandling(`${this.endpoint}/read-all`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
    });
  }

  async deleteNotification(id) {
    return this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    });
  }

  async deleteMultiple(ids) {
    return this.fetchWithErrorHandling(`${this.endpoint}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    });
  }

  async deleteAll() {
    return this.fetchWithErrorHandling(`${this.endpoint}/clear-all`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    });
  }

  async getPreferences() {
    return this.fetchWithErrorHandling(`${this.endpoint}/preferences`);
  }

  async updatePreferences(preferencesData) {
    return this.fetchWithErrorHandling(`${this.endpoint}/preferences`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(preferencesData),
    });
  }
}

export default new NotificationApi();