import { apiCall } from "./api";
import { setAccessToken } from "./axiosInstance";

export const authService = {
  login: async (identifier, password) => {
    const res = await apiCall("/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    });
    setAccessToken(res.data?.accessToken || null);
    return res;
  },

  googleLogin: async (idToken) => {
    const res = await apiCall("/auth/google", {
      method: "POST",
      body: JSON.stringify({ idToken }),
    });
    setAccessToken(res.data?.accessToken || null);
    return res;
  },

  register: async (userData) => {
    return await apiCall("/auth/register", {
      method: "POST",
      body: JSON.stringify(userData),
    });
  },

  verifyOtp: async (email, otpCode) => {
    return await apiCall("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp: otpCode }),
    });
  },

  forgotPassword: async (email) => {
    return await apiCall("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  resetPassword: async (resetToken, newPassword) => {
    return await apiCall("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ resetToken, newPassword }),
    });
  },

  logout: async () => {
    try {
      return await apiCall("/auth/logout", {
        method: "POST",
      });
    } finally {
      setAccessToken(null);
    }
  },

  getProfile: async (role) => {
    return await apiCall(`/${role}/profile`, {
      method: "GET",
    });
  },

  updateProfile: async (role, profileData) => {
    return await apiCall(`/${role}/profile`, {
      method: "PUT",
      body: JSON.stringify(profileData),
    });
  },

  uploadAvatar: async (file) => {
    const formData = new FormData();
    formData.append("image", file);
    return await apiCall("/upload", {
      method: "POST",
      body: formData,
    });
  },
};
