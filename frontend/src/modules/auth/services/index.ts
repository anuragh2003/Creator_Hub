import apiClient from "../../../services/api";
import type { AuthUser, UserProfile } from "../types";
import type { PostsPage } from "../../posts/types";

interface AuthResponse {
  success: boolean;
  message: string;
  data: { user: AuthUser };
}

export const authApi = {
  register: (data: {
    username: string;
    email: string;
    password: string;
    displayName: string;
  }) => apiClient.post<AuthResponse>("/auth/register", data),
  login: (data: { email: string; password: string }) =>
    apiClient.post<AuthResponse>("/auth/login", data),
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
  getCreatorPosts: (identifier: string, page = 1, limit = 20) =>
    apiClient.get<PostsPage>(`/users/${encodeURIComponent(identifier)}/posts`, {
      params: { page, limit },
    }),
  updateProfile: (data: Partial<UserProfile>) =>
    apiClient.patch<{ data: UserProfile }>("/users/me", data),
  uploadAvatar: (file: File) => {
    const formData = new FormData();
    formData.append("image", file);
    return apiClient.post<{ data: UserProfile }>("/users/avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120_000,
    });
  },
};
