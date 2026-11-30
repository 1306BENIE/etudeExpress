import { apiClient, unwrap, ApiResponse } from "../config/api";
import { User, RegisterData, AuthResponse } from "../types/auth";

export const authService = {
  async login(email: string, password: string): Promise<AuthResponse> {
    return unwrap(await apiClient.post<ApiResponse<AuthResponse>>("/auth/login", { email, password }));
  },

  async register(userData: RegisterData): Promise<AuthResponse> {
    return unwrap(await apiClient.post<ApiResponse<AuthResponse>>("/auth/register", userData));
  },

  async getCurrentUser(): Promise<User> {
    return unwrap(await apiClient.get<ApiResponse<{ user: User }>>("/auth/me")).user;
  },

  async updateProfile(userData: Pick<Partial<User>, "firstName" | "lastName" | "avatar">): Promise<User> {
    return unwrap(await apiClient.put<ApiResponse<{ user: User }>>("/auth/profile", userData)).user;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.put("/auth/change-password", { currentPassword, newPassword });
  },
};
