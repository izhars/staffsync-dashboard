// src/api/config.js
export const BASE_URL =
  typeof window !== 'undefined' && window.location.hostname === 'localhost'
    ? 'http://localhost:7000/api'
    : (process.env.REACT_APP_API_URL || 'http://192.168.1.51:7000/api');
