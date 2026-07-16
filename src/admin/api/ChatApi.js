// src/api/ChatApi.js
import axios from 'axios';
import { BASE_URL } from './config';

const ChatApi = {
  getChatHistory: async (userId, page = 1, limit = 50) => {
    const token = localStorage.getItem('token');
    
    const config = {
      headers: {
        'Authorization': `Bearer ${token}`
      },
      params: {
        page,
        limit
      }
    };

    try {
      const response = await axios.get(
        `${BASE_URL}/chat/history/${userId}`,
        config
      );
      return response;
    } catch (error) {
      console.error("Chat History API Error:", error);
      throw error.response?.data || error;
    }
  },

  // markMessagesAsRead: async (messageIds) => {
  //   const token = localStorage.getItem('token');
    
  //   const config = {
  //     headers: {
  //       'Authorization': `Bearer ${token}`,
  //       'Content-Type': 'application/json'
  //     }
  //   };

  //   try {
  //     const response = await axios.post(
  //       `${BASE_URL}/chat/mark-read`,
  //       { messageIds },
  //       config
  //     );
  //     return response;
  //   } catch (error) {
  //     console.error("Mark Read API Error:", error);
  //     throw error.response?.data || error;
  //   }
  // },

  deleteMessage: async (messageId) => {
    const token = localStorage.getItem('token');
    
    const config = {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    };

    try {
      const response = await axios.delete(
        `${BASE_URL}/chat/message/${messageId}`,
        config
      );
      return response;
    } catch (error) {
      console.error("Delete Message API Error:", error);
      throw error.response?.data || error;
    }
  },

  getChatAttachments: async (userId) => {
    const token = localStorage.getItem('token');
    
    const config = {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    };

    try {
      const response = await axios.get(
        `${BASE_URL}/chat/attachments/${userId}`,
        config
      );
      return response;
    } catch (error) {
      console.error("Get Attachments API Error:", error);
      throw error.response?.data || error;
    }
  }
};

export default ChatApi;