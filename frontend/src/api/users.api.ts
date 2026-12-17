import { api } from "./client";
import type { User } from "../types";

export interface UserResponse {
  success: true;
  data: User;
}

export interface UsersResponse {
  success: true;
  data: User[];
}

export interface UserUpdateRoleResponse {
  success: true;
  data: User;
}

export interface UserDeactivateResponse {
  success: true;
  data: User;
}

export interface UserDeleteResponse {
  success: true;
  message: string;
}

export const usersApi = {
  async getAll(): Promise<User[]> {
    const response = await api.get<UsersResponse>("/users");
    return response.data.data;
  },

  async getOne(id: string): Promise<User> {
    const response = await api.get<UserResponse>(`/users/${id}`);
    return response.data.data;
  },

  async updateRole(id: string, role: "admin" | "analyst" | "viewer"): Promise<User> {
    const response = await api.put<UserResponse>(`/users/${id}/role`, { role });
    return response.data.data;
  },

  async deactivate(id: string): Promise<User> {
    const response = await api.patch<UserResponse>(`/users/${id}/deactivate`, {});
    return response.data.data;
  },

  async delete(id: string): Promise<{ success: true; message: string }> {
    const response = await api.delete<UserDeleteResponse>(`/users/${id}`);
    return response.data;
  },
};