// src/admin/api/TicketsApi.js
import ApiBase from './ApiBase';
import { BASE_URL } from './config';

class TicketsApi extends ApiBase {
  constructor() {
    super(`${BASE_URL}/tickets`);
  }

  // Fetch tickets with filters and pagination
  async getTickets({
    page = 1,
    limit = 20,
    status = 'all',
    category = 'all',
    priority = 'all',
    assignedTo = 'all',
    search = '',
    sortBy = 'updatedAt',
    sortOrder = 'desc',
    myTickets = false
  } = {}) {
    const params = new URLSearchParams();
    if (page) params.append('page', page);
    if (limit) params.append('limit', limit);
    if (status && status !== 'all') params.append('status', status);
    if (category && category !== 'all') params.append('category', category);
    if (priority && priority !== 'all') params.append('priority', priority);
    if (assignedTo && assignedTo !== 'all') params.append('assignedTo', assignedTo);
    if (search) params.append('search', search.trim());
    if (sortBy) params.append('sortBy', sortBy);
    if (sortOrder) params.append('sortOrder', sortOrder);
    if (myTickets) params.append('myTickets', 'true');

    const url = `${this.endpoint}?${params.toString()}`;
    const res = await this.fetchWithErrorHandling(url, { method: 'GET' });
    const payload = res?.data || {};

    const tickets = Array.isArray(payload)
      ? payload
      : Array.isArray(payload.data)
      ? payload.data
      : Array.isArray(payload.tickets)
      ? payload.tickets
      : [];

    const pagination = payload.pagination || { page: 1, limit: 20, total: tickets.length, pages: 1 };

    return {
      success: res?.success ?? true,
      data: tickets,
      tickets,
      pagination
    };
  }

  // Fetch ticket details by ID or ticketId
  async getTicket(id) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}`, { method: 'GET' });
    const payload = res?.data || {};
    const ticket = payload.data || payload.ticket || payload;
    return {
      success: res?.success ?? true,
      data: ticket,
      ticket
    };
  }

  // Fetch ticket statistics
  async getStats() {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/stats`, { method: 'GET' });
    const payload = res?.data || {};
    const stats = payload.data || payload;
    return {
      success: res?.success ?? true,
      data: stats
    };
  }

  // Create a new support ticket
  async createTicket(ticketData) {
    const res = await this.fetchWithErrorHandling(this.endpoint, {
      method: 'POST',
      body: JSON.stringify(ticketData),
    });
    const payload = res?.data || {};
    const ticket = payload.data || payload.ticket || payload;
    return {
      success: res?.success ?? true,
      data: ticket,
      ticket
    };
  }

  // Add a reply or internal private note
  async addReply(id, { message, attachments = [], isPrivateNote = false }) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}/replies`, {
      method: 'POST',
      body: JSON.stringify({ message, attachments, isPrivateNote }),
    });
    const payload = res?.data || {};
    const ticket = payload.data || payload.ticket || payload;
    return {
      success: res?.success ?? true,
      message: payload.message,
      data: ticket,
      ticket
    };
  }

  // Assign ticket to an admin/HR user
  async assignTicket(id, assignedTo) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ assignedTo }),
    });
    const payload = res?.data || {};
    const ticket = payload.data || payload.ticket || payload;
    return {
      success: res?.success ?? true,
      message: payload.message,
      data: ticket,
      ticket
    };
  }

  // Update ticket status
  async updateStatus(id, { status, notes }) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    });
    const payload = res?.data || {};
    const ticket = payload.data || payload.ticket || payload;
    return {
      success: res?.success ?? true,
      message: payload.message,
      data: ticket,
      ticket
    };
  }

  // Update ticket priority
  async updatePriority(id, priority) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}/priority`, {
      method: 'PATCH',
      body: JSON.stringify({ priority }),
    });
    const payload = res?.data || {};
    const ticket = payload.data || payload.ticket || payload;
    return {
      success: res?.success ?? true,
      message: payload.message,
      data: ticket,
      ticket
    };
  }

  // Delete ticket (Super Admin / HR)
  async deleteTicket(id) {
    const res = await this.fetchWithErrorHandling(`${this.endpoint}/${id}`, {
      method: 'DELETE',
    });
    const payload = res?.data || {};
    return {
      success: res?.success ?? true,
      message: payload.message || 'Ticket deleted'
    };
  }
}

const ticketsApi = new TicketsApi();
export default ticketsApi;
