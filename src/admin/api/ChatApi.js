// src/api/ChatApi.js
import axios from 'axios';
import { BASE_URL } from './config';

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

const authHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/**
 * Normalizes a chat-history response from any of the shapes the
 * backend has historically returned:
 *   - { data: { messages: [...], hasMore, page } }
 *   - { data: [...] }
 *   - { messages: [...] }
 *   - [...]
 * Returns { messages, hasMore, page }.
 */
const normalizeHistory = (raw, fallbackPage = 1, fallbackLimit = 50) => {
  const body = raw?.data ?? raw ?? {};
  let messages = [];
  let hasMore;
  let page = fallbackPage;

  if (Array.isArray(body)) {
    messages = body;
  } else if (Array.isArray(body.messages)) {
    messages = body.messages;
    hasMore = body.hasMore ?? body.pagination?.hasMore;
    page = body.page ?? body.pagination?.page ?? fallbackPage;
  } else if (Array.isArray(body.data)) {
    messages = body.data;
    hasMore = body.hasMore ?? body.pagination?.hasMore;
    page = body.page ?? body.pagination?.page ?? fallbackPage;
  }

  if (hasMore === undefined) hasMore = messages.length >= fallbackLimit;

  return { messages, hasMore, page };
};

const toApiError = (error, fallback) => {
  const data = error?.response?.data;
  const message =
    data?.message || data?.error || error?.message || fallback;
  return { message, status: error?.response?.status, raw: data || error };
};

/* ------------------------------------------------------------------ *
 * API
 * ------------------------------------------------------------------ */

const ChatApi = {
  /**
   * GET /chat/history/:userId?page=&limit=
   * → { messages, hasMore, page }
   */
  getChatHistory: async (targetUserId, page = 1, limit = 50) => {
    try {
      // 1. Resolve conversation
      const convRes = await axios.get(
        `${BASE_URL}/chat/direct/${targetUserId}`,
        { headers: authHeaders() },
      );

      const conversationId = convRes?.data?.data?._id;

      if (!conversationId) {
        throw new Error('Conversation ID missing');
      }

      // 2. Fetch conversation messages
      const msgRes = await axios.get(
        `${BASE_URL}/chat/conversations/${conversationId}/messages`,
        {
          headers: authHeaders(),
          params: { page, limit },
        },
      );

      const msgJson = msgRes?.data;

      const messages = msgJson?.data || [];
      const pagination = msgJson?.pagination || {};

      const currentPage = pagination.page || page;
      const totalPages = pagination.pages || 1;

      const hasMore = totalPages > currentPage;

      return {
        messages,
        hasMore,
        page: currentPage,
        conversationId,
      };

    } catch (error) {
      console.error('Chat History API Error:', error);

      throw toApiError(error, 'Failed to load chat history');
    }
  },

  /**
   * DELETE /chat/message/:id
   */
  deleteMessage: async (messageId) => {
    try {
      const res = await axios.delete(
        `${BASE_URL}/chat/message/${messageId}`,
        { headers: authHeaders() },
      );
      return res.data;
    } catch (error) {
      console.error('Delete Message API Error:', error);
      throw toApiError(error, 'Failed to delete message');
    }
  },

  /**
   * GET /chat/attachments/:userId
   * → array of attachments (normalized)
   */
  getChatAttachments: async (userId) => {
    try {
      const res = await axios.get(
        `${BASE_URL}/chat/attachments/${userId}`,
        { headers: authHeaders() },
      );
      const body = res?.data?.data ?? res?.data ?? [];
      return Array.isArray(body) ? body : body.attachments ?? [];
    } catch (error) {
      console.error('Get Attachments API Error:', error);
      throw toApiError(error, 'Failed to load attachments');
    }
  },
};

export default ChatApi;