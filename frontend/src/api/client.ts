import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig, AxiosResponse } from "axios";
import { toast } from "sonner";

import type { ApiErrorResponse } from "../types";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

export interface ApiErrorResponse {
  success: false;
  message: string;
  statusCode?: number;
  timestamp: string;
  /** Request ID for support debugging, mapped from X-Request-Id response header */
  requestId?: string;
}

export interface ApiError extends ApiErrorResponse {
  config: RequestConfig;
  isAxiosError: true;
}

export interface RequestConfig {
  headers?: Record<string, string>;
  params?: Record<string, unknown>;
}

let tokenGetter: () => string | null = () => null;

export function setTokenGetter(getToken: () => string | null) {
  tokenGetter = getToken;
}

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  withCredentials: false,
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = tokenGetter();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response: AxiosResponse) => {
    // Extract X-Request-Id for debugging/support if present
    const requestId = response.headers["x-request-id"];
    if (requestId && typeof requestId === "string") {
      response.data.requestId = requestId;
    }
    return response;
  },
  (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status;

    // --- Transport Security Error (mTLS) ---
    // Case 1: Network error / no response, and mTLS is enabled
    if (
      !error.response &&
      import.meta.env.VITE_MTLS_ENABLED === "true"
    ) {
      const transportError = new Error(
        "Secure connection could not be established. Your device certificate may be missing, expired, or revoked.",
      );
      // @ts-expect-error - assigning custom properties
      transportError.name = "TransportSecurityError";
      transportError.statusCode = 0;
      // @ts-expect-error - assigning custom properties
      transportError.requestId =
        error.config?.headers?.["x-request-id"] ||
        (error.response?.headers && error.response.headers["x-request-id"]);
      toast.error("Secure connection error", {
        description:
          "Your device certificate may be missing, expired, or revoked. Please install the client certificate in your browser.",
      });
      return Promise.reject(transportError);
    }

    // Case 2: Response with status 400/495/496 suggesting TLS client-certificate failure
    if (status && [400, 495, 496].includes(status)) {
      const errorBody = error.response?.data as ApiErrorResponse | undefined;
      const suggestsTlsFailure =
        errorBody?.error ||
        errorBody?.message ||
        (typeof errorBody?.success === "undefined" &&
          errorBody?.message?.toLowerCase().includes("certificate") ||
            errorBody?.message?.toLowerCase().includes("tls") ||
            errorBody?.message?.toLowerCase().includes("mTLS") ||
            errorBody?.message?.toLowerCase().includes("client certificate"));

      if (suggestsTlsFailure) {
        const transportError = new Error(
          "Secure connection could not be established. Your device certificate may be missing, expired, or revoked.",
        );
        // @ts-expect-error - assigning custom properties
        transportError.name = "TransportSecurityError";
        // @ts-expect-error - assigning custom properties
        transportError.statusCode = status;
        // @ts-expect-error - assigning custom properties
        transportError.requestId =
          error.config?.headers?.["x-request-id"] ||
          (error.response?.headers && error.response.headers["x-request-id"]);
        toast.error("Secure connection error", {
          description:
            "Your device certificate may be missing, expired, or revoked. Please install the client certificate in your browser.",
        });
        return Promise.reject(transportError);
      }
    }

    // --- Existing 401 behavior: session expired ---
    if (status === 401) {
      tokenGetter = () => null;
      try {
        localStorage.removeItem("user-token");
      } catch {}
      toast("Session expired", {
        description: "Your session has expired. Please log in again.",
      });
      window.location.href = "/login";
    }

    // --- Existing 403 behavior: no permission ---
    if (status === 403) {
      return Promise.reject(
        new Error(`Forbidden: ${error.response?.data?.message || "Access denied"}`),
      );
    }

    // --- Existing 500 behavior: server error ---
    if (status === 500) {
      toast.error("Server error", {
        description: "Something went wrong on our end. Please try again later.",
      });
    }

    return Promise.reject(error);
  },
);

export { BASE_URL };