import { api } from "./client";
import type { FinancialRecord, User, ApiErrorResponse } from "../types";
import { loginSchema, registerAdminSchema, recordFormSchema } from "../lib/schemas";

export interface LoginResponse {
  success: true;
  message: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    role: UserRole;
    status: string;
  };
  token: string;
}

export interface RegisterAdminResponse {
  success: true;
  message: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    role: UserRole;
    status: string;
  };
  token: string;
}

export interface MeResponse {
  success: true;
  user: {
    id: string;
    name: string | null;
    email: string;
    role: UserRole;
    status: string;
  };
}

export interface AuthErrorResponse {
  success: false;
  message: string;
  statusCode: number;
  timestamp: string;
}

export type UserRole = "admin" | "analyst" | "viewer";

export const authApi = {
  async register(adminData: z.infer<typeof registerAdminSchema>): Promise<RegisterAdminResponse> {
    const result = registerAdminSchema.safeParse(adminData);
    if (!result.success) {
      throw new Error(result.error.format());
    }
    const response = await api.post<RegisterAdminResponse>("/auth/register-admin", adminData);
    return response.data;
  },

  async login(credentials: z.infer<typeof loginSchema>): Promise<LoginResponse> {
    const result = loginSchema.safeParse(credentials);
    if (!result.success) {
      throw new Error(result.error.format());
    }
    const response = await api.post<LoginResponse>("/auth/login", credentials);
    return response.data;
  },

  async me(): Promise<MeResponse> {
    const response = await api.get<MeResponse>("/auth/me");
    return response.data;
  },

  async firebaseVerify(idToken: string): Promise<MeResponse> {
    const response = await api.post<MeResponse>("/auth/firebase-verify", { idToken });
    return response.data;
  },

  async logout(): Promise<void> {
    await api.post("/auth/logout");
  },
};