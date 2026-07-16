import axios from 'axios';

const API = axios.create({
  baseURL: 'https://hrm-backend-nt28.onrender.com/api', // Change to your backend
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default API;