import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000",
  headers: {
    "Content-Type": "application/json",
  },
});

API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("placetrack_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";
    if (status === 401 && !requestUrl.includes("/login")) {
      localStorage.removeItem("placetrack_token");
      localStorage.removeItem("placetrack_role");
      window.dispatchEvent(new Event("placetrack:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export default API;
