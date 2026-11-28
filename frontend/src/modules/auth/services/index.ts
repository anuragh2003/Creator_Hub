import apiClient from "../../../services/api";
import type { UserProfile } from "../types";

export const authApi = {
  getMe: () => apiClient.get<{ data: { user: UserProfile } }>("/auth/me"),
  forgotPassword: (email: string) =>
    apiClient.post("/auth/forgot-password", { email }),
  resetPassword: (token: string, password: string) =>
    apiClient.post("/auth/reset-password", { token, password }),
  logout: () => apiClient.post("/auth/logout"),
};

export const userApi = {
  getProfile: (identifier: string) =>
    apiClient.get<{ data: UserProfile }>(`/users/${encodeURIComponent(identifier)}`),
  updateProfile: (data: Partial<UserProfile>) =>
    apiClient.patch<{ data: UserProfile }>("/users/me", data),
  uploadAvatar: (file: File) => {
    const formData = new FormData();
    formData.append("image", file);
    return apiClient.post<{ data: UserProfile }>("/users/avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};
