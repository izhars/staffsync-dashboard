// src/api/UploadApi.js
import axios from 'axios';
import { BASE_URL } from './config';
import { getCsrfToken } from './csrf';

const UploadApi = {
  upload: async (endpoint, formData, onProgress = null) => {
    const csrf = getCsrfToken();
    const config = {
      withCredentials: true,
      headers: {
        'Content-Type': 'multipart/form-data',
        ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
      },
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          const percent = Math.round((e.loaded * 100) / e.total);
          onProgress(percent);
        }
      },
    };

    try {
      const response = await axios.post(`${BASE_URL}${endpoint}`, formData, config);
      return response;
    } catch (error) {
      console.error("Upload API Error:", error);
      throw error.response?.data || error;
    }
  },

  delete: async (endpoint) => {
    const csrf = getCsrfToken();
    const config = {
      withCredentials: true,
      headers: {
        ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
      },
    };

    try {
      const response = await axios.delete(`${BASE_URL}${endpoint}`, config);
      return response;
    } catch (error) {
      console.error("Delete API Error:", error);
      throw error.response?.data || error;
    }
  },

  get: async (endpoint) => {
    const config = {
      withCredentials: true,
    };

    try {
      const response = await axios.get(`${BASE_URL}${endpoint}`, config);
      return response;
    } catch (error) {
      console.error("Get API Error:", error);
      throw error.response?.data || error;
    }
  },

  post: async (endpoint, data) => {
    const csrf = getCsrfToken();
    const config = {
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
        ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
      },
    };

    try {
      const response = await axios.post(`${BASE_URL}${endpoint}`, data, config);
      return response;
    } catch (error) {
      console.error("Post API Error:", error);
      throw error.response?.data || error;
    }
  },
};

export default UploadApi;
