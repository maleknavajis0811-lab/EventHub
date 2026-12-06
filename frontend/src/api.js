
import axios from "axios";

const API = axios.create({
  baseURL: "https://eventhub-1-yq5s.onrender.com/api",
  headers: {
    "Content-Type": "application/json"
  }
});

// Automatically attach JWT token
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle authentication errors
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error(
        "Authentication Error:",
        error.response.data?.message
      );
    }

    return Promise.reject(error);
  }
);

export default API;
