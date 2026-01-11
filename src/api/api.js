import axios from "axios";

const BASE_URL = "http://localhost:3000/api";

// User/Auth API
const User_API = axios.create({
  baseURL: `${BASE_URL}/users/`,
});

// Weather API
const Weather_API = axios.create({
  baseURL: `${BASE_URL}/weather/`,
});

// Add token to requests automatically
const addAuthToken = (config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
};

// Add interceptors for automatic token injection
User_API.interceptors.request.use(addAuthToken);
Weather_API.interceptors.request.use(addAuthToken);

// Handle 401 errors globally
const handleAuthError = (error) => {
  if (error.response?.status === 401) {
    localStorage.removeItem("token");
    window.location.href = "/login";
  }
  return Promise.reject(error);
};

User_API.interceptors.response.use((response) => response, handleAuthError);
Weather_API.interceptors.response.use((response) => response, handleAuthError);

// ==================== USER API METHODS ====================

export const userAPI = {
  // Public endpoints
  register: (data) => User_API.post("", data),
  login: (data) => User_API.post("login", data),
  
  // Protected endpoints
  getProfile: () => User_API.get("profile"),
  verifyToken: () => User_API.get("verify"),
  updateProfile: (data) => User_API.put("profile", data),
  changePassword: (data) => User_API.put("change-password", data),
  
  // Admin only endpoints
  getAll: () => User_API.get(""),
  deleteUser: (email) => User_API.delete(`${email}`),
};

// ==================== WEATHER API METHODS ====================

export const weatherAPI = {
  // Get all cities with comfort index
  getComfortIndex: () => Weather_API.get("comfort-index"),
  
  // Get single city weather
  getCityWeather: (cityCode) => Weather_API.get(`city/${cityCode}`),
  
  // Debug/Cache endpoints
  getCacheStatus: () => Weather_API.get("cache/status"),
  clearCache: () => Weather_API.post("cache/clear"),
};

// ==================== AUTH HELPER FUNCTIONS ====================

export const authHelper = {
  // Save token to localStorage
  saveToken: (token) => {
    localStorage.setItem("token", token);
  },
  
  // Get token from localStorage
  getToken: () => {
    return localStorage.getItem("token");
  },
  
  // Remove token from localStorage
  removeToken: () => {
    localStorage.removeItem("token");
  },
  
  // Check if user is logged in
  isLoggedIn: () => {
    return !!localStorage.getItem("token");
  },
  
  // Decode JWT token to get user info
  getUserFromToken: () => {
    const token = localStorage.getItem("token");
    if (!token) return null;
    
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload;
    } catch (error) {
      console.error("Error decoding token:", error);
      return null;
    }
  },
  
  // Logout user
  logout: () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  },
};

export default User_API;
